import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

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

export async function POST(req: Request) {
  try {
    const user = await getAdmin(req);

    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const token = process.env.PHOTOBOOTH_TEST_QR_TOKEN;

    if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
      return NextResponse.json(
        { error: "El token de prueba no está configurado correctamente." },
        { status: 503 },
      );
    }

    const qrDataUrl = await QRCode.toDataURL(token, {
      errorCorrectionLevel: "H",
      margin: 2,
      width: 512,
    });

    return NextResponse.json(
      { ok: true, qrDataUrl },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      },
    );
  } catch (error) {
    console.error("Test QR generation:", error);

    return NextResponse.json(
      { error: "No pudimos generar el QR de prueba." },
      { status: 500 },
    );
  }
}
