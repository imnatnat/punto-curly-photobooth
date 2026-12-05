import { NextResponse } from "next/server";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import QRCode from "qrcode";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

function jsonResponse(data: Record<string, unknown>, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, private",
    },
  });
}

function getEncryptionKey() {
  const value = process.env.TICKET_QR_ENCRYPTION_KEY;

  if (!value || !/^[a-fA-F0-9]{64}$/.test(value)) {
    throw new Error(
      "TICKET_QR_ENCRYPTION_KEY no está configurada correctamente",
    );
  }

  return Buffer.from(value, "hex");
}

async function getAdmin(req: Request) {
  const authorization = req.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) return null;

  const accessToken = authorization.slice(7).trim();
  if (!accessToken) return null;

  const {
    data: { user },
    error,
  } = await supabaseAdmin.auth.getUser(accessToken);

  if (error || !user) return null;

  const { data: admin, error: adminError } = await supabaseAdmin
    .from("admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError || !admin) return null;

  return user;
}

function encryptToken(token: string) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), nonce);

  const encrypted = Buffer.concat([
    cipher.update(token, "utf8"),
    cipher.final(),
  ]);

  return {
    encryptedToken: encrypted.toString("base64"),
    nonce: nonce.toString("hex"),
    authTag: cipher.getAuthTag().toString("hex"),
  };
}

function decryptToken(item: {
  encrypted_token: string;
  nonce: string;
  auth_tag: string;
}) {
  const decipher = createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(item.nonce, "hex"),
  );

  decipher.setAuthTag(Buffer.from(item.auth_tag, "hex"));

  return Buffer.concat([
    decipher.update(Buffer.from(item.encrypted_token, "base64")),
    decipher.final(),
  ]).toString("utf8");
}

async function getBatchResponse(batchId: string) {
  const { data: items, error } = await supabaseAdmin
    .from("ticket_qr_batch_items")
    .select("ticket_number,encrypted_token,nonce,auth_tag")
    .eq("batch_id", batchId)
    .gte("ticket_number", 116)
    .lte("ticket_number", 140)
    .order("ticket_number", { ascending: true });

  if (error) throw error;

  if (
    !items ||
    items.length !== 25 ||
    !items.every((item, index) => item.ticket_number === index + 116)
  ) {
    throw new Error("El lote adicional de QR está incompleto");
  }

  const generated = await Promise.all(
    items.map(async (item) => {
      const token = decryptToken(item);

      const qrDataUrl = await QRCode.toDataURL(token, {
        errorCorrectionLevel: "H",
        margin: 2,
        width: 320,
      });

      return {
        ticketNumber: item.ticket_number,
        qrDataUrl,
      };
    }),
  );

  return {
    ok: true,
    batchId,
    total: 25,
    generated,
    skipped: 0,
    unavailable: 0,
    failures: 0,
  };
}

async function getExistingAdditionalBatch() {
  const { data: items, error } = await supabaseAdmin
    .from("ticket_qr_batch_items")
    .select("batch_id,ticket_number")
    .gte("ticket_number", 116)
    .lte("ticket_number", 140)
    .order("ticket_number", { ascending: true });

  if (error) throw error;

  if (!items || items.length === 0) return null;

  const batchIds = [...new Set(items.map((item) => item.batch_id))];

  const complete =
    items.length === 25 &&
    batchIds.length === 1 &&
    items.every((item, index) => item.ticket_number === index + 116);

  if (!complete) {
    throw new Error("El lote adicional de QR está incompleto o inconsistente");
  }

  return batchIds[0];
}

export async function POST(req: Request) {
  try {
    const user = await getAdmin(req);

    if (!user) {
      return jsonResponse(
        { error: "No tienes permisos de administrador o tu sesión expiró." },
        401,
      );
    }

    getEncryptionKey();

    const existingBatch = await getExistingAdditionalBatch();

    if (existingBatch) {
      return jsonResponse(await getBatchResponse(existingBatch));
    }

    const { data: tickets, error: ticketsError } = await supabaseAdmin
      .from("tickets")
      .select("id,ticket_number,token_hash,status")
      .gte("ticket_number", 116)
      .lte("ticket_number", 140)
      .order("ticket_number", { ascending: true });

    if (ticketsError) {
      console.error("Additional ticket list:", ticketsError);
      return jsonResponse(
        { error: "No se pudieron consultar los boletos adicionales." },
        500,
      );
    }

    const allTickets = tickets ?? [];

    const correctTickets =
      allTickets.length === 25 &&
      allTickets.every(
        (ticket, index) =>
          ticket.ticket_number === index + 116 &&
          ticket.token_hash === null &&
          ticket.status === "available",
      );

    if (!correctTickets) {
      return jsonResponse(
        {
          error:
            "Los boletos 116–140 deben existir, estar disponibles y no tener QR.",
        },
        409,
      );
    }

    const prepared = await Promise.all(
      allTickets.map((ticket) => {
        const token = randomBytes(32).toString("base64url");

        const tokenHash = createHash("sha256")
          .update(token, "utf8")
          .digest("hex");

        const encrypted = encryptToken(token);

        return {
          ticket_id: ticket.id,
          ticket_number: ticket.ticket_number,
          token_hash_hex: tokenHash,
          encrypted_token: encrypted.encryptedToken,
          nonce: encrypted.nonce,
          auth_tag: encrypted.authTag,
        };
      }),
    );

    const { data: batchId, error: batchError } = await supabaseAdmin.rpc(
      "create_additional_ticket_qr_batch",
      {
        p_admin_user_id: user.id,
        p_items: prepared,
      },
    );

    if (batchError || !batchId) {
      console.error("Additional ticket QR batch:", batchError);

      const existing = await getExistingAdditionalBatch();

      if (existing) {
        return jsonResponse(await getBatchResponse(existing));
      }

      return jsonResponse(
        { error: "No se pudo guardar el lote adicional de códigos QR." },
        500,
      );
    }

    return jsonResponse(await getBatchResponse(batchId));
  } catch (error) {
    console.error("Generate additional ticket QR:", error);

    return jsonResponse(
      {
        error:
          error instanceof Error
            ? error.message
            : "Ocurrió un error al generar o recuperar los QR adicionales.",
      },
      500,
    );
  }
}
