export type Slot = { x: number; y: number; w: number; h: number };

export type Background = {
  type: "color" | "pattern" | "image";
  value: string;
};

export interface Design {
  id: string;
  name: string;
  category: 1 | 2 | 3 | 4;
  width: number;
  height: number;
  slots: Slot[];
  background: Background;
  backgroundEditable: boolean;
  frameUrl: string;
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

export const shotsFor = (design: Design) => design.slots.length;
export const slotFor = (design: Design, index: number) => design.slots[index];

export interface PhotoAdjustment {
  x: number;
  y: number;
  zoom: number;
}

export interface Snapshot {
  items: Item[];
  background: Background;
  filterId: string;
  photoAdjustments: PhotoAdjustment[];
}
