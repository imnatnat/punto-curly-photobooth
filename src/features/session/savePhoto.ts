import type { Design } from "@/types";

type SessionMode = "ticket" | "test" | "emergency";

export async function savePhoto({
  png,
  design,
  sessionMode,
  reservationId,
  testSessionId,
  testToken,
  emergencySessionId,
}: {
  png: string;
  design: Design;
  sessionMode: SessionMode;
  reservationId: string | null;
  testSessionId: string | null;
  testToken: string | null;
  emergencySessionId: string | null;
}): Promise<string> {
  const imageResponse = await fetch(png);

  if (!imageResponse.ok) {
    throw new Error("No pudimos preparar la fotografía.");
  }

  const blob = await imageResponse.blob();
  const form = new FormData();

  form.append("file", new File([blob], "strip.png", { type: "image/png" }));
  form.append("designId", design.id);
  form.append("mode", sessionMode);

  if (sessionMode === "test") {
    if (!testSessionId || !testToken) {
      throw new Error("Faltan los datos de la sesión de prueba.");
    }

    form.append("testSessionId", testSessionId);
    form.append("testToken", testToken);
  } else if (sessionMode === "emergency") {
    if (!emergencySessionId) {
      throw new Error("Falta la sesión de emergencia.");
    }

    form.append("emergencySessionId", emergencySessionId);
  } else {
    if (!reservationId) {
      throw new Error("Falta la reserva del boleto.");
    }

    form.append("reservationId", reservationId);
  }

  const response = await fetch("/api/save", {
    method: "POST",
    body: form,
  });

  const data = await response.json();

  if (!response.ok || !data.id) {
    throw new Error(data.error ?? "No pudimos guardar la fotografía.");
  }

  return data.id;
}
