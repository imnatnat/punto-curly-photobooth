"use client";

import { useEffect, useRef, useState } from "react";
import type { Design } from "@/types";

type Props = {
  design: Design;
  photos: (string | null)[];
};

type PreviewStatus = {
  design: Design;
  photos: (string | null)[];
  ready: boolean;
  error: string;
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`No se pudo cargar: ${src}`));
    image.src = src;
  });
}

function drawCover(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const scale = Math.max(width / image.width, height / image.height);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.width - sourceWidth) / 2;
  const sourceY = (image.height - sourceHeight) / 2;

  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    x,
    y,
    width,
    height,
  );
}

export default function DesignPreview({ design, photos }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<PreviewStatus | null>(null);

  const currentStatus =
    status?.design === design && status.photos === photos ? status : null;

  const ready = currentStatus?.ready ?? false;
  const error = currentStatus?.error ?? "";

  useEffect(() => {
    let cancelled = false;

    async function render() {
      try {
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");

        if (!canvas || !context) return;

        canvas.width = design.width;
        canvas.height = design.height;

        context.fillStyle = design.background.value || "#ffffff";
        context.fillRect(0, 0, design.width, design.height);

        for (let index = 0; index < design.slots.length; index += 1) {
          const slot = design.slots[index];
          const photo = photos[index];

          context.fillStyle = "#dedede";
          context.fillRect(slot.x, slot.y, slot.w, slot.h);

          if (photo) {
            const image = await loadImage(photo);
            if (cancelled) return;
            drawCover(context, image, slot.x, slot.y, slot.w, slot.h);
          } else {
            context.save();
            context.fillStyle = "#777777";
            context.textAlign = "center";
            context.textBaseline = "middle";
            context.font = `bold ${Math.max(24, Math.round(slot.w * 0.055))}px Arial`;
            context.fillText(
              `FOTO ${index + 1}`,
              slot.x + slot.w / 2,
              slot.y + slot.h / 2,
            );
            context.restore();
          }
        }

        if (!design.frameUrl) {
          throw new Error("El diseño no tiene un marco configurado.");
        }

        const frame = await loadImage(design.frameUrl);
        if (cancelled) return;

        context.drawImage(frame, 0, 0, design.width, design.height);

        if (!cancelled) {
          setStatus({ design, photos, ready: true, error: "" });
        }
      } catch (cause) {
        if (!cancelled) {
          setStatus({
            design,
            photos,
            ready: false,
            error:
              cause instanceof Error
                ? cause.message
                : "Error al generar la vista previa.",
          });
        }
      }
    }

    void render();

    return () => {
      cancelled = true;
    };
  }, [design, photos]);

  function download() {
    const canvas = canvasRef.current;
    if (!canvas || !ready) return;

    const link = document.createElement("a");
    link.download = `${design.id}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  return (
    <div className="template-preview">
      <div className="template-canvas-wrap">
        <canvas
          ref={canvasRef}
          aria-label={`Vista previa: ${design.name}`}
          style={{ width: "100%", height: "auto", display: "block" }}
        />
      </div>

      {error && <p className="template-error">{error}</p>}

      <button
        className="template-download"
        type="button"
        onClick={download}
        disabled={!ready}
      >
        {ready ? "DESCARGAR PNG" : "GENERANDO VISTA PREVIA…"}
      </button>
    </div>
  );
}
