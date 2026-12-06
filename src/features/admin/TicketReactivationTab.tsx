"use client";

import { useCallback, useState } from "react";
import TicketScanner from "@/features/tickets/TicketScanner";

interface ScanResult {
  ok: boolean;
  message: string;
  ticketNumber: number | null;
  status: string | null;
}

export function TicketReactivationTab({
  accessToken,
}: {
  accessToken: string;
}) {
  const [scanning, setScanning] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState("");

  const scanTicket = useCallback(
    async (token: string) => {
      if (processing) return;

      setProcessing(true);
      setScanning(false);
      setResult(null);
      setError("");

      try {
        const response = await fetch("/api/admin/tickets/reactivate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ token }),
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.ok) {
          setError(
            data.error || data.message || "No se pudo procesar el boleto.",
          );
          return;
        }

        setResult({
          ok: true,
          message: data.message,
          ticketNumber: data.ticketNumber,
          status: data.status,
        });
      } catch {
        setError("Error de conexión. Revisa el Wi-Fi e inténtalo de nuevo.");
      } finally {
        setProcessing(false);
      }
    },
    [accessToken, processing],
  );

  const startScanning = () => {
    setResult(null);
    setError("");
    setScanning(true);
  };

  return (
    <div className="stack" style={{ maxWidth: 650 }}>
      <h2>REACTIVAR BOLETOS</h2>

      <p>
        Escanea el QR original de un boleto utilizado para volver a habilitarlo.
        El mismo código podrá utilizarse nuevamente en el photobooth.
      </p>

      <div
        className="stack"
        style={{
          padding: 18,
          border: "1px solid #ddd",
          borderRadius: 12,
        }}
      >
        {!scanning && !processing && !result && !error && (
          <>
            <h3>LISTO PARA ESCANEAR</h3>
            <p>Presiona el botón para activar la cámara.</p>
            <button className="btn" onClick={startScanning}>
              ACTIVAR ESCÁNER
            </button>
          </>
        )}

        {scanning && (
          <TicketScanner
            onScan={scanTicket}
            onCancel={() => setScanning(false)}
          />
        )}

        {processing && (
          <div className="stack">
            <h3>VERIFICANDO BOLETO…</h3>
            <p>Estamos consultando su estado.</p>
          </div>
        )}

        {result && (
          <div className="stack">
            <h3>BOLETO {result.ticketNumber}</h3>
            <p>{result.message}</p>
            <p>
              Estado actual: <strong>{result.status?.toUpperCase()}</strong>
            </p>
            <button className="btn" onClick={startScanning}>
              ESCANEAR OTRO
            </button>
          </div>
        )}

        {error && (
          <div className="stack">
            <h3>NO SE PUDO REACTIVAR</h3>
            <p role="alert">{error}</p>
            <button className="btn" onClick={startScanning}>
              INTENTAR CON OTRO BOLETO
            </button>
          </div>
        )}
      </div>

      <p style={{ fontSize: 13 }}>
        Solo se pueden reactivar boletos con estado UTILIZADO. Los boletos
        disponibles o reservados no serán modificados.
      </p>
    </div>
  );
}
