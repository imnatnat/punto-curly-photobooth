"use client";

/* eslint-disable @next/next/no-img-element */

import { useRef, useState } from "react";

export default function StartScreen({ onStart }: { onStart: () => void }) {
  const [opening, setOpening] = useState(false);

  const enter = () => {
    if (opening) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onStart();
      return;
    }

    setOpening(true);

    window.setTimeout(() => {
      onStart();
    }, 2200);
  };

  const fullscreen = () => {
    const el = document.documentElement;

    if (!document.fullscreenElement) {
      void el.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  };

  const [showEasterEgg, setShowEasterEgg] = useState(false);
  const logoClicks = useRef(0);

  const handleLogoClick = () => {
    logoClicks.current += 1;

    if (logoClicks.current >= 7) {
      logoClicks.current = 0;
      setShowEasterEgg(true);

      window.setTimeout(() => {
        setShowEasterEgg(false);
      }, 3500);
    }
  };

  return (
    <main className="intro-screen">
      <button
        className="intro-fullscreen"
        onClick={fullscreen}
        aria-label="Activar pantalla completa"
      >
        PANTALLA COMPLETA
      </button>

      <div className={`intro-stage ${opening ? "intro-opening" : ""}`}>
        <img
          className="intro-layer intro-floor"
          src="/inicio/2-piso-y-banquito.svg"
          alt=""
        />

        <img
          className="intro-layer intro-curtain intro-curtain-left"
          src="/inicio/4-cortina-izquierda.svg"
          alt=""
        />

        <img
          className="intro-layer intro-curtain intro-curtain-right"
          src="/inicio/5-cortina-derecha.svg"
          alt=""
        />

        <img
          className="intro-layer intro-bar"
          src="/inicio/3-barra-cortina.svg"
          alt=""
        />

        <img
          className="intro-layer intro-facade"
          src="/inicio/1-fachada.svg"
          alt=""
        />

        <img
          className="intro-layer intro-machine"
          src="/inicio/6-maquina.svg"
          alt=""
        />

        <div className="intro-sign">
          <span className="intro-photo">Photo</span>
          <span className="intro-booth">booth</span>
        </div>

        <button
          type="button"
          className="intro-logo-trigger"
          onClick={handleLogoClick}
          aria-label="Logo de Punto Curly"
        >
          <img
            className="intro-logo-image"
            src="/inicio/punto-curly-logo.png"
            alt=""
          />
        </button>

        <div className="intro-flash" />

        {showEasterEgg && (
          <div className="intro-easter-egg">
            <div className="intro-confetti">
              {Array.from({ length: 40 }, (_, i) => (
                <span
                  key={i}
                  style={{
                    left: `${(i * 37) % 100}%`,
                    animationDelay: `${(i % 9) * 0.07}s`,
                    animationDuration: `${1.8 + (i % 5) * 0.25}s`,
                  }}
                />
              ))}
            </div>

            <div className="intro-easter-message">Made by @imnat.nat</div>
          </div>
        )}

        <button
          className="intro-enter"
          onClick={enter}
          disabled={opening}
          aria-label="Entrar al photobooth"
        >
          <span>COMENZAR</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </main>
  );
}
