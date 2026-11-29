import { Suspense } from "react";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const UUID = /^[0-9a-f-]{36}$/i;

export default function DownloadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="dl">
          <h1>PUNTO CURLY PHOTOBOOTH</h1>
          <p>Preparando tu descarga...</p>
        </main>
      }
    >
      <DownloadContent params={params} />
    </Suspense>
  );
}

async function DownloadContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let url: string | null = null;

  if (UUID.test(id)) {
    const { data } = await supabaseAdmin
      .from("sessions")
      .select("file_path,expires_at,deleted_at")
      .eq("id", id)
      .maybeSingle();

    if (data && !data.deleted_at && new Date(data.expires_at) > new Date()) {
      const s = await supabaseAdmin.storage
        .from("strips")
        .createSignedUrl(data.file_path, 3600, {
          download: "punto-curly-photobooth.png",
        });

      url = s.data?.signedUrl ?? null;
    }
  }

  return (
    <main className="dl">
      <h1>PUNTO CURLY PHOTOBOOTH</h1>

      {url ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="Tu photostrip" />

          <a className="btn" href={url} download="punto-curly-photobooth.png">
            DESCARGAR PNG
          </a>

          <p>Este enlace estará disponible por 24 horas.</p>
        </>
      ) : (
        <p>
          Este enlace ya venció o no existe. Las fotos se eliminan después de 24
          horas.
        </p>
      )}
    </main>
  );
}
