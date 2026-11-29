"use client";
import { useCallback, useEffect, useState } from "react";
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

export interface StickerCategory {
  id: string;
  label: string;
  sort_order: number;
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

export function useStickerCategories() {
  const [categories, setCategories] = useState<StickerCategory[]>([]);

  const refreshCategories = useCallback(async () => {
    const { data, error } = await supabase
      .from("sticker_categories")
      .select("id,label,sort_order")
      .order("sort_order", { ascending: true });

    if (!error) {
      setCategories((data ?? []) as StickerCategory[]);
    } else {
      console.error("Error al cargar categorías:", error.message);
    }
  }, []);

  useEffect(() => {
    void refreshCategories();
  }, [refreshCategories]);

  return { categories, refreshCategories };
}
