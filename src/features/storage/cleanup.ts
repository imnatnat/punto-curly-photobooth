import { supabaseAdmin } from "@/lib/supabaseAdmin";

const PHOTO_RETENTION_DAYS = 7;

export async function cleanupExpired(): Promise<number> {
  const cutoff = new Date(
    Date.now() - PHOTO_RETENTION_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();

  const { data, error } = await supabaseAdmin
    .from("sessions")
    .select("id,file_path")
    .lt("created_at", cutoff)
    .is("deleted_at", null)
    .limit(1000);

  if (error) {
    throw new Error(`No se pudieron consultar las fotos: ${error.message}`);
  }

  if (!data?.length) return 0;

  const paths = data.map((row) => row.file_path);

  const { error: storageError } = await supabaseAdmin.storage
    .from("strips")
    .remove(paths);

  if (storageError) {
    throw new Error(
      `No se pudieron eliminar las fotos: ${storageError.message}`,
    );
  }

  const deletedAt = new Date().toISOString();

  const { error: updateError } = await supabaseAdmin
    .from("sessions")
    .update({ deleted_at: deletedAt })
    .in(
      "id",
      data.map((row) => row.id),
    );

  if (updateError) {
    throw new Error(
      `No se pudieron actualizar las sesiones: ${updateError.message}`,
    );
  }

  return data.length;
}
