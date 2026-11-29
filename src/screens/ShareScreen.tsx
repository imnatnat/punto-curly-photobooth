"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Design } from "@/types";
import { makeQr } from "@/features/qr/makeQr";

export default function ShareScreen({
  png,
  design,
  onFinish,
}: {
  png: string;
  design: Design;
  onFinish: () => void;
}) {
  const [state, setState] = useState<"saving" | "ok" | "error">("saving");
  const [qr, setQr] = useState("");
  const [left, setLeft] = useState(90);
  const started = useRef(false);

  const save = useCallback(async () => {
    setState("saving");
    try {
      const blob = await (await fetch(png)).blob();
      const fd = new FormData();
      fd.append("file", new File([blob], "strip.png", { type: "image/png" }));
      fd.append("designId", design.id);
      const r = await fetch("/api/save", { method: "POST", body: fd });
      if (!r.ok) throw new Error("save failed");
      const { id } = (await r.json()) as { id: string };
      setQr(await makeQr(`${location.origin}/d/${id}`));
      setLeft(90);
      setState("ok");
    } catch {
      setState("error");
    }
  }, [png, design.id]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void save();
  }, [save]);

  // Regreso automático al inicio (tiempo para escanear)
  useEffect(() => {
    if (state !== "ok") return;
    const t = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(t);
  }, [state]);
  useEffect(() => {
    if (state === "ok" && left <= 0) onFinish();
  }, [left, state, onFinish]);

  if (state === "saving")
    return (
      <div className="screen">
        <h2>GUARDANDO TU FOTO…</h2>
      </div>
    );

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
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="qr" src={qr} alt="Código QR de descarga" />
      <p>TU ENLACE ESTARÁ DISPONIBLE 24 HORAS</p>
      <div className="row">
        <div className="disabled-field">WHATSAPP — PRÓXIMAMENTE</div>
        <div className="disabled-field">CORREO — PRÓXIMAMENTE</div>
      </div>
      <div className="row">
        <button
          className="btn ghost small"
          onClick={() => setLeft((l) => l + 30)}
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
