import type { Slot } from "@/types";
import { FILTERS } from "./filters";

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => res(i);
    i.onerror = () => rej(new Error("image load failed"));
    i.src = src;
  });
}

// Recorta la foto (cover) al tamaño exacto de la ventana y aplica el filtro
export async function renderPhoto(
  src: string,
  slot: Slot,
  filterId: string,
): Promise<HTMLCanvasElement> {
  const img = await loadImage(src);
  const c = document.createElement("canvas");
  c.width = slot.w;
  c.height = slot.h;
  const ctx = c.getContext("2d")!;
  const s = Math.max(slot.w / img.width, slot.h / img.height);
  const w = img.width * s;
  const h = img.height * s;
  ctx.drawImage(img, (slot.w - w) / 2, (slot.h - h) / 2, w, h);
  const f = FILTERS.find((x) => x.id === filterId);
  if (f && f.id !== "original") {
    const d = ctx.getImageData(0, 0, slot.w, slot.h);
    f.apply(d);
    ctx.putImageData(d, 0, 0);
  }
  return c;
}

export async function renderPhotoSource(
  src: string,
  slot: Slot,
  filterId: string,
): Promise<HTMLCanvasElement> {
  const img = await loadImage(src);

  // Keep enough resolution for zooming
  const resize = Math.min(
    1,
    Math.max((slot.w * 3) / img.width, (slot.h * 3) / img.height),
  );

  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.width * resize));
  c.height = Math.max(1, Math.round(img.height * resize));

  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, c.width, c.height);

  const f = FILTERS.find((x) => x.id === filterId);

  if (f && f.id !== "original") {
    const d = ctx.getImageData(0, 0, c.width, c.height);
    f.apply(d);
    ctx.putImageData(d, 0, 0);
  }

  return c;
}

// El espiral del logo (negro sobre blanco) -> sticker con transparencia y color elegido
export async function makeSpiral(
  rgb: [number, number, number],
): Promise<string> {
  const img = await loadImage("/spiral.png");
  const c = document.createElement("canvas");
  c.width = c.height = 400;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, 400, 400);
  const d = ctx.getImageData(0, 0, 400, 400);
  for (let i = 0; i < d.data.length; i += 4) {
    const lum = d.data[i];
    d.data[i + 3] = 255 - lum;
    d.data[i] = rgb[0];
    d.data[i + 1] = rgb[1];
    d.data[i + 2] = rgb[2];
  }
  ctx.putImageData(d, 0, 0);
  return c.toDataURL("image/png");
}

// Garantiza que el PNG final mida EXACTAMENTE w x h (p. ej. 600x1800 = 2x6 in a 300 dpi)
export async function normalizePng(
  url: string,
  w: number,
  h: number,
): Promise<string> {
  const img = await loadImage(url);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.getContext("2d")!.drawImage(img, 0, 0, w, h);
  return c.toDataURL("image/png");
}
