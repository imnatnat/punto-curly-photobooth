"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { DEFAULT_DESIGNS } from "@/config/layouts";
import type { Design } from "@/types";

// Usa los diseños de la base de datos; si está vacía, usa los de config/layouts.ts
export function useDesigns() {
  const [designs, setDesigns] = useState<Design[]>(DEFAULT_DESIGNS);
  useEffect(() => {
    supabase
      .from("designs")
      .select("data")
      .eq("active", true)
      .order("sort")
      .then(({ data }) => {
        if (data && data.length) setDesigns(data.map((r) => r.data as Design));
      });
  }, []);
  return designs;
}
