import "server-only";
import { one } from "./db";
import { LoyaltyError } from "./loyalty";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX = 3 * 1024 * 1024;

/** Guarda una imagen subida desde un formulario. Devuelve null si no se envió archivo. */
export async function saveUploadedImage(file: FormDataEntryValue | null, actorId: string): Promise<string | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  if (!ALLOWED.includes(file.type)) throw new LoyaltyError("Formato de imagen no permitido (usa JPG, PNG, WEBP o GIF)");
  if (file.size > MAX) throw new LoyaltyError("La imagen supera 3 MB");
  const buf = Buffer.from(await file.arrayBuffer());
  // Verifica la firma real del archivo, no solo el tipo declarado
  const sig = buf.subarray(0, 12).toString("hex");
  const okSig = sig.startsWith("ffd8ff") || sig.startsWith("89504e47") || sig.startsWith("47494638") || (sig.startsWith("52494646") && buf.subarray(8, 12).toString() === "WEBP");
  if (!okSig) throw new LoyaltyError("El archivo no es una imagen válida");
  const r = await one<{ id: string }>("INSERT INTO images (mime, data, created_by) VALUES ($1,$2,$3) RETURNING id", [file.type, buf, actorId]);
  return r!.id;
}
