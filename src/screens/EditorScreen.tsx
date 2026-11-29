"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Stage,
  Layer,
  Rect,
  Group,
  Image as KImage,
  Text as KText,
  Transformer,
} from "react-konva";
import type Konva from "konva";
import type {
  Design,
  Item,
  Background,
  Snapshot,
  PhotoAdjustment,
} from "@/types";
import {
  COLORS,
  TEXT_COLORS,
  FONTS,
  PATTERN_IDS,
  GLYPHS,
} from "@/config/layouts";
import { FILTERS } from "@/features/editor/filters";
import { makePattern } from "@/features/editor/patterns";
import {
  renderPhotoSource,
  loadImage,
  makeSpiral,
  normalizePng,
} from "@/features/editor/render";
import { useImg } from "@/features/editor/useImg";
import { useAssets, useStickerCategories } from "@/features/stickers/useAssets";

let counter = 0;
const nextId = () => `it${++counter}`;

type Tab = "ajustes" | "filtros" | "stickers" | "texto";

function isDark(bg: Background): boolean {
  if (bg.type === "pattern") return bg.value.endsWith("dark");

  if (bg.type === "color") {
    const h = bg.value.replace("#", "");
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);

    return r * 0.299 + g * 0.587 + b * 0.114 < 140;
  }

  return true;
}

interface NodeProps {
  item: Item;
  onSelect: () => void;
  onCommit: (p: Partial<Item>) => void;
}

function StickerImage({ item, onSelect, onCommit }: NodeProps) {
  const img = useImg(item.src);

  if (!img) return null;

  return (
    <KImage
      id={item.id}
      image={img}
      width={img.width}
      height={img.height}
      x={item.x}
      y={item.y}
      rotation={item.rotation}
      scaleX={item.scaleX}
      scaleY={item.scaleY}
      draggable
      onClick={onSelect}
      onTap={onSelect}
      onDragStart={onSelect}
      onDragEnd={(e) => onCommit({ x: e.target.x(), y: e.target.y() })}
      onTransformEnd={(e) => {
        const n = e.target;

        onCommit({
          x: n.x(),
          y: n.y(),
          rotation: n.rotation(),
          scaleX: n.scaleX(),
          scaleY: n.scaleY(),
        });
      }}
    />
  );
}

function TextNode({ item, onSelect, onCommit }: NodeProps) {
  return (
    <KText
      id={item.id}
      text={item.text}
      fontFamily={item.fontFamily}
      fontSize={item.fontSize}
      fill={item.fill}
      x={item.x}
      y={item.y}
      rotation={item.rotation}
      scaleX={item.scaleX}
      scaleY={item.scaleY}
      draggable
      onClick={onSelect}
      onTap={onSelect}
      onDragStart={onSelect}
      onDragEnd={(e) => onCommit({ x: e.target.x(), y: e.target.y() })}
      onTransformEnd={(e) => {
        const n = e.target;

        onCommit({
          x: n.x(),
          y: n.y(),
          rotation: n.rotation(),
          scaleX: n.scaleX(),
          scaleY: n.scaleY(),
        });
      }}
    />
  );
}

