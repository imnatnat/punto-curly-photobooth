"use client";

import { useState } from "react";

interface GeneratedQR {
  ticketNumber: number;
  qrDataUrl: string;
}

interface GenerateResponse {
  ok: boolean;
  batchId: string;
  total: number;
  generated: GeneratedQR[];
  skipped: number;
  unavailable: number;
  failures: number;
  error?: string;
}

export function TicketsTab({ accessToken }: { accessToken: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [qrItems, setQrItems] = useState<GeneratedQR[]>([]);
  const [batchId, setBatchId] = useState("");

  const generate = async () => {
    if (busy) return;

    const confirmed = confirm(
      "Se generarán los QR de los 115 boletos. Si ya existe un lote, se recuperarán los mismos códigos. ¿Continuar?",
    );

    if (!confirmed) return;

    setBusy(true);
    setMessage("");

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
        throw new Error(data.error || "No se pudieron recuperar los QR.");
      }

      if (!data.generated || data.generated.length !== 115) {
        throw new Error("La respuesta no contiene los 115 códigos QR.");
      }

      setQrItems(data.generated);
      setBatchId(data.batchId);
      setMessage(
        "Los 115 QR están listos. Puedes descargar la hoja de control interno.",
      );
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
    if (qrItems.length !== 115 || !batchId) return;

    const images = qrItems
      .map(
        (item) => `
          <article class="ticket">
            <img src="${item.qrDataUrl}" alt="QR del boleto ${item.ticketNumber}">
            <strong>Boleto ${item.ticketNumber}</strong>
          </article>
        `,
      )
      .join("");

    const html = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Control interno de QR</title>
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
            color: #08646a;
          }

          h1 {
            font-size: 16px;
            text-align: center;
            margin: 0 0 5mm;
          }

          .warning {
            text-align: center;
            font-size: 10px;
            margin-bottom: 7mm;
          }

          .sheet {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 6mm 4mm;
          }

          .ticket {
            border: 1px solid #08646a;
            padding: 3mm;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 2mm;
            break-inside: avoid;
            page-break-inside: avoid;
          }

          .ticket img {
            width: 32mm;
            height: 32mm;
            object-fit: contain;
          }

          .ticket strong {
            font-size: 10px;
          }

          .batch {
            margin-top: 8mm;
            font-size: 8px;
            text-align: center;
            overflow-wrap: anywhere;
          }

          @media screen {
            body {
              padding: 15mm;
              background: #eee;
            }

            .sheet {
              background: white;
            }
          }
        </style>
      </head>
      <body>
        <h1>CONTROL INTERNO — CÓDIGOS QR</h1>
        <p class="warning">
          NO ENTREGAR ESTA HOJA A LOS INVITADOS.
          Los números son referencias administrativas.
        </p>
        <main class="sheet">${images}</main>
        <p class="batch">Lote: ${batchId}</p>
      </body>
      </html>
    `;

    const blob = new Blob([html], {
      type: "text/html;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "control-interno-qr-boletos.html";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="stack" style={{ maxWidth: "none" }}>
      <h2>BOLETOS Y CÓDIGOS QR</h2>

      <p>
        Genera los códigos de los 115 boletos. Los tokens se guardan como hashes
        para validación y como copias cifradas para poder recuperar los QR si se
        pierde la respuesta del servidor.
      </p>

      <button className="btn" disabled={busy} onClick={() => void generate()}>
        {busy ? "GENERANDO O RECUPERANDO…" : "GENERAR / RECUPERAR QR"}
      </button>

      {message && <p>{message}</p>}

      {qrItems.length > 0 && (
        <div className="stack">
          <h3>RESULTADO</h3>
          <p>Total de boletos: {qrItems.length}</p>
          <p>Lote: {batchId}</p>
          <p>
            Descarga y conserva esta hoja. Incluye el número de cada boleto para
            control administrativo; no debe entregarse a los invitados.
          </p>

          <button className="btn" onClick={downloadSheet}>
            DESCARGAR CONTROL INTERNO DE QR
          </button>
        </div>
      )}
    </div>
  );
}
