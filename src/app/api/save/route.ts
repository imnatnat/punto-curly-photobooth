import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { cleanupExpired } from "@/features/storage/cleanup";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: Request) {
  let uploadedPath: string | null = null;
  let insertedId: string | null = null;

  try {
    const form = await req.formData();

    const file = form.get("file");
    const designId = String(form.get("designId") ?? "");
    const reservationId = String(form.get("reservationId") ?? "");

    if (!UUID_REGEX.test(reservationId)) {
      return NextResponse.json({ error: "Reserva inválida" }, { status: 400 });
    }

    if (
      !(file instanceof File) ||
      file.type !== "image/png" ||
      file.size === 0 ||
      file.size > 4_000_000 ||
      !designId
    ) {
      return NextResponse.json(
        { error: "Archivo o diseño inválido" },
        { status: 400 },
      );
    }

    // Evita crear una segunda sesión si el navegador reintenta el guardado.
    const existing = await supabaseAdmin
      .from("sessions")
      .select("id")
      .eq("ticket_reservation_id", reservationId)
      .maybeSingle();

    if (existing.error) {
      console.error("Existing session lookup:", existing.error);

      return NextResponse.json(
        { error: "No pudimos verificar la sesión" },
        { status: 500 },
      );
    }

    if (existing.data) {
      return NextResponse.json({ id: existing.data.id });
    }

    const id = crypto.randomUUID();
    const path = `${id}.png`;
    uploadedPath = path;

    const buffer = Buffer.from(await file.arrayBuffer());

    const upload = await supabaseAdmin.storage
      .from("strips")
      .upload(path, buffer, {
        contentType: "image/png",
      });

    if (upload.error) {
      console.error("Storage upload:", upload.error);

      return NextResponse.json(
        { error: "No pudimos subir la fotografía" },
        { status: 500 },
      );
    }

    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const inserted = await supabaseAdmin.from("sessions").insert({
      id,
      design_id: designId,
      file_path: path,
      expires_at: expires,
      ticket_reservation_id: reservationId,
    });

    if (inserted.error) {
      // Puede ser un segundo intento simultáneo de la misma reserva.
      const duplicate = await supabaseAdmin
        .from("sessions")
        .select("id")
        .eq("ticket_reservation_id", reservationId)
        .maybeSingle();

      await supabaseAdmin.storage.from("strips").remove([path]);
      uploadedPath = null;

      if (duplicate.data) {
        return NextResponse.json({ id: duplicate.data.id });
      }

      console.error("Session insert:", inserted.error);

      return NextResponse.json(
        { error: "No pudimos registrar la sesión" },
        { status: 500 },
      );
    }

    insertedId = id;

    // Esta función vincula la sesión al boleto y lo marca como usado.
    const completed = await supabaseAdmin.rpc("complete_ticket_session", {
      p_reservation_id: reservationId,
      p_session_id: id,
    });

    if (completed.error || !completed.data) {
      console.error("complete_ticket_session:", completed.error);

      await supabaseAdmin.from("sessions").delete().eq("id", id);
      insertedId = null;

      await supabaseAdmin.storage.from("strips").remove([path]);
      uploadedPath = null;

      return NextResponse.json(
        { error: "El boleto ya no tiene una reserva activa" },
        { status: 409 },
      );
    }

    uploadedPath = null;
    insertedId = null;

    cleanupExpired().catch((error) => {
      console.error("Cleanup:", error);
    });

    return NextResponse.json({ id });
  } catch (error) {
    console.error("Save route:", error);

    if (insertedId) {
      await supabaseAdmin.from("sessions").delete().eq("id", insertedId);
    }

    if (uploadedPath) {
      await supabaseAdmin.storage.from("strips").remove([uploadedPath]);
    }

    return NextResponse.json(
      { error: "Error al guardar la sesión" },
      { status: 500 },
    );
  }
}
