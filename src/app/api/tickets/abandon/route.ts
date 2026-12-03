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

    const { data, error } = await supabaseAdmin.rpc("abandon_ticket", {
      p_reservation_id: reservationId,
      p_reason: "Sesión cancelada por el invitado",
    });

    if (error) {
      console.error("abandon_ticket:", error);
      return NextResponse.json(
        { error: "No pudimos cerrar la reserva" },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: Boolean(data) });
  } catch {
    return NextResponse.json(
      { error: "Error al cerrar la reserva" },
      { status: 500 },
    );
  }
}
