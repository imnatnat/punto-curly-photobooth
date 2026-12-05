"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { applyTheme } from "@/lib/theme";
import { DEFAULT_DESIGNS } from "@/config/layouts";
import type { Design } from "@/types";

/* ---------- SESIONES ---------- */

interface SessionRow {
  id: string;
  is_test: boolean;
  is_emergency: boolean;
  design_id: string | null;
  created_at: string;
  expires_at: string;
  deleted_at: string | null;
}

export function SessionsTab() {
  const [rows, setRows] = useState<SessionRow[]>([]);
  const [total, setTotal] = useState(0);
  const [today, setToday] = useState(0);
  const [testTotal, setTestTotal] = useState(0);
  const [emergencyTotal, setEmergencyTotal] = useState(0);

  useEffect(() => {
    (async () => {
      const a = await supabase
        .from("sessions")
        .select("*", { count: "exact", head: true });

      setTotal(a.count ?? 0);

      const start = new Date();
      start.setHours(0, 0, 0, 0);

      const b = await supabase
        .from("sessions")
        .select("*", { count: "exact", head: true })
        .gte("created_at", start.toISOString());

      setToday(b.count ?? 0);

      const tests = await supabase
        .from("sessions")
        .select("*", { count: "exact", head: true })
        .eq("is_test", true);

      setTestTotal(tests.count ?? 0);

      const emergencies = await supabase
        .from("sessions")
        .select("*", { count: "exact", head: true })
        .eq("is_emergency", true);

      setEmergencyTotal(emergencies.count ?? 0);

      const r = await supabase
        .from("sessions")
        .select(
          "id,design_id,created_at,expires_at,deleted_at,is_test,is_emergency",
        )
        .order("created_at", { ascending: false })
        .limit(100);

      setRows((r.data ?? []) as SessionRow[]);
    })();
  }, []);

  return (
    <div className="stack" style={{ maxWidth: "none" }}>
      <h2>
        SESIONES: {total} en total · {today} hoy · {testTotal} de prueba ·{" "}
        {emergencyTotal} de emergencia
      </h2>

      <table>
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Diseño</th>
            <th>Foto</th>
            <th>Tipo</th>
            <th>Estado</th>
            <th>Vence</th>
          </tr>
        </thead>

        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{new Date(r.created_at).toLocaleString("es-MX")}</td>
              <td>{r.design_id}</td>
              <td>{r.deleted_at ? "No disponible" : "Guardada"}</td>
              <td>
                {r.is_test ? "TEST" : r.is_emergency ? "EMERGENCIA" : "REAL"}
              </td>
              <td>
                {r.deleted_at
                  ? "Eliminada"
                  : new Date(r.expires_at) < new Date()
                    ? "Vencida (pendiente de borrar)"
                    : "Disponible"}
              </td>
              <td>{new Date(r.expires_at).toLocaleString("es-MX")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- DISEÑOS ---------- */

interface DesignRow {
  id: string;
  data: Design;
  sort: number;
  active: boolean;
}

export function DesignsTab() {
  const [rows, setRows] = useState<DesignRow[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [json, setJson] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const r = await supabase.from("designs").select("*").order("sort");
    setRows((r.data ?? []) as DesignRow[]);
  }, []);

  useEffect(() => {
    let active = true;

    supabase
      .from("designs")
      .select("*")
      .order("sort")
      .then((r) => {
        if (active) {
          setRows((r.data ?? []) as DesignRow[]);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const seed = async () => {
    const { error } = await supabase.from("designs").upsert(
      DEFAULT_DESIGNS.map((d, i) => ({
        id: d.id,
        data: d,
        sort: i,
        active: true,
      })),
    );

    setMsg(error ? error.message : "Diseños base cargados.");
    void load();
  };

  const newDesign = () => {
    const d = {
      ...DEFAULT_DESIGNS[0],
      id: `nuevo-${Date.now()}`,
      name: "Nuevo diseño",
    };

    setEditing(d.id);
    setJson(JSON.stringify(d, null, 2));
  };

  const save = async () => {
    try {
      const d = JSON.parse(json) as Design;

      if (
        !d.id ||
        !d.name ||
        ![1, 2, 3, 4].includes(d.category) ||
        !Array.isArray(d.slots) ||
        !d.slots.length
      ) {
        throw new Error(
          "Faltan campos: id, name, category (1-4), width, height, slots, background.",
        );
      }

      const prev = rows.find((r) => r.id === d.id);

      const { error } = await supabase.from("designs").upsert({
        id: d.id,
        data: d,
        sort: prev?.sort ?? rows.length,
        active: prev?.active ?? true,
      });

      if (error) throw error;

      setMsg("Guardado.");
      setEditing(null);
      void load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "JSON inválido");
    }
  };

  const remove = async (id: string) => {
    if (!confirm("¿Eliminar este diseño?")) return;

    await supabase.from("designs").delete().eq("id", id);
    void load();
  };

  const toggle = async (r: DesignRow) => {
    await supabase.from("designs").update({ active: !r.active }).eq("id", r.id);

    void load();
  };

  const uploadFrame = async (f: File | undefined) => {
    if (!f) return;

    const path = `frames/${Date.now()}-${f.name.replace(/[^\w.-]/g, "_")}`;

    const up = await supabase.storage
      .from("assets")
      .upload(path, f, { contentType: f.type });

    if (up.error) {
      setMsg(up.error.message);
      return;
    }

    const url = supabase.storage.from("assets").getPublicUrl(path)
      .data.publicUrl;

    await navigator.clipboard?.writeText(url).catch(() => {});

    setMsg(`Marco subido. Pega esta URL en "frameUrl" (ya se copió): ${url}`);
  };

  return (
    <div className="stack" style={{ maxWidth: "none" }}>
      <h2>DISEÑOS</h2>

      <div className="row" style={{ justifyContent: "flex-start" }}>
        <button className="btn small" onClick={newDesign}>
          + NUEVO
        </button>

        <button className="btn small ghost" onClick={seed}>
          CARGAR DISEÑOS BASE
        </button>

        <label className="btn small ghost" style={{ cursor: "pointer" }}>
          SUBIR MARCO PNG
          <input
            type="file"
            accept="image/png"
            hidden
            onChange={(e) => uploadFrame(e.target.files?.[0])}
          />
        </label>
      </div>

      {msg && <p style={{ fontSize: 18, wordBreak: "break-all" }}>{msg}</p>}

      {editing ? (
        <>
          <p style={{ fontSize: 18 }}>
            Campos: id, name, category (1-4), width/height (600×1800 para tira
            2×6 in), slots [x,y,w,h], background (
            {"{type: color|pattern|image, value}"}), backgroundEditable
            (true/false), frameUrl (opcional).
          </p>

          <textarea value={json} onChange={(e) => setJson(e.target.value)} />

          <div className="row" style={{ justifyContent: "flex-start" }}>
            <button className="btn small" onClick={save}>
              GUARDAR
            </button>

            <button
              className="btn small ghost"
              onClick={() => setEditing(null)}
            >
              CANCELAR
            </button>
          </div>
        </>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Fotos</th>
              <th>Activo</th>
              <th />
            </tr>
          </thead>

          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  {r.data.name} <small>({r.id})</small>
                </td>
                <td>{r.data.category}</td>
                <td>{r.active ? "Sí" : "No"}</td>
                <td className="row" style={{ justifyContent: "flex-start" }}>
                  <button
                    className="btn small ghost"
                    onClick={() => {
                      setEditing(r.id);
                      setJson(JSON.stringify(r.data, null, 2));
                    }}
                  >
                    EDITAR
                  </button>

                  <button className="btn small ghost" onClick={() => toggle(r)}>
                    {r.active ? "OCULTAR" : "MOSTRAR"}
                  </button>

                  <button
                    className="btn small ghost"
                    onClick={() => remove(r.id)}
                  >
                    ELIMINAR
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!rows.length && !editing && (
        <p style={{ fontSize: 18 }}>
          La base está vacía: la app usa los diseños de src/config/layouts.ts.
          Pulsa &quot;Cargar diseños base&quot; para editarlos aquí.
        </p>
      )}
    </div>
  );
}

/* ---------- CATEGORÍAS DE STICKERS ---------- */

interface StickerCategory {
  id: string;
  label: string;
  sort_order: number;
}

export function StickerCategoriesTab({
  categories,
  refresh,
}: {
  categories: StickerCategory[];
  refresh: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [busy, setBusy] = useState(false);

  const create = async () => {
    const label = name.trim();

    if (!label) {
      alert("Escribe el nombre de la categoría.");
      return;
    }

    const id = label
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    if (!id) {
      alert("Ese nombre no genera un identificador válido.");
      return;
    }

    if (categories.some((c) => c.id === id)) {
      alert("Ya existe una categoría con ese nombre.");
      return;
    }

    setBusy(true);

    const nextOrder = Math.max(0, ...categories.map((c) => c.sort_order)) + 1;

    const { error } = await supabase
      .from("sticker_categories")
      .insert({ id, label, sort_order: nextOrder });

    setBusy(false);

    if (error) {
      alert(error.message);
      return;
    }

    setName("");
    await refresh();
  };

  const rename = async (id: string) => {
    const label = editingName.trim();

    if (!label) {
      alert("El nombre no puede estar vacío.");
      return;
    }

    setBusy(true);

    const { error } = await supabase
      .from("sticker_categories")
      .update({ label })
      .eq("id", id);

    setBusy(false);

    if (error) {
      alert(error.message);
      return;
    }

    setEditingId(null);
    setEditingName("");
    await refresh();
  };

  const remove = async (category: StickerCategory) => {
    const { count, error: countError } = await supabase
      .from("stickers")
      .select("id", { count: "exact", head: true })
      .eq("category", category.id);

    if (countError) {
      alert(countError.message);
      return;
    }

    if ((count ?? 0) > 0) {
      alert(
        `No puedes eliminar "${category.label}" porque tiene ${count} sticker(s). Muévelos o elimínalos primero.`,
      );
      return;
    }

    if (!confirm(`¿Eliminar la categoría "${category.label}"?`)) {
      return;
    }

    setBusy(true);

    const { error } = await supabase
      .from("sticker_categories")
      .delete()
      .eq("id", category.id);

    setBusy(false);

    if (error) {
      alert(error.message);
      return;
    }

    await refresh();
  };

  return (
    <div className="stack" style={{ maxWidth: "none" }}>
      <h2>CATEGORÍAS DE STICKERS</h2>

      <div className="row" style={{ justifyContent: "flex-start" }}>
        <input
          className="input"
          placeholder="Nombre de la categoría"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <button
          className="btn small"
          disabled={busy}
          onClick={() => void create()}
        >
          + CREAR
        </button>
      </div>

      <div className="stack">
        {categories.map((category) => (
          <div
            key={category.id}
            className="row"
            style={{ justifyContent: "space-between" }}
          >
            {editingId === category.id ? (
              <>
                <input
                  className="input"
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                />

                <button
                  className="btn small"
                  disabled={busy}
                  onClick={() => void rename(category.id)}
                >
                  GUARDAR
                </button>

                <button
                  className="btn small ghost"
                  onClick={() => setEditingId(null)}
                >
                  CANCELAR
                </button>
              </>
            ) : (
              <>
                <span>{category.label}</span>

                <div className="row">
                  <button
                    className="btn small ghost"
                    onClick={() => {
                      setEditingId(category.id);
                      setEditingName(category.label);
                    }}
                  >
                    EDITAR
                  </button>

                  <button
                    className="btn small ghost"
                    disabled={busy}
                    onClick={() => void remove(category)}
                  >
                    ELIMINAR
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- STICKERS / FONDOS ---------- */

interface AssetRow {
  id: string;
  url: string;
  path: string;
  category?: string;
  name?: string;
}

export function AssetsTab({
  table,
  cats,
}: {
  table: "stickers" | "backgrounds";
  cats?: StickerCategory[];
}) {
  const [rows, setRows] = useState<AssetRow[]>([]);
  const [cat, setCat] = useState(cats?.[0]?.id ?? "");

  const selectedCat = cats?.some((c) => c.id === cat)
    ? cat
    : (cats?.[0]?.id ?? "");

  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await supabase
      .from(table)
      .select("*")
      .order("created_at", { ascending: false });

    setRows((r.data ?? []) as AssetRow[]);
  }, [table]);

  useEffect(() => {
    let active = true;

    supabase
      .from(table)
      .select("*")
      .order("created_at", { ascending: false })
      .then((r) => {
        if (active) {
          setRows((r.data ?? []) as AssetRow[]);
        }
      });

    return () => {
      active = false;
    };
  }, [table]);

  const upload = async (files: FileList | null) => {
    if (!files) return;

    setBusy(true);

    for (const f of Array.from(files)) {
      const path = `${table}/${crypto.randomUUID()}-${f.name.replace(/[^\w.-]/g, "_")}`;

      const up = await supabase.storage
        .from("assets")
        .upload(path, f, { contentType: f.type });

      if (up.error) {
        alert(up.error.message);
        continue;
      }

      const url = supabase.storage.from("assets").getPublicUrl(path)
        .data.publicUrl;

      const { error } = await supabase
        .from(table)
        .insert(
          table === "stickers"
            ? { category: selectedCat, url, path }
            : { name: f.name, url, path },
        );

      if (error) {
        alert(error.message);
        await supabase.storage.from("assets").remove([path]);
      }
    }

    setBusy(false);
    void load();
  };

  const remove = async (r: AssetRow) => {
    await supabase.storage.from("assets").remove([r.path]);
    await supabase.from(table).delete().eq("id", r.id);
    void load();
  };

  return (
    <div className="stack" style={{ maxWidth: "none" }}>
      <h2>{table === "stickers" ? "STICKERS" : "FONDOS"}</h2>

      <div className="row" style={{ justifyContent: "flex-start" }}>
        {cats && (
          <select
            className="input"
            style={{ width: 240 }}
            value={selectedCat}
            onChange={(e) => setCat(e.target.value)}
          >
            {cats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        )}

        <label className="btn small" style={{ cursor: "pointer" }}>
          {busy ? "SUBIENDO…" : "+ SUBIR PNG/JPG"}

          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            hidden
            disabled={busy}
            onChange={(e) => upload(e.target.files)}
          />
        </label>
      </div>

      <div className="grid">
        {rows.map((r) => (
          <div className="asset" key={r.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={r.url} alt="" />

            <span>{r.category ?? r.name}</span>

            <button className="btn small ghost" onClick={() => remove(r)}>
              ELIMINAR
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- COLORES DE LA INTERFAZ ---------- */

export function ThemeTab() {
  const [bg, setBg] = useState("#000000");
  const [fg, setFg] = useState("#FFFFFF");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    supabase
      .from("settings")
      .select("value")
      .eq("key", "theme")
      .maybeSingle()
      .then(({ data }) => {
        const v = data?.value as { bg?: string; fg?: string } | undefined;

        if (v?.bg) setBg(v.bg);
        if (v?.fg) setFg(v.fg);
      });
  }, []);

  const save = async () => {
    const { error } = await supabase
      .from("settings")
      .upsert({ key: "theme", value: { bg, fg } });

    applyTheme({ bg, fg });
    setMsg(error ? error.message : "Guardado.");
  };

  return (
    <div className="stack">
      <h2>COLORES DE LA INTERFAZ</h2>

      <label>
        Fondo{" "}
        <input
          type="color"
          value={bg}
          onChange={(e) => setBg(e.target.value)}
        />
      </label>

      <label>
        Texto y botones{" "}
        <input
          type="color"
          value={fg}
          onChange={(e) => setFg(e.target.value)}
        />
      </label>

      <div className="row" style={{ justifyContent: "flex-start" }}>
        <button className="btn small" onClick={save}>
          GUARDAR
        </button>

        <button
          className="btn small ghost"
          onClick={() => {
            setBg("#000000");
            setFg("#FFFFFF");
          }}
        >
          RESTABLECER NEGRO/BLANCO
        </button>
      </div>

      {msg && <p>{msg}</p>}
    </div>
  );
}
