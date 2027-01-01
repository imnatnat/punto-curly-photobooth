"use client";

import { useCallback, useEffect, useState } from "react";

interface Photo {
  id: string;
  designId: string | null;
  createdAt: string;
  isTest: boolean;
  isEmergency: boolean;
  url: string;
}

export default function PhotosTab({ accessToken }: { accessToken: string }) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/photos", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "No se pudieron cargar las fotos.");
      }

      setPhotos(data.photos ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error al cargar las fotografías.",
      );
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    void loadPhotos();
  }, [loadPhotos]);

  return (
    <div className="stack" style={{ maxWidth: "none" }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div className="stack">
          <h2>FOTOS GUARDADAS</h2>
          <p style={{ fontSize: 18 }}>
            {photos.length} fotografías disponibles · Retención de 7 días
          </p>
        </div>

        <button
          className="btn small"
          onClick={() => void loadPhotos()}
          disabled={loading}
        >
          {loading ? "CARGANDO..." : "ACTUALIZAR"}
        </button>
      </div>

      {error && <p style={{ color: "#ff7777", fontSize: 20 }}>{error}</p>}

      {loading && <p>Cargando fotografías...</p>}

      {!loading && !error && photos.length === 0 && (
        <p>No hay fotografías guardadas en los últimos 7 días.</p>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
          gap: 18,
          width: "100%",
        }}
      >
        {photos.map((photo) => (
          <div
            key={photo.id}
            style={{
              border: "1px solid #777",
              padding: 10,
              display: "flex",
              flexDirection: "column",
              gap: 10,
              minWidth: 0,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.url}
              alt="Fotografía de Punto Curly"
              style={{
                width: "100%",
                height: 250,
                objectFit: "contain",
                background: "#181818",
              }}
            />

            <p style={{ fontSize: 15 }}>
              {new Date(photo.createdAt).toLocaleString("es-MX")}
            </p>

            <p style={{ fontSize: 15 }}>
              Diseño: {photo.designId ?? "Sin diseño"}
            </p>

            <p style={{ fontSize: 14 }}>
              {photo.isTest
                ? "PRUEBA"
                : photo.isEmergency
                  ? "EMERGENCIA"
                  : "SESIÓN REAL"}
            </p>

            <a
              className="btn small"
              href={photo.url}
              download={`punto-curly-${photo.id}.png`}
              target="_blank"
              rel="noreferrer"
            >
              DESCARGAR
            </a>
          </div>
        ))}
      </div>

      <p style={{ fontSize: 15, opacity: 0.7 }}>
        Las fotografías se eliminan automáticamente al cumplir 7 días.
      </p>
    </div>
  );
}
