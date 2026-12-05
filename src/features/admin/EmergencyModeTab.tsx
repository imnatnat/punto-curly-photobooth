"use client";

import { useCallback, useEffect, useState } from "react";

export function EmergencyModeTab({ accessToken }: { accessToken: string }) {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/emergency-mode", {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "No pudimos consultar la configuración");
      }

      setEnabled(data.enabled === true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Error de conexión");
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    let active = true;

    const initialLoad = async () => {
      try {
        const response = await fetch("/api/admin/emergency-mode", {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.error ?? "No pudimos consultar la configuración",
          );
        }

        if (active) {
          setEnabled(data.enabled === true);
          setMessage("");
        }
      } catch (error) {
        if (active) {
          setMessage(
            error instanceof Error ? error.message : "Error de conexión",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void initialLoad();

    return () => {
      active = false;
    };
  }, [accessToken]);

  const toggle = async () => {
    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/admin/emergency-mode", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ enabled: !enabled }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "No pudimos actualizar el modo");
      }

      setEnabled(data.enabled === true);
      setMessage(
        data.enabled
          ? "Acceso de emergencia activado."
          : "Acceso de emergencia desactivado.",
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Error de conexión");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="stack" style={{ maxWidth: 650 }}>
      <h2>ACCESO DE EMERGENCIA</h2>

      <p>
        Permite que los invitados inicien una sesión sin escanear su boleto. Las
        sesiones creadas de esta manera no consumen boletos.
      </p>

      {loading ? (
        <p>Consultando configuración…</p>
      ) : (
        <>
          <div
            className="stack"
            style={{
              border: "1px solid currentColor",
              borderRadius: 12,
              padding: 20,
            }}
          >
            <h3>Estado: {enabled ? "ACTIVADO" : "DESACTIVADO"}</h3>

            <p>
              {enabled
                ? "Los invitados pueden comenzar sin escanear un boleto."
                : "Los invitados deben escanear un boleto válido."}
            </p>

            <button
              className="btn"
              disabled={saving}
              onClick={() => void toggle()}
            >
              {saving
                ? "GUARDANDO…"
                : enabled
                  ? "DESACTIVAR ACCESO DE EMERGENCIA"
                  : "ACTIVAR ACCESO DE EMERGENCIA"}
            </button>
          </div>

          <button
            className="btn ghost small"
            disabled={saving}
            onClick={() => void load()}
          >
            ACTUALIZAR ESTADO
          </button>
        </>
      )}

      {message && <p role="status">{message}</p>}
    </div>
  );
}
