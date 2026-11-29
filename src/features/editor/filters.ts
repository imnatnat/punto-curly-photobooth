export interface PhotoFilter {
  id: string;
  name: string;
  apply: (d: ImageData) => void;
}

// Para agregar un filtro nuevo: añade un objeto a este arreglo.
export const FILTERS: PhotoFilter[] = [
  { id: "original", name: "Color original", apply: () => {} },
  {
    id: "bw",
    name: "Blanco y negro",
    apply: (d) => {
      const p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const g = p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114;
        p[i] = p[i + 1] = p[i + 2] = g;
      }
    },
  },
];
