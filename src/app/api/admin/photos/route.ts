import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get("authorization");
    const token = authHeader?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return NextResponse.json({ error: "No autorizado." }, { status: 401 });
    }

    const {
      data: { user },
      error: userError,
    } = await supabaseAdmin.auth.getUser(token);

    if (userError || !user) {
      return NextResponse.json({ error: "Sesión inválida." }, { status: 401 });
    }

    const { data: admin, error: adminError } = await supabaseAdmin
      .from("admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminError || !admin) {
      return NextResponse.json({ error: "Sin permisos." }, { status: 403 });
    }

    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const { data: photos, error: photosError } = await supabaseAdmin
      .from("sessions")
      .select("id,design_id,file_path,created_at")
      .gte("created_at", cutoff)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(1000);

    if (photosError) {
      throw photosError;
    }

    const gallery = await Promise.all(
      (photos ?? []).map(async (photo) => {
        const { data, error } = await supabaseAdmin.storage
          .from("strips")
          .createSignedUrl(photo.file_path, 3600);

        return {
          id: photo.id,
          design_id: photo.design_id,
          created_at: photo.created_at,
          url: error ? null : data.signedUrl,
        };
      }),
    );

    return NextResponse.json({ photos: gallery });
  } catch (error) {
    console.error("Error al cargar la galería:", error);

    return NextResponse.json(
      { error: "No se pudieron cargar las fotografías." },
      { status: 500 },
    );
  }
}
