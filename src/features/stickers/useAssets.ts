"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export interface StickerRow {
  id: string;
  category: string;
  url: string;
}
export interface BackgroundRow {
  id: string;
  name: string;
  url: string;
}

export function useAssets() {
  const [stickers, setStickers] = useState<StickerRow[]>([]);
  const [backgrounds, setBackgrounds] = useState<BackgroundRow[]>([]);
  useEffect(() => {
    supabase
      .from("stickers")
      .select("id,category,url")
      .then(({ data }) => setStickers((data ?? []) as StickerRow[]));
    supabase
      .from("backgrounds")
      .select("id,name,url")
      .then(({ data }) => setBackgrounds((data ?? []) as BackgroundRow[]));
  }, []);
  return { stickers, backgrounds };
}
