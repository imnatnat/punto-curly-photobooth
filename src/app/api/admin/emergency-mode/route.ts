import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

async function isAdmin(req: Request) {
  const authorization = req.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) return false;

  const accessToken = authorization.slice(7).trim();

  if (!accessToken) return false;

  const {
    data: { user },
    error,
  } = await supabaseAdmin.auth.getUser(accessToken);

  if (error || !user) return false;

  const { data: admin, error: adminError } = await supabaseAdmin
    .from("admins")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  return !adminError && !!admin;
}

export async function GET(req: Request) {
  if (!(await isAdmin(req))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const { data, error } = await supabaseAdmin
      .from("settings")
      .select("value")
      .eq("key", "emergency_mode")
      .maybeSingle();

    if (error) throw error;

    const value = data?.value as { enabled?: boolean } | null;

    return NextResponse.json({
      enabled: value?.enabled === true,
    });
  } catch (error) {
    console.error("Read emergency mode:", error);

    return NextResponse.json(
      { error: "No pudimos consultar la configuración" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  if (!(await isAdmin(req))) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const body = await req.json();

    if (typeof body.enabled !== "boolean") {
      return NextResponse.json(
        { error: "Valor de configuración inválido" },
        { status: 400 },
      );
    }

    const { error } = await supabaseAdmin.from("settings").upsert({
      key: "emergency_mode",
      value: { enabled: body.enabled },
    });

    if (error) throw error;

    return NextResponse.json({
      ok: true,
      enabled: body.enabled,
    });
  } catch (error) {
    console.error("Update emergency mode:", error);

    return NextResponse.json(
      { error: "No pudimos guardar la configuración" },
      { status: 500 },
    );
  }
}
