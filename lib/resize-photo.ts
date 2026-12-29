// Une photo de téléphone pèse 3 à 12 Mo : trop pour un envoi (limite de 4,5 Mo) et pour la boutique.
// On la réduit dans le navigateur, avant l'envoi.
const MAX_SIDE = 1600;

export async function resizePhoto(file: File): Promise<string> {
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch { throw new Error("Cette photo ne peut pas être lue. Choisissez une image JPG, PNG ou WebP."); }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Cette photo ne peut pas être préparée sur cet appareil.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const webp = canvas.toDataURL("image/webp", 0.85);
  if (webp.startsWith("data:image/webp")) return webp;
  // Safari ne sait pas écrire de WebP : JPEG, avec un fond blanc sous les parties transparentes.
  context.globalCompositeOperation = "destination-over";
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}
