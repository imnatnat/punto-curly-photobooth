"use client";
import { useState } from "react";
import type { Design } from "@/types";
import DesignPreview from "@/components/DesignPreview";

export default function LayoutSelectScreen({
  designs,
  onSelect,
}: {
  designs: Design[];
  onSelect: (d: Design) => void;
}) {
  const [cat, setCat] = useState<1 | 2 | 3 | 4>(1);
  const list = designs.filter((d) => d.category === cat);

  return (
    <div className="screen">
      <h2>ELIGE TU DISEÑO</h2>
      <div className="row">
        {([1, 2, 3, 4] as const).map((n) => (
          <button
            key={n}
            className={`btn tab ${cat === n ? "active" : ""}`}
            onClick={() => setCat(n)}
          >
            {n} {n === 1 ? "FOTO" : "FOTOS"}
          </button>
        ))}
      </div>
      <div className="cards">
        {list.map((d) => (
          <button key={d.id} className="card" onClick={() => onSelect(d)}>
            <DesignPreview design={d} photos={[]} />
            <span>{d.name}</span>
          </button>
        ))}
        {!list.length && <p>Pronto habrá más diseños en esta categoría.</p>}
      </div>
    </div>
  );
}
