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

  const [additionalQrItems, setAdditionalQrItems] = useState<GeneratedQR[]>([]);
  const [additionalBatchId, setAdditionalBatchId] = useState("");

  const [testQr, setTestQr] = useState("");
  const [testQrBusy, setTestQrBusy] = useState(false);
  const [testQrMessage, setTestQrMessage] = useState("");

  const generateTestQR = async () => {
    if (testQrBusy) return;

    setTestQrBusy(true);
    setTestQrMessage("");

    try {
      const response = await fetch("/api/admin/test-qr", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.qrDataUrl) {
        throw new Error(data.error || "No se pudo generar el QR de prueba.");
      }

      setTestQr(data.qrDataUrl);
      setTestQrMessage("QR permanente de prueba listo.");
    } catch (error) {
      setTestQrMessage(
        error instanceof Error
          ? error.message
          : "Error al generar el QR de prueba.",
      );
    } finally {
      setTestQrBusy(false);
    }
  };

  const generate = async (additional: boolean) => {
    if (busy) return;

    const total = additional ? 25 : 115;
    const range = additional ? "116 al 140" : "1 al 115";

    const confirmed = confirm(
      additional
        ? "Se generarán o recuperarán exclusivamente los QR de los boletos 116 al 140. Los 115 originales no serán modificados. ¿Continuar?"
        : "Se recuperarán los QR de los 115 boletos originales. Si ya existe el lote, se utilizarán los mismos códigos. ¿Continuar?",
    );

    if (!confirmed) return;

    setBusy(true);
    setMessage("");

    try {
      const endpoint = additional
        ? "/api/admin/tickets/generate-additional"
        : "/api/admin/tickets/generate";

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      });

      const data = (await response.json()) as GenerateResponse;

      if (!response.ok) {
        throw new Error(
          data.error || `No se pudieron recuperar los QR ${range}.`,
        );
      }

      if (!data.generated || data.generated.length !== total) {
        throw new Error(
          `La respuesta no contiene los ${total} códigos QR esperados.`,
        );
      }

      if (additional) {
        setAdditionalQrItems(data.generated);
        setAdditionalBatchId(data.batchId);
        setMessage(
          "Los 25 QR adicionales están listos. Los boletos originales permanecen intactos.",
        );
      } else {
        setQrItems(data.generated);
        setBatchId(data.batchId);
        setMessage(
          "Los 115 QR originales están listos y se conservaron sin cambios.",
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

  const downloadSheet = (
    items: GeneratedQR[],
    currentBatchId: string,
    filename: string,
    title: string,
  ) => {
    if (items.length === 0 || !currentBatchId) return;

    const images = items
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
        <title>${title}</title>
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
        <h1>${title}</h1>
        <p class="warning">
          NO ENTREGAR ESTA HOJA A LOS INVITADOS.
          Los números son referencias administrativas.
        </p>
        <main class="sheet">${images}</main>
        <p class="batch">Lote: ${currentBatchId}</p>
      </body>
      </html>
    `;

    const blob = new Blob([html], {
      type: "text/html;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="stack" style={{ maxWidth: "none" }}>
      <h2>BOLETOS Y CÓDIGOS QR</h2>

      <p>
        Administra los códigos QR de los 140 boletos. Los tokens se guardan como
        hashes para validación y como copias cifradas para poder recuperar los
        mismos QR cuando sea necesario.
      </p>

      <hr />

      <div className="stack">
        <h3>QR PERMANENTE DE PRUEBA</h3>

        <p>
          Utiliza este código para probar el photobooth sin reservar ni consumir
          ninguno de los 140 boletos. Cada escaneo inicia una sesión de prueba
          nueva.
        </p>

        <button
          className="btn"
          disabled={testQrBusy}
          onClick={() => void generateTestQR()}
        >
          {testQrBusy ? "GENERANDO..." : "MOSTRAR / RECUPERAR QR DE PRUEBA"}
        </button>

        {testQrMessage && <p>{testQrMessage}</p>}

        {testQr && (
          <div className="stack">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={testQr}
              alt="QR permanente de prueba"
              style={{
                width: 280,
                maxWidth: "100%",
                alignSelf: "center",
                background: "#fff",
                padding: 12,
                borderRadius: 8,
              }}
            />

            <a
              className="btn"
              href={testQr}
              download="photobooth-qr-prueba.png"
              style={{ textAlign: "center" }}
            >
              DESCARGAR QR DE PRUEBA
            </a>

            <p>
              Este QR es reutilizable. No necesitas generar uno nuevo para cada
              prueba.
            </p>
          </div>
        )}
      </div>

      <hr />

      <div className="stack">
        <h3>BOLETOS ORIGINALES — 1 AL 115</h3>

        <p>
          Recupera el lote original. Esta operación no genera nuevos códigos si
          el lote ya existe.
        </p>

        <button
          className="btn"
          disabled={busy}
          onClick={() => void generate(false)}
        >
          {busy ? "PROCESANDO..." : "RECUPERAR QR ORIGINALES (115)"}
        </button>

        {qrItems.length > 0 && (
          <div className="stack">
            <p>Total de boletos: {qrItems.length}</p>
            <p>Lote original: {batchId}</p>

            <button
              className="btn"
              disabled={busy}
              onClick={() =>
                downloadSheet(
                  qrItems,
                  batchId,
                  "control-interno-qr-originales-1-115.html",
                  "CONTROL INTERNO — QR ORIGINALES 1–115",
                )
              }
            >
              DESCARGAR CONTROL INTERNO 1–115
            </button>
          </div>
        )}
      </div>

      <hr />

      <div className="stack">
        <h3>BOLETOS ADICIONALES — 116 AL 140</h3>

        <p>
          Genera o recupera exclusivamente los 25 códigos nuevos. Los QR
          originales no se modifican.
        </p>

        <button
          className="btn"
          disabled={busy}
          onClick={() => void generate(true)}
        >
          {busy ? "PROCESANDO..." : "GENERAR / RECUPERAR 25 QR ADICIONALES"}
        </button>

        {additionalQrItems.length > 0 && (
          <div className="stack">
            <p>Total de boletos adicionales: {additionalQrItems.length}</p>
            <p>Lote adicional: {additionalBatchId}</p>

            <button
              className="btn"
              disabled={busy}
              onClick={() =>
                downloadSheet(
                  additionalQrItems,
                  additionalBatchId,
                  "control-interno-qr-adicionales-116-140.html",
                  "CONTROL INTERNO — QR ADICIONALES 116–140",
                )
              }
            >
              DESCARGAR CONTROL INTERNO 116–140
            </button>
          </div>
        )}
      </div>

      {message && <p>{message}</p>}
    </div>
  );
}
