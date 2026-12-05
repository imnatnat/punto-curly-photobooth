import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST() {
  try {
    const { data: setting, error: settingError } = await supabaseAdmin
      .from("settings")
      .select("value")
      .eq("key", "emergency_mode")
      .maybeSingle();

    if (settingError) throw settingError;

    const value = setting?.value as { enabled?: boolean } | null;

    if (value?.enabled !== true) {
      return NextResponse.json(
        { error: "El acceso de emergencia está desactivado" },
        { status: 403 },
      );
    }

    const id = crypto.randomUUID();

    const { error } = await supabaseAdmin
      .from("photobooth_emergency_sessions")
      .insert({ id });

    if (error) throw error;

    return NextResponse.json({
      ok: true,
      emergencySessionId: id,
    });
  } catch (error) {
    console.error("Create emergency session:", error);

    return NextResponse.json(
      { error: "No pudimos iniciar la sesión de emergencia" },
      { status: 500 },
    );
  }
}