export default function EditorScreen({
  design,
  photos,
  timeExpired,
  onDone,
}: {
  design: Design;
  photos: string[];
  timeExpired: boolean;
  onDone: (png: string) => void;
}) {
  const { stickers } = useAssets();
  const { categories } = useStickerCategories();

  const [items, setItems] = useState<Item[]>([]);
  const [background, setBackground] = useState<Background>(design.background);
  const [filterId, setFilterId] = useState("original");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(
    null,
  );
  const [tab, setTab] = useState<Tab>("stickers");
  const [stickerCat, setStickerCat] = useState("");

  const [canvases, setCanvases] = useState<HTMLCanvasElement[]>([]);
  const [photoAdjustments, setPhotoAdjustments] = useState<PhotoAdjustment[]>(
    () => photos.map(() => ({ x: 0, y: 0, zoom: 1 })),
  );

  const [fontsReady, setFontsReady] = useState(false);
  const [scale, setScale] = useState(0.4);
  const [spirals, setSpirals] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);

  const history = useRef<Snapshot[]>([]);
  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const autoFinishStarted = useRef(false);

  const selected = items.find((i) => i.id === selectedId) ?? null;
  const isColor = background.type === "color";

  const patternImg =
    background.type === "pattern" ? makePattern(background.value) : null;

  const bgImg = useImg(background.type === "image" ? background.value : null);
  const frameImg = useImg(design.frameUrl);

  const contrast = isDark(background) ? "#FFFFFF" : "#000000";

  useEffect(() => {
    if (categories.length === 0) return;

    if (!categories.some((c) => c.id === stickerCat)) {
      setStickerCat(categories[0].id);
    }
  }, [categories, stickerCat]);

  const snap = () => {
    history.current.push({
      items,
      background,
      filterId,
      photoAdjustments,
    });

    if (history.current.length > 50) {
      history.current.shift();
    }
  };

  const undo = () => {
    const s = history.current.pop();

    if (!s) return;

    setItems(s.items);
    setBackground(s.background);
    setFilterId(s.filterId);
    setPhotoAdjustments(s.photoAdjustments ?? []);
    setSelectedId(null);
    setSelectedPhotoIndex(null);
  };

  const patchItem = (id: string, p: Partial<Item>, record = true) => {
    if (record) snap();

    setItems((cur) => cur.map((i) => (i.id === id ? { ...i, ...p } : i)));
  };

  const updatePhoto = (index: number, changes: Partial<PhotoAdjustment>) => {
    setPhotoAdjustments((current) =>
      current.map((photo, i) =>
        i === index ? { ...photo, ...changes } : photo,
      ),
    );
  };

  const changePhotoZoom = (index: number, zoom: number) => {
    const slot = design.slots[index];
    const canvas = canvases[index];

    if (!slot || !canvas) return;

    const adjustment = photoAdjustments[index] ?? {
      x: 0,
      y: 0,
      zoom: 1,
    };

    const nextZoom = Math.max(1, Math.min(3, zoom));
    const photoScale =
      Math.max(slot.w / canvas.width, slot.h / canvas.height) * nextZoom;

    const baseX = (slot.w - canvas.width * photoScale) / 2;
    const baseY = (slot.h - canvas.height * photoScale) / 2;

    const minX = slot.w - canvas.width * photoScale;
    const minY = slot.h - canvas.height * photoScale;

    const x = Math.min(0, Math.max(minX, baseX + adjustment.x));
    const y = Math.min(0, Math.max(minY, baseY + adjustment.y));

    updatePhoto(index, {
      zoom: nextZoom,
      x: x - baseX,
      y: y - baseY,
    });
  };

  const removeSelected = () => {
    if (!selectedId) return;

    snap();

    setItems((cur) => cur.filter((i) => i.id !== selectedId));
    setSelectedId(null);
  };

  // Fuentes
  useEffect(() => {
    Promise.all(FONTS.map((f) => document.fonts.load(`60px "${f}"`)))
      .then(() => setFontsReady(true))
      .catch(() => setFontsReady(true));
  }, []);

  // Espirales
  useEffect(() => {
    Promise.all([makeSpiral([0, 0, 0]), makeSpiral([255, 255, 255])])
      .then(setSpirals)
      .catch(() => {});
  }, []);

  // Escala del lienzo
  useEffect(() => {
    const f = () => {
      setScale(
        Math.min(
          (window.innerHeight - 180) / design.height,
          (window.innerWidth * 0.5) / design.width,
        ),
      );
    };

    f();

    window.addEventListener("resize", f);

    return () => window.removeEventListener("resize", f);
  }, [design]);

  // Cargar fotografías con sus filtros
  useEffect(() => {
    let ok = true;

    Promise.all(
      design.slots.map((slot, i) =>
        photos[i]
          ? renderPhotoSource(photos[i], slot, filterId)
          : Promise.resolve(document.createElement("canvas")),
      ),
    ).then((c) => {
      if (ok) setCanvases(c);
    });

    return () => {
      ok = false;
    };
  }, [design, photos, filterId]);

  // Reiniciar ajustes cuando cambian las fotografías o el diseño
  useEffect(() => {
    setPhotoAdjustments(photos.map(() => ({ x: 0, y: 0, zoom: 1 })));
    setSelectedPhotoIndex(null);
  }, [design, photos]);

  // Transformer
  useEffect(() => {
    const tr = trRef.current;
    const st = stageRef.current;

    if (!tr || !st) return;

    const updateTransformer = () => {
      const node = selectedId ? st.findOne("#" + selectedId) : null;

      tr.nodes(node ? [node] : []);
      tr.getLayer()?.batchDraw();
    };

    updateTransformer();

    const frame = requestAnimationFrame(updateTransformer);

    return () => cancelAnimationFrame(frame);
  }, [selectedId, items]);

  const center = {
    x: design.width / 2 - 80,
    y: design.height / 2 - 80,
  };

  const addGlyph = (text: string) => {
    snap();

    const long = text.length > 2;

    const it: Item = {
      id: nextId(),
      kind: "glyph",
      text,
      x: long ? 60 : center.x,
      y: center.y,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      fontSize: long ? 70 : 130,
      fontFamily: long ? "Bebas Neue" : "Arial",
      fill: contrast,
    };

    setItems((c) => [...c, it]);
    setSelectedId(it.id);
    setSelectedPhotoIndex(null);
  };

  const addImage = async (src: string) => {
    const img = await loadImage(src);
    const s = 220 / Math.max(img.width, img.height);

    snap();

    const it: Item = {
      id: nextId(),
      kind: "image",
      src,
      x: center.x,
      y: center.y,
      rotation: 0,
      scaleX: s,
      scaleY: s,
    };

    setItems((c) => [...c, it]);
    setSelectedId(it.id);
    setSelectedPhotoIndex(null);
  };

  const addText = () => {
    snap();

    const it: Item = {
      id: nextId(),
      kind: "text",
      text: "Tu texto",
      x: 80,
      y: design.height / 2,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      fontFamily: FONTS[0],
      fontSize: 100,
      fill: contrast,
    };

    setItems((c) => [...c, it]);
    setSelectedId(it.id);
    setSelectedPhotoIndex(null);
    setTab("texto");
  };

  const setBg = (b: Background) => {
    snap();
    setBackground(b);
  };

  const setFilter = (id: string) => {
    snap();
    setFilterId(id);
  };

  const deselect = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (e.target === e.target.getStage() || e.target.hasName("bg")) {
      setSelectedId(null);
      setSelectedPhotoIndex(null);
    }
  };

  const selectPhoto = (index: number) => {
    setSelectedId(null);
    setSelectedPhotoIndex(index);
  };

  const finish = useCallback(async () => {
    if (exporting) return;

    setExporting(true);
    setSelectedId(null);
    setSelectedPhotoIndex(null);

    trRef.current?.nodes([]);
    trRef.current?.getLayer()?.draw();

    const stage = stageRef.current;

    if (!stage) {
      setExporting(false);
      return;
    }

    const raw = stage.toDataURL({
      pixelRatio: 1 / scale,
      mimeType: "image/png",
    });

    const png = await normalizePng(raw, design.width, design.height);

    onDone(png);
  }, [exporting, scale, onDone, design.width, design.height]);

  useEffect(() => {
    if (!timeExpired || exporting || autoFinishStarted.current) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      if (autoFinishStarted.current) return;

      autoFinishStarted.current = true;
      void finish();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [timeExpired, exporting, finish]);

  const colorRow =
    selected && selected.kind !== "image" ? (
      <div className="chips">
        {TEXT_COLORS.map((c) => (
          <button
            key={c}
            className={`swatch ${selected.fill === c ? "active" : ""}`}
            style={{ background: c }}
            onClick={() => patchItem(selected.id, { fill: c })}
            aria-label={`Color ${c}`}
          />
        ))}
      </div>
    ) : null;

  const stickerImgs = stickers.filter((s) => s.category === stickerCat);

  return (
    <div className="editor">
      <div className="canvas-wrap">
        <div className="strip-preview">
          <Stage
            ref={stageRef}
            key={String(fontsReady)}
            width={design.width * scale}
            height={design.height * scale}
            scaleX={scale}
            scaleY={scale}
            onMouseDown={deselect}
            onTouchStart={deselect}
          >
            <Layer>
              <Rect
                name="bg"
                x={0}
                y={0}
                width={design.width}
                height={design.height}
                fill={isColor ? background.value : undefined}
                fillPatternImage={
                  (patternImg ?? undefined) as unknown as
                    | HTMLImageElement
                    | undefined
                }
                fillPriority={isColor ? "color" : "pattern"}
              />

              {bgImg && (
                <KImage
                  name="bg"
                  image={bgImg}
                  width={design.width}
                  height={design.height}
                />
              )}

              {/* Fotografías ajustables */}
              {canvases.map((c, i) => {
                const slot = design.slots[i];

                if (!slot || !c.width || !c.height) return null;

                const adjustment = photoAdjustments[i] ?? {
                  x: 0,
                  y: 0,
                  zoom: 1,
                };

                const photoScale =
                  Math.max(slot.w / c.width, slot.h / c.height) *
                  adjustment.zoom;

                const baseX = (slot.w - c.width * photoScale) / 2;
                const baseY = (slot.h - c.height * photoScale) / 2;

                return (
                  <Group
                    key={i}
                    x={slot.x}
                    y={slot.y}
                    clipX={0}
                    clipY={0}
                    clipWidth={slot.w}
                    clipHeight={slot.h}
                  >
                    <KImage
                      image={c}
                      x={baseX + adjustment.x}
                      y={baseY + adjustment.y}
                      width={c.width}
                      height={c.height}
                      scaleX={photoScale}
                      scaleY={photoScale}
                      draggable
                      onClick={() => selectPhoto(i)}
                      onTap={() => selectPhoto(i)}
                      onDragStart={() => {
                        snap();
                        selectPhoto(i);
                      }}
                      onDragEnd={(e) => {
                        const minX = slot.w - c.width * photoScale;
                        const minY = slot.h - c.height * photoScale;

                        const x = Math.min(0, Math.max(minX, e.target.x()));
                        const y = Math.min(0, Math.max(minY, e.target.y()));

                        e.target.position({ x, y });

                        updatePhoto(i, {
                          x: x - baseX,
                          y: y - baseY,
                        });
                      }}
                    />
                  </Group>
                );
              })}

              {frameImg && (
                <KImage
                  image={frameImg}
                  width={design.width}
                  height={design.height}
                  listening={false}
                />
              )}

              {!frameImg && (
                <KText
                  text="PUNTO CURLY"
                  fontFamily="Bebas Neue"
                  fontSize={90}
                  fill={contrast}
                  x={0}
                  width={design.width}
                  align="center"
                  y={design.height - 170}
                  listening={false}
                />
              )}

              {items.map((it) =>
                it.kind === "image" ? (
                  <StickerImage
                    key={it.id}
                    item={it}
                    onSelect={() => {
                      setSelectedId(it.id);
                      setSelectedPhotoIndex(null);
                    }}
                    onCommit={(p) => patchItem(it.id, p)}
                  />
                ) : (
                  <TextNode
                    key={it.id}
                    item={it}
                    onSelect={() => {
                      setSelectedId(it.id);
                      setSelectedPhotoIndex(null);
                    }}
                    onCommit={(p) => patchItem(it.id, p)}
                  />
                ),
              )}

              <Transformer
                ref={trRef}
                rotateEnabled
                keepRatio
                enabledAnchors={[
                  "top-left",
                  "top-right",
                  "bottom-left",
                  "bottom-right",
                ]}
                anchorSize={26}
                borderStrokeWidth={3}
                rotateAnchorOffset={40}
              />
            </Layer>
          </Stage>
        </div>
      </div>

      <div className="panel">
        <div className="chips">
          {(["ajustes", "filtros", "stickers", "texto"] as Tab[]).map((t) => (
            <button
              key={t}
              className={`btn small tab ${tab === t ? "active" : ""}`}
              onClick={() => setTab(t)}
            >
              {t.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="panel-body">
          {tab === "ajustes" && (
            <>
              <section className="photo-adjust-controls">
                <label>AJUSTAR FOTOGRAFÍAS</label>

                <div className="chips">
                  {photos.map((_, i) => (
                    <button
                      key={i}
                      className={`chip ${
                        selectedPhotoIndex === i ? "active" : ""
                      }`}
                      onClick={() => selectPhoto(i)}
                    >
                      FOTO {i + 1}
                    </button>
                  ))}
                </div>

                {selectedPhotoIndex !== null && (
                  <>
                    <label>
                      ZOOM:{" "}
                      {(
                        photoAdjustments[selectedPhotoIndex]?.zoom ?? 1
                      ).toFixed(2)}
                      x
                    </label>

                    <div className="photo-zoom-row">
                      <button
                        className="btn ghost small"
                        onClick={() => {
                          const current =
                            photoAdjustments[selectedPhotoIndex]?.zoom ?? 1;

                          snap();
                          changePhotoZoom(selectedPhotoIndex, current - 0.1);
                        }}
                      >
                        −
                      </button>

                      <input
                        type="range"
                        min="1"
                        max="3"
                        step="0.05"
                        value={photoAdjustments[selectedPhotoIndex]?.zoom ?? 1}
                        onPointerDown={snap}
                        onChange={(e) =>
                          changePhotoZoom(
                            selectedPhotoIndex,
                            Number(e.target.value),
                          )
                        }
                      />

                      <button
                        className="btn ghost small"
                        onClick={() => {
                          const current =
                            photoAdjustments[selectedPhotoIndex]?.zoom ?? 1;

                          snap();
                          changePhotoZoom(selectedPhotoIndex, current + 0.1);
                        }}
                      >
                        +
                      </button>
                    </div>

                    <button
                      className="btn ghost small"
                      onClick={() => {
                        snap();
                        updatePhoto(selectedPhotoIndex, {
                          x: 0,
                          y: 0,
                          zoom: 1,
                        });
                      }}
                    >
                      CENTRAR Y RESTABLECER
                    </button>

                    <p>
                      ARRASTRA LA FOTO DIRECTAMENTE EN LA TIRA PARA AJUSTAR SU
                      POSICIÓN.
                    </p>
                  </>
                )}
              </section>

              <section>
                <label>COLOR DEL FONDO</label>

                <div className="chips">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      className={`swatch ${
                        background.type === "color" && background.value === c
                          ? "active"
                          : ""
                      }`}
                      style={{ background: c }}
                      onClick={() => setBg({ type: "color", value: c })}
                      aria-label={`Fondo ${c}`}
                    />
                  ))}
                </div>
              </section>

              <section>
                <label>PATRONES</label>

                <div className="chips">
                  {PATTERN_IDS.map((p) => (
                    <button
                      key={p}
                      className={`chip ${
                        background.type === "pattern" && background.value === p
                          ? "active"
                          : ""
                      }`}
                      onClick={() => setBg({ type: "pattern", value: p })}
                    >
                      {p.replaceAll("-", " ").toUpperCase()}
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}

          {tab === "filtros" && (
            <div className="chips">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  className={`chip ${filterId === f.id ? "active" : ""}`}
                  onClick={() => setFilter(f.id)}
                >
                  {f.name}
                </button>
              ))}
            </div>
          )}

          {tab === "stickers" && (
            <>
              <div className="chips">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    className={`chip ${stickerCat === c.id ? "active" : ""}`}
                    onClick={() => setStickerCat(c.id)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="chips">
                {(GLYPHS[stickerCat] ?? []).map((g) => (
                  <button
                    key={g}
                    className="chip glyph"
                    style={
                      g.length > 2
                        ? {
                            fontFamily: "Bebas Neue",
                            fontSize: 24,
                          }
                        : undefined
                    }
                    onClick={() => addGlyph(g)}
                  >
                    {g}
                  </button>
                ))}

                {stickerCat === "punto-curly" &&
                  spirals.map((s, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={i}
                      className="thumb"
                      src={s}
                      alt="Espiral"
                      onClick={() => addImage(s)}
                      style={{
                        background: i === 0 ? "#ddd" : "#222",
                      }}
                    />
                  ))}

                {stickerImgs.map((s) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={s.id}
                    className="thumb"
                    src={s.url}
                    alt=""
                    onClick={() => addImage(s.url)}
                  />
                ))}
              </div>

              {colorRow}
            </>
          )}

          {tab === "texto" && (
            <>
              <button className="btn" onClick={addText}>
                + AGREGAR TEXTO
              </button>

              {selected && selected.kind === "text" && (
                <>
                  <input
                    className="input"
                    placeholder="PRESIONA AQUÍ PARA ESCRIBIR"
                    value={selected.text ?? ""}
                    onFocus={snap}
                    onChange={(e) =>
                      patchItem(selected.id, { text: e.target.value }, false)
                    }
                  />

                  <div className="chips">
                    {FONTS.map((f) => (
                      <button
                        key={f}
                        className={`chip ${
                          selected.fontFamily === f ? "active" : ""
                        }`}
                        style={{ fontFamily: f }}
                        onClick={() =>
                          patchItem(selected.id, { fontFamily: f })
                        }
                      >
                        {f.split(" ")[0]}
                      </button>
                    ))}
                  </div>

                  <label>
                    Tamaño
                    <input
                      type="range"
                      min={30}
                      max={250}
                      value={selected.fontSize ?? 100}
                      onPointerDown={snap}
                      onChange={(e) =>
                        patchItem(
                          selected.id,
                          { fontSize: Number(e.target.value) },
                          false,
                        )
                      }
                    />
                  </label>

                  {colorRow}
                </>
              )}

              {!selected || selected.kind !== "text" ? (
                <p>Agrega un texto o toca uno para editarlo.</p>
              ) : null}
            </>
          )}
        </div>

        <div className="row">
          <button className="btn ghost small" onClick={undo}>
            ↶ DESHACER
          </button>

          <button
            className="btn ghost small"
            disabled={!selected}
            onClick={removeSelected}
          >
            ELIMINAR
          </button>

          <button className="btn" disabled={exporting} onClick={finish}>
            {exporting ? "CREANDO…" : "LISTO →"}
          </button>
        </div>
      </div>
    </div>
  );
}
