import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const authorization = req.headers.get("authorization");
    const token = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";

    if (!token) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json({ error: "Sesión inválida" }, { status: 401 });
    }

    const { data: admin, error: adminError } = await supabaseAdmin
      .from("admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminError || !admin) {
      return NextResponse.json(
        { error: "No tienes permisos de administrador" },
        { status: 403 },
      );
    }

    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const { data: sessions, error: sessionsError } = await supabaseAdmin
      .from("sessions")
      .select("id,design_id,file_path,created_at,is_test,is_emergency")
      .gte("created_at", cutoff)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(500);

    if (sessionsError) {
      console.error("Admin photos query:", sessionsError);

      return NextResponse.json(
        { error: "No pudimos cargar las fotografías" },
        { status: 500 },
      );
    }

    const photos = await Promise.all(
      (sessions ?? []).map(async (session) => {
        const { data, error } = await supabaseAdmin.storage
          .from("strips")
          .createSignedUrl(session.file_path, 300, {
            download: `punto-curly-${session.id}.png`,
          });

        if (error) {
          console.error("Photo signed URL:", error);
          return null;
        }

        return {
          id: session.id,
          designId: session.design_id,
          createdAt: session.created_at,
          isTest: session.is_test,
          isEmergency: session.is_emergency,
          url: data.signedUrl,
        };
      }),
    );

    return NextResponse.json({
      photos: photos.filter(Boolean),
    });
  } catch (error) {
    console.error("Admin photos route:", error);

    return NextResponse.json(
      { error: "Error al cargar las fotografías" },
      { status: 500 },
    );
  }
}
