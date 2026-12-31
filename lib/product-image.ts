// Les photos sont enregistrées dans la base, en texte (500 Ko à 1 Mo chacune).
// Les listes ne les transportent donc jamais : elles donnent une adresse, et le navigateur
// charge chaque photo réduite, une seule fois, quand elle apparaît à l'écran.
export const STORE_URL = "https://yodikstore.com";

// Expression MongoDB : photo en base → notre route ; chemin de la boutique → adresse complète ; sinon inchangée.
const imageAddress = (field: string, route: unknown[]) => {
  const url = { $cond: [{ $eq: [{ $type: field }, "string"] }, field, ""] };
  return {
    $switch: {
      branches: [
        { case: { $regexMatch: { input: url, regex: "^data:" } }, then: { $concat: route } },
        { case: { $regexMatch: { input: url, regex: "^/" } }, then: { $concat: [STORE_URL, url] } },
        { case: { $eq: [url, ""] }, then: null },
      ],
      default: url,
    },
  };
};

export const PRODUCT_IMAGE = imageAddress("$imageUrl", ["/api/products/", { $toString: "$_id" }, "/image?v=", { $toString: { $toLong: { $ifNull: ["$updatedAt", new Date(0)] } } }]);

// Lignes d'une ancienne commande : elle a gardé sa propre copie de la photo, désignée par le rang de la ligne.
const lines = { $ifNull: ["$products", []] };
export const ORDER_PRODUCTS = {
  $map: {
    input: { $range: [0, { $size: lines }] },
    as: "rank",
    in: {
      $let: {
        vars: { line: { $arrayElemAt: [lines, "$$rank"] } },
        in: { $mergeObjects: ["$$line", { imageUrl: imageAddress("$$line.imageUrl", ["/api/orders/", { $toString: "$_id" }, "/image?ligne=", { $toString: "$$rank" }]) }] },
      },
    },
  },
};

// Types sûrs uniquement : un SVG peut contenir du code.
export function decodePhoto(value: unknown): { type: string; bytes: Buffer } | null {
  const match = typeof value === "string" ? /^data:(image\/(?:jpeg|jpg|png|webp|gif|avif));base64,/.exec(value) : null;
  return match ? { type: match[1], bytes: Buffer.from((value as string).slice(match[0].length), "base64") } : null;
}
