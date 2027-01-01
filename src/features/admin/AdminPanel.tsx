"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import {
  SessionsTab,
  DesignsTab,
  AssetsTab,
  ThemeTab,
  StickerCategoriesTab,
} from "./AdminTabs";
import { TicketsTab } from "./TicketsTab";
import { EmergencyModeTab } from "./EmergencyModeTab";
import { TicketReactivationTab } from "./TicketReactivationTab";
import PhotosTab from "./PhotosTab";
import { useStickerCategories } from "@/features/stickers/useAssets";

type Tab =
  | "sesiones"
  | "fotos"
  | "boletos"
  | "reactivar"
  | "acceso"
  | "diseños"
  | "stickers"
  | "categorias"
  | "fondos"
  | "colores";

export default function AdminPanel() {
  const [session, setSession] = useState<Session | null>(null);
  const [adminCheck, setAdminCheck] = useState<{
    userId: string;
    isAdmin: boolean;
  } | null>(null);

  const isAdmin =
    session && adminCheck?.userId === session.user.id
      ? adminCheck.isAdmin
      : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("sesiones");

  const { categories, refreshCategories } = useStickerCategories();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));

    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) return;

    let active = true;

    supabase
      .from("admins")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (active) {
          setAdminCheck({
            userId,
            isAdmin: !!data,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) setError("Correo o contraseña incorrectos.");
  };

  if (!session) {
    return (
      <div className="admin">
        <form className="stack" onSubmit={login}>
          <h2>ADMINISTRACIÓN</h2>

          <input
            className="input"
            type="email"
            placeholder="Correo"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            className="input"
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && <p>{error}</p>}

          <button className="btn" type="submit">
            ENTRAR
          </button>
        </form>
      </div>
    );
  }

  if (isAdmin === false) {
    return (
      <div className="admin stack">
        <h2>SIN PERMISOS</h2>
        <p>Esta cuenta no es administradora.</p>

        <button className="btn" onClick={() => supabase.auth.signOut()}>
          SALIR
        </button>
      </div>
    );
  }

  if (isAdmin === null) {
    return (
      <div className="admin">
        <p>Cargando…</p>
      </div>
    );
  }

  const tabs: Tab[] = [
    "sesiones",
    "fotos",
    "boletos",
    "reactivar",
    "acceso",
    "diseños",
    "stickers",
    "categorias",
    "fondos",
    "colores",
  ];

  return (
    <div className="admin">
      <div
        className="row"
        style={{ justifyContent: "space-between", marginBottom: 16 }}
      >
        <div className="row">
          {tabs.map((t) => (
            <button
              key={t}
              className={`btn small tab ${tab === t ? "active" : ""}`}
              onClick={() => setTab(t)}
            >
              {t.toUpperCase()}
            </button>
          ))}
        </div>

        <button
          className="btn ghost small"
          onClick={() => supabase.auth.signOut()}
        >
          SALIR
        </button>
      </div>

      {tab === "sesiones" && <SessionsTab />}

      {tab === "fotos" && <PhotosTab accessToken={session.access_token} />}

      {tab === "boletos" && <TicketsTab accessToken={session.access_token} />}

      {tab === "reactivar" && (
        <TicketReactivationTab accessToken={session.access_token} />
      )}

      {tab === "acceso" && (
        <EmergencyModeTab accessToken={session.access_token} />
      )}

      {tab === "diseños" && <DesignsTab />}

      {tab === "stickers" && <AssetsTab table="stickers" cats={categories} />}

      {tab === "categorias" && (
        <StickerCategoriesTab
          categories={categories}
          refresh={refreshCategories}
        />
      )}

      {tab === "fondos" && <AssetsTab table="backgrounds" />}

      {tab === "colores" && <ThemeTab />}
    </div>
  );
}
