import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const reservationId = String(body.reservationId ?? "");

    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        reservationId,
      )
    ) {
      return NextResponse.json({ error: "Reserva inválida" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin.rpc("heartbeat_ticket", {
      p_reservation_id: reservationId,
    });

    if (error) {
      console.error("heartbeat_ticket:", error);
      return NextResponse.json(
        { error: "No pudimos renovar la reserva" },
        { status: 500 },
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "La reserva ya no está activa" },
        { status: 409 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Error al renovar la reserva" },
      { status: 500 },
    );
  }
}
