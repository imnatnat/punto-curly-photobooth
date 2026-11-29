import type { Design } from "@/types";

// Coordinates measured on the original PNGs (1200px wide unless noted).
// Photos are drawn first; each transparent PNG is then placed over them.
export const DEFAULT_DESIGNS: Design[] = [
  {
    id: "template-1",
    name: "Estrellas",
    category: 3,
    width: 1200,
    height: 3600,
    frameUrl: "/templates/1.png",
    backgroundEditable: false,
    background: { type: "color", value: "#000000" },
    slots: [
      { x: 70, y: 114, w: 1060, h: 1009 },
      { x: 70, y: 1139, w: 1060, h: 1009 },
      { x: 70, y: 2164, w: 1060, h: 1009 },
    ],
  },
  {
    id: "template-2",
    name: "Corazones",
    category: 3,
    width: 1200,
    height: 3600,
    frameUrl: "/templates/2.png",
    backgroundEditable: false,
    background: { type: "color", value: "#000000" },
    slots: [
      { x: 67, y: 135, w: 1072, h: 937 },
      { x: 67, y: 1163, w: 1072, h: 938 },
      { x: 67, y: 2192, w: 1072, h: 937 },
    ],
  },
  {
    id: "template-3",
    name: "Boarding pass",
    category: 3,
    width: 1200,
    height: 3600,
    frameUrl: "/templates/3.png",
    backgroundEditable: false,
    background: { type: "color", value: "#FFFFFF" },
    slots: [
      { x: 170, y: 1299, w: 771, h: 705 },
      { x: 170, y: 2049, w: 771, h: 705 },
      { x: 170, y: 2799, w: 771, h: 705 },
    ],
  },
  {
    id: "template-4",
    name: "Ticket vertical",
    category: 3,
    width: 1200,
    height: 3600,
    frameUrl: "/templates/4.png",
    backgroundEditable: false,
    background: { type: "color", value: "#FFFFFF" },
    slots: [
      { x: 83, y: 738, w: 1037, h: 768 },
      { x: 83, y: 1534, w: 1037, h: 769 },
      { x: 83, y: 2330, w: 1037, h: 769 },
    ],
  },
  {
    id: "template-5",
    name: "Entrada de evento",
    category: 3,
    width: 1200,
    height: 3600,
    frameUrl: "/templates/5.png",
    backgroundEditable: false,
    background: { type: "color", value: "#000000" },
    slots: [
      { x: 101, y: 715, w: 999, h: 733 },
      { x: 98, y: 1478, w: 1000, h: 734 },
      { x: 96, y: 2242, w: 999, h: 733 },
    ],
  },
  {
    id: "template-6",
    name: "Tira clásica",
    category: 4,
    width: 1200,
    height: 3600,
    frameUrl: "/templates/6.png",
    backgroundEditable: false,
    background: { type: "color", value: "#000000" },
    slots: [
      { x: 68, y: 80, w: 1067, h: 744 },
      { x: 68, y: 887, w: 1067, h: 743 },
      { x: 68, y: 1694, w: 1067, h: 743 },
      { x: 68, y: 2501, w: 1067, h: 743 },
    ],
  },
  {
    id: "template-7",
    name: "Tira de lunares",
    category: 4,
    width: 1200,
    height: 3600,
    frameUrl: "/templates/7.png",
    backgroundEditable: false,
    background: { type: "color", value: "#000000" },
    slots: [
      { x: 68, y: 80, w: 1067, h: 744 },
      { x: 68, y: 887, w: 1067, h: 743 },
      { x: 68, y: 1693, w: 1067, h: 745 },
      { x: 68, y: 2501, w: 1067, h: 743 },
    ],
  },
  {
    id: "template-8",
    name: "Cuadrícula Punto Curly",
    category: 4,
    width: 1200,
    height: 1800,
    frameUrl: "/templates/8.png",
    backgroundEditable: false,
    background: { type: "color", value: "#000000" },
    slots: [
      { x: 52, y: 305, w: 548, h: 709 },
      { x: 618, y: 305, w: 548, h: 709 },
      { x: 52, y: 1037, w: 548, h: 709 },
      { x: 618, y: 1037, w: 548, h: 709 },
    ],
  },
  {
    id: "template-9",
    name: "Credencial con foto",
    category: 1,
    width: 1800,
    height: 1200,
    frameUrl: "/templates/9.png",
    backgroundEditable: false,
    background: { type: "color", value: "#000000" },
    slots: [{ x: 89, y: 188, w: 616, h: 727 }],
  },
  {
    id: "template-10",
    name: "Identificación",
    category: 1,
    width: 1800,
    height: 1200,
    frameUrl: "/templates/10.png",
    backgroundEditable: false,
    background: { type: "color", value: "#FFFFFF" },
    slots: [{ x: 128, y: 241, w: 549, h: 631 }],
  },
];

export const COLORS = ["#FF29B0", "#C7FF29", "#7DCFD7", "#000000", "#FFFFFF"];

export const TEXT_COLORS = [
  "#FF29B0",
  "#C7FF29",
  "#7DCFD7",
  "#000000",
  "#FFFFFF",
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
  corazones: ["♥", "♡", "❤"],
  estrellas: ["★", "☆", "✦", "✧"],
};
