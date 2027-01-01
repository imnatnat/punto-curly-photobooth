
"use client";

import { useEffect, useState } from "react";
import type { Design } from "@/types";
import { playPrint } from "@/lib/sound";

export default function ResultScreen({
  png,
  design,
  onSave,
}: {
  png: string;
  design: Design;
  onSave={() => reset(false)}
}) {
  const [printed, setPrinted] = useState(false);

  useEffect(() => {
    playPrint();

    const t = setTimeout(() => setPrinted(true), 3500);

    return () => clearTimeout(t);
  }, []);

  return (
    <div className="screen">
      <div className="printer">
        <div className="printer-slot" />
        <div className="printer-window">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="strip-out"
            src={png}
            alt="Tu photostrip"
            style={{ aspectRatio: `${design.width} / ${design.height}` }}
          />
        </div>
      </div>

      {printed && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "center",
            gap: "24px",
            width: "100%",
            maxWidth: "1000px",
            margin: "24px auto 0",
            padding: "0 20px",
          }}
        >
          <div
            style={{
              flex: "1 1 320px",
              textAlign: "center",
              fontSize: "clamp(28px, 4vw, 48px)",
              lineHeight: 1.15,
              fontWeight: 900,
              color: "var(--foreground)",
            }}
          >
            ¡NATALIA TE AYUDA A GUARDAR TU FOTO! ¡LLÁMALA!
          </div>

          <button
            className="btn big"
            onClick={onSave}
            style={{
              flex: "0 1 280px",
              minWidth: "220px",
              fontSize: "clamp(24px, 3vw, 36px)",
              fontWeight: 900,
            }}
          >
            TERMINAR
          </button>
        </div>
      )}
    </div>
  );
}
