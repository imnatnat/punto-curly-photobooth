import { NextResponse } from "next/server";
import { randomBytes, createHash } from "node:crypto";
import QRCode from "qrcode";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonResponse(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, private",
    },
  });
}

export async function POST(req: Request) {
  try {
    const authorization = req.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return jsonResponse(
        { error: "Debes iniciar sesión como administrador." },
        401,
      );
    }

    const accessToken = authorization.slice(7).trim();

    if (!accessToken) {
      return jsonResponse({ error: "Sesión inválida." }, 401);
    }

    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(accessToken);

    if (authError || !user) {
      return jsonResponse(
        { error: "La sesión no es válida o ha expirado." },
        401,
      );
    }

    const { data: admin, error: adminError } = await supabaseAdmin
      .from("admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminError) {
      console.error("Ticket admin verification:", adminError);

      return jsonResponse(
        { error: "No se pudieron verificar los permisos." },
        500,
      );
    }

    if (!admin) {
      return jsonResponse(
        { error: "No tienes permisos para generar boletos." },
        403,
      );
    }

    const { data: tickets, error: ticketsError } = await supabaseAdmin
      .from("tickets")
      .select("id,ticket_number,token_hash,status")
      .order("ticket_number", { ascending: true });

    if (ticketsError) {
      console.error("Ticket list:", ticketsError);

      return jsonResponse(
        { error: "No se pudieron consultar los boletos." },
        500,
      );
    }

    const allTickets = tickets ?? [];

    const pending = allTickets.filter(
      (ticket) => ticket.token_hash === null && ticket.status === "available",
    );

    const alreadyGenerated = allTickets.filter(
      (ticket) => ticket.token_hash !== null,
    ).length;

    const unavailable = allTickets.filter(
      (ticket) => ticket.token_hash === null && ticket.status !== "available",
    ).length;

    if (!pending.length) {
      return jsonResponse({
        ok: true,
        total: allTickets.length,
        generated: [],
        skipped: alreadyGenerated,
        unavailable,
      });
    }

    const prepared = await Promise.all(
      pending.map(async (ticket) => {
        const token = randomBytes(32).toString("base64url");

        const hash = createHash("sha256").update(token, "utf8").digest("hex");

        const qrDataUrl = await QRCode.toDataURL(token, {
          errorCorrectionLevel: "H",
          margin: 2,
          width: 320,
        });

        return {
          id: ticket.id,
          ticketNumber: ticket.ticket_number,
          tokenHash: `\\x${hash}`,
          qrDataUrl,
        };
      }),
    );

    const generated: {
      ticketNumber: number;
      qrDataUrl: string;
    }[] = [];

    let skipped = alreadyGenerated;
    let failures = 0;

    for (const item of prepared) {
      const { data, error } = await supabaseAdmin
        .from("tickets")
        .update({
          token_hash: item.tokenHash,
          updated_at: new Date().toISOString(),
        })
        .eq("id", item.id)
        .eq("status", "available")
        .is("token_hash", null)
        .select("ticket_number")
        .maybeSingle();

      if (error) {
        console.error("Ticket token update:", error);
        failures++;
        continue;
      }

      if (!data) {
        skipped++;
        continue;
      }

      generated.push({
        ticketNumber: data.ticket_number,
        qrDataUrl: item.qrDataUrl,
      });
    }

    return jsonResponse({
      ok: true,
      total: allTickets.length,
      generated,
      skipped,
      unavailable,
      failures,
    });
  } catch (error) {
    console.error("Generate ticket QR:", error);

    return jsonResponse(
      { error: "Ocurrió un error al generar los códigos QR." },
      500,
    );
  }
}
