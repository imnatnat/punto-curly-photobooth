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
    const isEmergency = mode === "emergency";

    if (!["test", "ticket", "emergency"].includes(mode)) {
      return NextResponse.json(
        { error: "Tipo de sesión inválido" },
        { status: 400 },
      );
    }

    const reservationId = String(form.get("reservationId") ?? "");
    const testSessionId = String(form.get("testSessionId") ?? "");
    const testToken = String(form.get("testToken") ?? "");
    const emergencySessionId = String(form.get("emergencySessionId") ?? "");

    if (isTest) {
      if (!UUID_REGEX.test(testSessionId) || !isTestTokenValid(testToken)) {
        return NextResponse.json(
          { error: "Sesión de prueba inválida" },
          { status: 403 },
        );
      }
    } else if (isEmergency) {
      if (!UUID_REGEX.test(emergencySessionId)) {
        return NextResponse.json(
          { error: "Sesión de emergencia inválida" },
          { status: 400 },
        );
      }

      const { data: emergency, error } = await supabaseAdmin
        .from("photobooth_emergency_sessions")
        .select("id,completed_session_id")
        .eq("id", emergencySessionId)
        .maybeSingle();

      if (error) {
        console.error("Emergency session lookup:", error);

        return NextResponse.json(
          { error: "No pudimos verificar la sesión de emergencia" },
          { status: 500 },
        );
      }

      if (!emergency) {
        return NextResponse.json(
          { error: "Sesión de emergencia no autorizada" },
          { status: 403 },
        );
      }

      if (emergency.completed_session_id) {
        return NextResponse.json({ id: emergency.completed_session_id });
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

    // Evita duplicados si el navegador reintenta el guardado.
    const existingQuery = supabaseAdmin.from("sessions").select("id");

    const existing = isTest
      ? await existingQuery.eq("test_session_id", testSessionId).maybeSingle()
      : isEmergency
        ? await existingQuery
            .eq("emergency_session_id", emergencySessionId)
            .maybeSingle()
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
      if (isEmergency) {
        await supabaseAdmin
          .from("photobooth_emergency_sessions")
          .update({ completed_session_id: existing.data.id })
          .eq("id", emergencySessionId)
          .is("completed_session_id", null);
      }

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
      ticket_reservation_id: isTest || isEmergency ? null : reservationId,
      is_test: isTest,
      test_session_id: isTest ? testSessionId : null,
      is_emergency: isEmergency,
      emergency_session_id: isEmergency ? emergencySessionId : null,
    });

    if (inserted.error) {
      const duplicateQuery = supabaseAdmin.from("sessions").select("id");

      const duplicate = isTest
        ? await duplicateQuery
            .eq("test_session_id", testSessionId)
            .maybeSingle()
        : isEmergency
          ? await duplicateQuery
              .eq("emergency_session_id", emergencySessionId)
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

    if (isEmergency) {
      const { data: claimed, error: claimError } = await supabaseAdmin
        .from("photobooth_emergency_sessions")
        .update({ completed_session_id: id })
        .eq("id", emergencySessionId)
        .is("completed_session_id", null)
        .select("id")
        .maybeSingle();

      if (claimError || !claimed) {
        const { data: existingEmergency } = await supabaseAdmin
          .from("photobooth_emergency_sessions")
          .select("completed_session_id")
          .eq("id", emergencySessionId)
          .maybeSingle();

        if (existingEmergency?.completed_session_id !== id) {
          console.error("Emergency session completion:", claimError);

          await supabaseAdmin.from("sessions").delete().eq("id", id);
          insertedId = null;

          await supabaseAdmin.storage.from("strips").remove([path]);
          uploadedPath = null;

          if (existingEmergency?.completed_session_id) {
            return NextResponse.json({
              id: existingEmergency.completed_session_id,
            });
          }

          return NextResponse.json(
            { error: "La sesión de emergencia ya fue utilizada" },
            { status: 409 },
          );
        }
      }
    }

    // Solo las sesiones con boleto completan y consumen una reserva.
    if (!isTest && !isEmergency) {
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
