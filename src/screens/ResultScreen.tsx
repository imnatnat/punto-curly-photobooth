"use client";
import { useEffect, useState } from "react";
import type { Design } from "@/types";
import { playPrint } from "@/lib/sound";

export default function ResultScreen({
  png,
  design,
  canRetry,
  onRetry,
  onSave,
}: {
  png: string;
  design: Design;
  canRetry: boolean;
  onRetry: () => void;
  onSave: () => void;
}) {
  const [printed, setPrinted] = useState(false);
  useEffect(() => {
    playPrint();

    const t = setTimeout(() => setPrinted(true), 5000);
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
      {printed ? (
        <div className="row">
          {canRetry && (
            <button className="btn ghost" onClick={onRetry}>
              ↺ REPETIR TODO
            </button>
          )}
          <button className="btn big" onClick={onSave}>
            GUARDAR
          </button>
        </div>
      ) : (
        <p>IMPRIMIENDO…</p>
      )}
    </div>
  );
}
