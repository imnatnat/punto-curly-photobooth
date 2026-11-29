import type { Design } from "@/types";

const W = 600; // 2 in a 300 dpi
const H = 1800; // 6 in a 300 dpi

export const DEFAULT_DESIGNS: Design[] = [
  {
    id: "1-negro",
    name: "Clásico negro",
    category: 1,
    width: W,
    height: H,
    backgroundEditable: true,
    background: { type: "color", value: "#000000" },
    slots: [{ x: 50, y: 260, w: 500, h: 750 }],
  },
  {
    id: "1-puntos",
    name: "Puntos",
    category: 1,
    width: W,
    height: H,
    backgroundEditable: false,
    background: { type: "pattern", value: "dots-dark" },
    slots: [{ x: 50, y: 260, w: 500, h: 750 }],
  },
  {
    id: "2-negro",
    name: "Dúo negro",
    category: 2,
    width: W,
    height: H,
    backgroundEditable: true,
    background: { type: "color", value: "#000000" },
    slots: [
      { x: 50, y: 140, w: 500, h: 640 },
      { x: 50, y: 830, w: 500, h: 640 },
    ],
  },
  {
    id: "2-blanco",
    name: "Dúo blanco",
    category: 2,
    width: W,
    height: H,
    backgroundEditable: true,
    background: { type: "color", value: "#FFFFFF" },
    slots: [
      { x: 50, y: 140, w: 500, h: 640 },
      { x: 50, y: 830, w: 500, h: 640 },
    ],
  },
  {
    id: "3-negro",
    name: "Trío negro",
    category: 3,
    width: W,
    height: H,
    backgroundEditable: true,
    background: { type: "color", value: "#000000" },
    slots: [
      { x: 50, y: 100, w: 500, h: 450 },
      { x: 50, y: 590, w: 500, h: 450 },
      { x: 50, y: 1080, w: 500, h: 450 },
    ],
  },
  {
    id: "3-ajedrez",
    name: "Trío ajedrez",
    category: 3,
    width: W,
    height: H,
    backgroundEditable: false,
    background: { type: "pattern", value: "checker-dark" },
    slots: [
      { x: 50, y: 100, w: 500, h: 450 },
      { x: 50, y: 590, w: 500, h: 450 },
      { x: 50, y: 1080, w: 500, h: 450 },
    ],
  },
  {
    id: "4-tira",
    name: "Tira clásica",
    category: 4,
    width: W,
    height: H,
    backgroundEditable: true,
    background: { type: "color", value: "#000000" },
    slots: [
      { x: 50, y: 70, w: 500, h: 340 },
      { x: 50, y: 440, w: 500, h: 340 },
      { x: 50, y: 810, w: 500, h: 340 },
      { x: 50, y: 1180, w: 500, h: 340 },
    ],
  },
  {
    id: "4-cuadro",
    name: "Cuadrícula",
    category: 4,
    width: W,
    height: H,
    backgroundEditable: true,
    background: { type: "color", value: "#000000" },
    slots: [
      { x: 40, y: 100, w: 250, h: 500 },
      { x: 310, y: 100, w: 250, h: 500 },
      { x: 40, y: 630, w: 250, h: 500 },
      { x: 310, y: 630, w: 250, h: 500 },
    ],
  },
];

export const COLORS = [
  "#000000",
  "#FFFFFF",
  "#F5F0E6",
  "#CFCFCF",
  "#444444",
  "#8B0000",
  "#1F3D2B",
  "#1E2A5A",
];
export const TEXT_COLORS = [
  "#000000",
  "#FFFFFF",
  "#8B0000",
  "#1F3D2B",
  "#1E2A5A",
  "#C9A227",
];
export const PATTERN_IDS = [
  "dots-dark",
  "dots-light",
  "stripes-dark",
  "stripes-light",
  "checker-dark",
  "checker-light",
  "grid-dark",
  "grid-light",
];
export const FONTS = [
  "Bebas Neue",
  "Playfair Display",
  "Pacifico",
  "Space Mono",
];

export const STICKER_CATEGORIES = [
  { id: "corazones", label: "Corazones" },
  { id: "estrellas", label: "Estrellas" },
  { id: "flores", label: "Flores" },
  { id: "caritas", label: "Caritas" },
  { id: "temporada", label: "Temporada" },
  { id: "punto-curly", label: "Punto Curly" },
];

export const GLYPHS: Record<string, string[]> = {
  corazones: ["♥", "♡", "❤", "❥", "❦", "❣"],
  estrellas: ["★", "☆", "✦", "✧", "✪", "✯"],
  flores: ["✿", "❀", "❁", "✾", "❃", "✻"],
  caritas: ["☺", "☻", "😎", "🤪", "🥳", "😍"],
  temporada: ["❄", "☃", "🎄", "🎁", "🔔", "✨"],
  "punto-curly": ["PUNTO CURLY", "#PUNTOCURLY"],
};
