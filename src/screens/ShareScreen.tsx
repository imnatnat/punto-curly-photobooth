"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Design } from "@/types";
import { makeQr } from "@/features/qr/makeQr";

export default function ShareScreen({
  savePromise,
  onRetrySave,
  onFinish,
}: {
  png: string;
  design: Design;
  sessionMode: "ticket" | "test" | "emergency";
  savePromise: Promise<string> | null;
  onRetrySave: () => Promise<string>;
  onFinish: () => void;
}) {
  const [state, setState] = useState<"saving" | "qr" | "ok" | "error">(
    "saving",
  );
  const [qr, setQr] = useState("");
  const [left, setLeft] = useState(45);
  const started = useRef(false);

  const finishQr = useCallback(async (request: Promise<string>) => {
    setState("saving");
    setQr("");

    try {
      const id = await request;

      setState("qr");

      const generatedQr = await makeQr(`${location.origin}/d/${id}`);

      setQr(generatedQr);
      setLeft(45);
      setState("ok");
    } catch (error) {
      console.error("Save session:", error);
      setState("error");
    }
  }, []);

  useEffect(() => {
    if (started.current || !savePromise) return;

    started.current = true;
    void finishQr(savePromise);
  }, [savePromise, finishQr]);

  const retry = () => {
    void finishQr(onRetrySave());
  };

  useEffect(() => {
    if (state !== "ok") return;

    const timer = window.setInterval(() => {
      setLeft((value) => value - 1);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [state]);

  useEffect(() => {
    if (state === "ok" && left <= 0) {
      onFinish();
    }
  }, [left, state, onFinish]);

  return (
    <div className="screen">
      <h2>
        {state === "saving"
          ? "GUARDANDO TU FOTO…"
          : state === "qr"
            ? "PREPARANDO TU CÓDIGO QR…"
            : state === "error"
              ? "NO PUDIMOS GUARDAR TU FOTO"
              : "ESCANEA PARA DESCARGAR"}
      </h2>

      {state === "saving" && <p>Tu foto se está guardando en el servidor.</p>}

      {state === "qr" && <p>Tu foto ya está guardada. Generando QR...</p>}

      {state === "ok" && (
        <>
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
        </>
      )}

      {state === "error" && (
        <div className="row">
          <button className="btn" onClick={retry}>
            REINTENTAR
          </button>

          <button className="btn ghost" onClick={onFinish}>
            TERMINAR
          </button>
        </div>
      )}
    </div>
  );
}
