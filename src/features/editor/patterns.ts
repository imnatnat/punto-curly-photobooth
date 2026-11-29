// Patrones procedurales blanco/negro. id = "tipo-dark|light"
export function makePattern(id: string): HTMLCanvasElement {
  const [kind, tone] = id.split("-");
  const dark = tone === "dark";
  const bg = dark ? "#000" : "#fff";
  const fg = dark ? "#fff" : "#000";
  const c = document.createElement("canvas");
  c.width = c.height = 40;
  const x = c.getContext("2d")!;
  x.fillStyle = bg;
  x.fillRect(0, 0, 40, 40);
  x.fillStyle = fg;
  x.strokeStyle = fg;
  if (kind === "dots") {
    x.beginPath();
    x.arc(20, 20, 6, 0, Math.PI * 2);
    x.fill();
  }
  if (kind === "stripes") {
    x.fillRect(0, 0, 40, 14);
  }
  if (kind === "checker") {
    x.fillRect(0, 0, 20, 20);
    x.fillRect(20, 20, 20, 20);
  }
  if (kind === "grid") {
    x.lineWidth = 3;
    x.strokeRect(1.5, 1.5, 37, 37);
  }
  return c;
}
