import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("settings")
      .select("value")
      .eq("key", "emergency_mode")
      .maybeSingle();

    if (error) throw error;

    const value = data?.value as { enabled?: boolean } | null;

    return NextResponse.json({
      emergencyEnabled: value?.enabled === true,
    });
  } catch (error) {
    console.error("Emergency access mode:", error);

    return NextResponse.json(
      { error: "No pudimos consultar el modo de acceso" },
      { status: 500 },
    );
  }
}
