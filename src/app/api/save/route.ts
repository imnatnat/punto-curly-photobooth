import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { cleanupExpired } from "@/features/storage/cleanup";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isTestTokenValid(token: string) {
  const secret = process.env.PHOTOBOOTH_TEST_QR_TOKEN;

  if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) {
    return false;
  }

  const received = Buffer.from(token, "hex");
  const expected = Buffer.from(secret, "hex");

  return (
    received.length === expected.length && timingSafeEqual(received, expected)
  );
}

export async function POST(req: Request) {
  let uploadedPath: string | null = null;
  let insertedId: string | null = null;

  try {
    const form = await req.formData();

    const file = form.get("file");
    const designId = String(form.get("designId") ?? "");
    const mode = String(form.get("mode") ?? "ticket");

    const isTest = mode === "test";

    if (mode !== "test" && mode !== "ticket") {
      return NextResponse.json(
        { error: "Tipo de sesión inválido" },
        { status: 400 },
      );
    }

    const reservationId = String(form.get("reservationId") ?? "");
    const testSessionId = String(form.get("testSessionId") ?? "");
    const testToken = String(form.get("testToken") ?? "");

    if (isTest) {
      if (!UUID_REGEX.test(testSessionId) || !isTestTokenValid(testToken)) {
        return NextResponse.json(
          { error: "Sesión de prueba inválida" },
          { status: 403 },
        );
      }
    } else if (!UUID_REGEX.test(reservationId)) {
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

    // Evita duplicados cuando el navegador reintenta el guardado.
    const existingQuery = supabaseAdmin.from("sessions").select("id");

    const existing = isTest
      ? await existingQuery.eq("test_session_id", testSessionId).maybeSingle()
      : await existingQuery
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
      ticket_reservation_id: isTest ? null : reservationId,
      is_test: isTest,
      test_session_id: isTest ? testSessionId : null,
    });

    if (inserted.error) {
      // Si hubo dos intentos simultáneos, recupera la sesión existente.
      const duplicateQuery = supabaseAdmin.from("sessions").select("id");

      const duplicate = isTest
        ? await duplicateQuery
            .eq("test_session_id", testSessionId)
            .maybeSingle()
        : await duplicateQuery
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

    // Solo las sesiones reales completan y consumen un boleto.
    if (!isTest) {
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
