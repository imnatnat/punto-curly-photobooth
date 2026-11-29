import { loadImage } from "@/features/editor/render";

// Hoja 4x6 in a 300 dpi (1200x1800) con DOS tiras idénticas de 2x6 in (600x1800)
export async function composePrintSheet(stripPng: string): Promise<string> {
  const img = await loadImage(stripPng);
  const c = document.createElement("canvas");
  c.width = 1200;
  c.height = 1800;
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff";
  x.fillRect(0, 0, 1200, 1800);
  x.drawImage(img, 0, 0, 600, 1800);
  x.drawImage(img, 600, 0, 600, 1800);
  return c.toDataURL("image/png");
}
