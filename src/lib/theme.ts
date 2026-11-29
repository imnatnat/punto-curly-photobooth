"use client";
import { useEffect } from "react";
import { supabase } from "@/lib/supabase";

export function applyTheme(t: { bg?: string; fg?: string }) {
  const r = document.documentElement.style;
  if (t.bg) r.setProperty("--bg", t.bg);
  if (t.fg) r.setProperty("--fg", t.fg);
}

export function useTheme() {
  useEffect(() => {
    supabase
      .from("settings")
      .select("value")
      .eq("key", "theme")
      .maybeSingle()
      .then(({ data }) => {
        if (data?.value) applyTheme(data.value as { bg?: string; fg?: string });
      });
  }, []);
}
