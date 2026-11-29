export type Slot = { x: number; y: number; w: number; h: number };
export type Background = { type: "color" | "pattern" | "image"; value: string };

export interface Design {
  id: string;
  name: string;
  category: 1 | 2 | 3 | 4;
  width: number;
  height: number;
  slots: Slot[];
  background: Background;
  backgroundEditable: boolean;
  frameUrl?: string; // PNG con ventanas transparentes (arte del marco)
}

export interface Item {
  id: string;
  kind: "text" | "glyph" | "image";
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fill?: string;
  src?: string;
}

export interface Snapshot {
  items: Item[];
  background: Background;
  filterId: string;
}

// Cuántas fotos se toman: el diseño de 1 foto toma 2 para elegir
export const shotsFor = (d: Design) => (d.category === 1 ? 2 : d.category);
export const slotFor = (d: Design, i: number) =>
  d.slots[Math.min(i, d.slots.length - 1)];
