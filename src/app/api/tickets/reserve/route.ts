import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const token = String(body.token ?? "").trim();

    if (token.length < 32 || token.length > 256) {
      return NextResponse.json({ error: "Boleto inválido" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin.rpc("reserve_ticket", {
      p_token: token,
    });

    if (error) {
      console.error("reserve_ticket:", error);
      return NextResponse.json(
        { error: "No pudimos validar el boleto" },
        { status: 500 },
      );
    }

    const result = data?.[0];

    if (!result?.ok) {
      return NextResponse.json(
        { error: result?.message ?? "Boleto inválido" },
        { status: 409 },
      );
    }

    return NextResponse.json({
      ok: true,
      reservationId: result.reservation_id,
    });
  } catch (error) {
    console.error("Ticket reserve:", error);

    return NextResponse.json(
      { error: "Error al validar el boleto" },
      { status: 500 },
    );
  }
}
