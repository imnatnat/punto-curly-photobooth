"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { shotsFor, slotFor, type Design } from "@/types";
import { playShutter, playTick } from "@/lib/sound";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function CameraScreen({
  design,
  onDone,
}: {
  design: Design;
  onDone: (photos: string[]) => void;
}) {
  const total = shotsFor(design);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cancelled = useRef(false);

  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [shots, setShots] = useState<(string | null)[]>(
    Array(total).fill(null),
  );
  const [phase, setPhase] = useState<"live" | "review">("live");
  const [busy, setBusy] = useState(false);
  const [started, setStarted] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [current, setCurrent] = useState(0);
  const [pick, setPick] = useState(0);

  const startCamera = useCallback(async () => {
    setError("");
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      streamRef.current = s;
      const v = videoRef.current;
      if (v) {
        v.srcObject = s;
        await v.play();
      }
      setReady(true);
    } catch {
      setError(
        "No pudimos acceder a la cámara. Permite el acceso en el navegador e inténtalo de nuevo.",
      );
    }
  }, [setError, setReady]);

  useEffect(() => {
    cancelled.current = false;

    const frame = window.requestAnimationFrame(() => {
      if (!cancelled.current) {
        void startCamera();
      }
    });

    return () => {
      cancelled.current = true;
      window.cancelAnimationFrame(frame);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [startCamera]);

  // Captura el frame actual (efecto espejo, como un selfie)
  const capture = () => {
    const v = videoRef.current!;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const x = c.getContext("2d")!;
    x.translate(c.width, 0);
    x.scale(-1, 1);
    x.drawImage(v, 0, 0);
    return c.toDataURL("image/jpeg", 0.92);
  };

  const run = async (indices: number[]) => {
    setBusy(true);
    setStarted(true);
    setPhase("live");
    for (const i of indices) {
      setCurrent(i);
      for (let n = 5; n >= 1; n--) {
        if (cancelled.current) return;
        setCount(n);
        playTick();
        await sleep(1000);
      }
      setCount(null);
      if (cancelled.current) return;
      playShutter();
      setFlash(true);
      const img = capture();
      setShots((prev) => {
        const q = [...prev];
        q[i] = img;
        return q;
      });
      await sleep(300);
      setFlash(false);
      await sleep(500);
    }
    setBusy(false);
    setPhase("review");
  };

  const slot = slotFor(design, current);
  const confirm = () => {
    const all = shots as string[];
    onDone(design.category === 1 ? [all[pick]] : all);
  };

  if (error) {
    return (
      <div className="screen">
        <p>{error}</p>
        <button className="btn" onClick={startCamera}>
          REINTENTAR
        </button>
      </div>
    );
  }

  return (
    <div className="screen">
      {/* La cámara queda montada siempre para poder repetir fotos */}
      <div style={{ display: phase === "live" ? "contents" : "none" }}>
        <h2>
          {started
            ? `FOTO ${current + 1} DE ${total}`
            : design.category === 1
              ? "TOMAREMOS 2 FOTOS Y ELEGIRÁS 1"
              : `TOMAREMOS ${total} FOTOS`}
        </h2>
        <div className="live" style={{ aspectRatio: `${slot.w} / ${slot.h}` }}>
          <video ref={videoRef} playsInline muted autoPlay />
          {count !== null && <div className="count">{count}</div>}
          {flash && <div className="flash" />}
        </div>
        {!busy && (
          <button
            className="btn big"
            disabled={!ready}
            onClick={() => run(Array.from({ length: total }, (_, i) => i))}
          >
            {ready ? "TOMAR FOTOS" : "ACTIVANDO CÁMARA…"}
          </button>
        )}
      </div>

      {phase === "review" && (
        <>
          <h2>
            {design.category === 1
              ? "ELIGE TU FOTO FAVORITA"
              : "¿TE GUSTAN TUS FOTOS?"}
          </h2>
          <div className="shots">
            {shots.map((s, i) => (
              <div
                key={i}
                className={`shot ${design.category === 1 && pick === i ? "picked" : ""}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s ?? ""}
                  alt={`Foto ${i + 1}`}
                  style={{
                    aspectRatio: `${slotFor(design, i).w} / ${slotFor(design, i).h}`,
                    transform: "none",
                  }}
                  onClick={() => design.category === 1 && setPick(i)}
                />
                <button className="btn ghost small" onClick={() => run([i])}>
                  ↺ REPETIR
                </button>
              </div>
            ))}
          </div>
          <button className="btn big" onClick={confirm}>
            CONTINUAR
          </button>
        </>
      )}
    </div>
  );
}
