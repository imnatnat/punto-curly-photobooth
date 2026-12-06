import { NextResponse } from "next/server";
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
      return NextResponse.json(
        { error: "No tienes permisos de administrador o tu sesión expiró." },
        { status: 401 },
      );
    }

    const body = await req.json();
    const token = String(body.token ?? "").trim();

    if (token.length < 32 || token.length > 256) {
      return NextResponse.json(
        { error: "El código QR no es válido." },
        { status: 400 },
      );
    }

    const { data, error } = await supabaseAdmin.rpc("reactivate_ticket", {
      p_token: token,
      p_admin_user_id: user.id,
    });

    if (error) {
      console.error("Reactivate ticket:", error);

      return NextResponse.json(
        { error: "No pudimos procesar la reactivación del boleto." },
        { status: 500 },
      );
    }

    const result = Array.isArray(data) ? data[0] : data;

    if (!result) {
      return NextResponse.json(
        { error: "No recibimos una respuesta válida de la base de datos." },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        ok: result.ok === true,
        message: result.message,
        ticketNumber: result.ticket_number,
        status: result.status,
      },
      { status: result.ok ? 200 : 409 },
    );
  } catch (error) {
    console.error("Ticket reactivation API:", error);

    return NextResponse.json(
      { error: "Ocurrió un error al procesar el código QR." },
      { status: 500 },
    );
  }
}
