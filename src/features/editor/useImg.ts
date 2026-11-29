"use client";
import { useEffect, useState } from "react";
import { loadImage } from "./render";

export function useImg(src?: string | null) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!src) {
      setImg(null);
      return;
    }
    let ok = true;
    loadImage(src)
      .then((i) => ok && setImg(i))
      .catch(() => ok && setImg(null));
    return () => {
      ok = false;
    };
  }, [src]);
  return img;
}
