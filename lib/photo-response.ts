import sharp from "sharp";
import { json } from "@/lib/admin-guard";
import { decodePhoto } from "@/lib/product-image";

// Photo enregistrée dans la base, réduite pour l'écran : environ 60 Ko au lieu de 1 Mo.
export async function photoResponse(stored: unknown): Promise<Response> {
  const photo = decodePhoto(stored);
  if (!photo) return json({ error: "Photo introuvable" }, 404);
  const bytes = await sharp(photo.bytes).rotate().resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "image/webp", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=31536000, immutable" } });
}
