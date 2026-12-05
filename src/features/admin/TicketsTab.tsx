"use client";

import { useState } from "react";

interface GeneratedQR {
  ticketNumber: number;
  qrDataUrl: string;
}

interface GenerateResponse {
  ok: boolean;
  total: number;
  generated: GeneratedQR[];
  skipped: number;
  unavailable: number;
  error?: string;
}

export function TicketsTab({ accessToken }: { accessToken: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [qrItems, setQrItems] = useState<GeneratedQR[]>([]);
  const [stats, setStats] = useState<{
    total: number;
    generated: number;
    skipped: number;
    unavailable: number;
  } | null>(null);

  const generate = async () => {
    if (busy) return;

    const confirmed = confirm(
      "Se generarán QR únicamente para los boletos disponibles que todavía no tengan token. Esta operación no se puede deshacer. ¿Continuar?",
    );

    if (!confirmed) return;

    setBusy(true);
    setMessage("");
    setQrItems([]);
    setStats(null);

    try {
      const response = await fetch("/api/admin/tickets/generate", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      });

      const data = (await response.json()) as GenerateResponse;

      if (!response.ok) {
        throw new Error(data.error || "No se pudieron generar los QR.");
      }

      setQrItems(data.generated ?? []);

      setStats({
        total: data.total,
        generated: data.generated?.length ?? 0,
        skipped: data.skipped,
        unavailable: data.unavailable,
      });

      if (data.generated?.length) {
        setMessage("Los nuevos QR se generaron correctamente.");
      } else {
        setMessage(
          "No se generaron QR nuevos. Los boletos disponibles ya tienen token o no hay boletos pendientes.",
        );
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Ocurrió un error al generar los QR.",
      );
    } finally {
      setBusy(false);
    }
  };

  const downloadSheet = () => {
    if (!qrItems.length) return;

    const images = qrItems
      .map(
        (item) => `
          <div class="qr">
            <img src="${item.qrDataUrl}" alt="Código QR">
          </div>
        `,
      )
      .join("");

    const html = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>QR de boletos</title>
        <style>
          @page {
            size: letter portrait;
            margin: 10mm;
          }

          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            font-family: Arial, sans-serif;
          }

          .sheet {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 7mm;
            justify-items: center;
          }

          .qr {
            width: 38mm;
            height: 38mm;
            display: flex;
            align-items: center;
            justify-content: center;
            break-inside: avoid;
            page-break-inside: avoid;
          }

          .qr img {
            width: 34mm;
            height: 34mm;
            object-fit: contain;
          }

          @media screen {
            body {
              padding: 15mm;
              background: #eee;
            }

            .sheet {
              background: white;
              padding: 10mm;
            }
          }
        </style>
      </head>
      <body>
        <main class="sheet">
          ${images}
        </main>
      </body>
      </html>
    `;

    const blob = new Blob([html], {
      type: "text/html;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "boletos-qr.html";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="stack" style={{ maxWidth: "none" }}>
      <h2>BOLETOS Y CÓDIGOS QR</h2>

      <p>
        Genera los códigos QR de los boletos que todavía no tengan un token. Los
        tokens se guardan como hashes y no pueden recuperarse después.
      </p>

      <button className="btn" disabled={busy} onClick={() => void generate()}>
        {busy ? "GENERANDO QR…" : "GENERAR QR PENDIENTES"}
      </button>

      {message && <p>{message}</p>}

      {stats && (
        <div className="stack">
          <h3>RESULTADO</h3>
          <p>Total de boletos: {stats.total}</p>
          <p>QR nuevos generados: {stats.generated}</p>
          <p>Boletos omitidos porque ya tenían token: {stats.skipped}</p>
          <p>Boletos no disponibles: {stats.unavailable}</p>
        </div>
      )}

      {qrItems.length > 0 && (
        <div className="stack">
          <p>
            Ya puedes descargar la hoja imprimible. Contiene únicamente los
            códigos QR, sin números de boleto ni tokens escritos.
          </p>

          <button className="btn" onClick={downloadSheet}>
            DESCARGAR HOJA DE QR
          </button>
        </div>
      )}
    </div>
  );
}
