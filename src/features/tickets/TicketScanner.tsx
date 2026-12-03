"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";

export default function TicketScanner({
  onScan,
  onCancel,
}: {
  onScan: (token: string) => void;
  onCancel: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(true);
  const processing = useRef(false);

  useEffect(() => {
    const reader = new BrowserMultiFormatReader();
    let controls: { stop: () => void } | undefined;
    let mounted = true;

    const startCamera = async () => {
      try {
        if (!videoRef.current) return;

        controls = await reader.decodeFromVideoDevice(
          undefined,
          videoRef.current,
          (result) => {
            if (!result || processing.current || !mounted) return;

            processing.current = true;
            onScan(result.getText().trim());

            // Si el boleto no es válido, permite intentar otro QR.
            window.setTimeout(() => {
              processing.current = false;
            }, 2500);
          },
        );

        if (mounted) {
          setStarting(false);
        } else {
          controls.stop();
        }
      } catch {
        if (mounted) {
          setError(
            "NO PUDIMOS ACTIVAR LA CÁMARA. REVISA LOS PERMISOS DEL NAVEGADOR.",
          );
          setStarting(false);
        }
      }
    };

    void startCamera();

    return () => {
      mounted = false;
      controls?.stop();
    };
  }, [onScan]);

  return (
    <main className="screen">
      <h1>ESCANEA TU BOLETO</h1>
      <p>Coloca el código QR dentro del recuadro.</p>

      <div
        style={{
          width: "min(82vw, 480px)",
          aspectRatio: "1",
          position: "relative",
          overflow: "hidden",
          borderRadius: 20,
          border: "4px solid #08646a",
          background: "#111",
        }}
      >
        <video
          ref={videoRef}
          muted
          playsInline
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />

        <div
          style={{
            position: "absolute",
            inset: "15%",
            border: "3px solid #8be7f0",
            borderRadius: 14,
            pointerEvents: "none",
          }}
        />
      </div>

      {starting && <p>ACTIVANDO CÁMARA…</p>}
      {error && <p>{error}</p>}

      <button className="btn ghost" onClick={onCancel}>
        CANCELAR
      </button>
    </main>
  );
}
