"use client";

import { useEffect, useState } from "react";
import { loadImage } from "./render";

export function useImg(src?: string | null) {
  const [loaded, setLoaded] = useState<{
    src: string;
    image: HTMLImageElement;
  } | null>(null);

  useEffect(() => {
    if (!src) return;

    let active = true;

    loadImage(src)
      .then((image) => {
        if (active) {
          setLoaded({ src, image });
        }
      })
      .catch(() => {
        // La imagen no está disponible.
      });

    return () => {
      active = false;
    };
  }, [src]);

  return src && loaded?.src === src ? loaded.image : null;
}
