"use client";

export default function StartScreen({ onStart }: { onStart: () => void }) {
  const fullscreen = () => {
    const el = document.documentElement;
    if (!document.fullscreenElement) void el.requestFullscreen?.();
    else void document.exitFullscreen?.();
  };

  return (
    <div className="screen">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="spiral" src="/spiral.png" alt="" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="logo" src="/logo.png" alt="Punto Curly" />
      <h2>PHOTOBOOTH</h2>
      <p>
        1. ELIGE TU DISEÑO &nbsp;·&nbsp; 2. POSA PARA LA CÁMARA &nbsp;·&nbsp; 3.
        DECORA &nbsp;·&nbsp; 4. ESCANEA TU QR
      </p>
      <button className="btn big pulse" onClick={onStart}>
        COMENZAR
      </button>
      <button className="btn ghost small" onClick={fullscreen}>
        PANTALLA COMPLETA
      </button>
    </div>
  );
}
