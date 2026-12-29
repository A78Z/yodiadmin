// Ce que le serveur accepte pour un produit. Tout champ inconnu est ignoré.
export type ProductInput = { set: Record<string, unknown>; unset: Record<string, 1> };
const REQUIRED = ["title", "category"] as const;
const OPTIONAL = ["subCategory", "brand", "sku", "etiquette", "description", "usage"] as const;
const LIMITS: Record<string, [number, number, string]> = {
  price: [0, 10_000_000, "Prix invalide."],
  discount: [0, 100, "La remise doit être comprise entre 0 et 100 %."],
  stock: [0, 1_000_000, "Stock invalide."],
};
// Une demande ne peut pas dépasser 4,5 Mo sur Vercel ; le téléphone réduit la photo avant l'envoi.
// On refuse un texte trop long au lieu de le couper en silence.
const MAX_TEXT = 20_000;
const TOO_LONG = "Un des textes est trop long. Raccourcissez-le.";
const MAX_PHOTO = 4_000_000;

export function productInput(body: unknown, creating: boolean): ProductInput | { error: string } {
  const data = Object(body) as Record<string, unknown>;
  const set: Record<string, unknown> = {};
  const unset: Record<string, 1> = {};
  for (const key of REQUIRED) {
    if (data[key] === undefined && !creating) continue;
    const value = typeof data[key] === "string" ? data[key].trim() : "";
    if (!value) return { error: key === "title" ? "Indiquez le nom du produit." : "Choisissez une catégorie." };
    if (value.length > 200) return { error: TOO_LONG };
    set[key] = value;
  }
  for (const key of OPTIONAL) {
    if (typeof data[key] !== "string") continue;
    const value = data[key].trim();
    // Une référence vide est retirée, pas enregistrée : deux références « vides » se bloqueraient (index unique).
    if (value.length > MAX_TEXT) return { error: TOO_LONG };
    if (value) set[key] = value; else if (!creating) unset[key] = 1;
  }
  for (const [key, [min, max, error]] of Object.entries(LIMITS)) {
    if (data[key] === undefined && (!creating || key === "discount")) continue;
    const value = data[key];
    if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max || (key === "stock" && !Number.isInteger(value))) return { error };
    set[key] = value;
  }
  if (Array.isArray(data.benefits)) {
    const benefits = data.benefits.filter(value => typeof value === "string" && value.trim()).map(value => value.trim());
    if (benefits.length > 50 || benefits.some(value => value.length > 1000)) return { error: TOO_LONG };
    set.benefits = benefits;
  }
  if (data.imageUrl !== undefined || creating) {
    const image = data.imageUrl;
    if (typeof image !== "string" || !image) return { error: "Ajoutez une photo du produit." };
    if (image.length > MAX_PHOTO) return { error: "Cette photo est trop lourde. Choisissez-en une plus petite." };
    // « /api/… » est notre adresse d'affichage : l'enregistrer effacerait la vraie photo.
    if (!/^(data:image\/(jpeg|png|webp|gif|avif);base64,|https:\/\/|\/(?!\/|api\/))/.test(image)) return { error: "Format de photo non accepté." };
    set.imageUrl = image;
  }
  return { set, unset };
}
