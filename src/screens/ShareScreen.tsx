"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Design } from "@/types";
import { makeQr } from "@/features/qr/makeQr";

type SessionMode = "ticket" | "test" | "emergency";

export default function ShareScreen({
  png,
  design,
  sessionMode,
  reservationId,
  testSessionId,
  testToken,
  emergencySessionId,
  onFinish,
}: {
  png: string;
  design: Design;
  sessionMode: SessionMode;
  reservationId: string | null;
  testSessionId: string | null;
  testToken: string | null;
  emergencySessionId: string | null;
  onFinish: () => void;
}) {
  const [state, setState] = useState<"saving" | "ok" | "error">("saving");
  const [qr, setQr] = useState("");
  const [left, setLeft] = useState(45);
  const started = useRef(false);

  const save = useCallback(async () => {
    setState("saving");

    try {
      const blob = await (await fetch(png)).blob();
      const fd = new FormData();

      fd.append(
        "file",
        new File([blob], "strip.png", {
          type: "image/png",
        }),
      );
      fd.append("designId", design.id);
      fd.append("mode", sessionMode);

      if (sessionMode === "test") {
        if (!testSessionId || !testToken) {
          throw new Error("Missing test session information");
        }

        fd.append("testSessionId", testSessionId);
        fd.append("testToken", testToken);
      } else if (sessionMode === "emergency") {
        if (!emergencySessionId) {
          throw new Error("Missing emergency session information");
        }

        fd.append("emergencySessionId", emergencySessionId);
      } else {
        if (!reservationId) {
          throw new Error("Missing reservation");
        }

        fd.append("reservationId", reservationId);
      }

      const response = await fetch("/api/save", {
        method: "POST",
        body: fd,
      });

      const data = await response.json();

      if (!response.ok || !data.id) {
        throw new Error(data.error ?? "save failed");
      }

      setQr(await makeQr(`${location.origin}/d/${data.id}`));
      setLeft(45);
      setState("ok");
    } catch (error) {
      console.error("Save session:", error);
      setState("error");
    }
  }, [
    png,
    design.id,
    sessionMode,
    reservationId,
    testSessionId,
    testToken,
    emergencySessionId,
  ]);

  useEffect(() => {
    if (started.current) return;

    started.current = true;
    void save();
  }, [save]);

  useEffect(() => {
    if (state !== "ok") return;

    const t = window.setInterval(() => {
      setLeft((value) => value - 1);
    }, 1000);

    return () => window.clearInterval(t);
  }, [state]);

  useEffect(() => {
    if (state === "ok" && left <= 0) {
      onFinish();
    }
  }, [left, state, onFinish]);

  if (state === "saving") {
    return (
      <div className="screen">
        <h2>GUARDANDO TU FOTO…</h2>
        {sessionMode === "test" && <p>SESIÓN DE PRUEBA</p>}
        {sessionMode === "emergency" && <p>ACCESO DE EMERGENCIA</p>}
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="screen">
        <p>NO PUDIMOS GUARDAR TU FOTO. REVISA EL WIFI E INTÉNTALO DE NUEVO.</p>

        <div className="row">
          <button className="btn" onClick={save}>
            REINTENTAR
          </button>

          <button className="btn ghost" onClick={onFinish}>
            TERMINAR
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <h2>ESCANEA PARA DESCARGAR</h2>

      {sessionMode === "test" && <p>SESIÓN DE PRUEBA</p>}
      {sessionMode === "emergency" && <p>ACCESO DE EMERGENCIA</p>}

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="qr" src={qr} alt="Código QR de descarga" />

      <p>TU ENLACE ESTARÁ DISPONIBLE 24 HORAS</p>

      <div className="row">
        <button
          className="btn ghost small"
          onClick={() => setLeft((value) => value + 30)}
        >
          +30 SEG
        </button>

        <button className="btn" onClick={onFinish}>
          TERMINAR ({left}s)
        </button>
      </div>
    </div>
  );
}
