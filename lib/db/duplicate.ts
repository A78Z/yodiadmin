// 11000 : MongoDB refuse un doublon sur un champ unique (ici, la référence du produit).
export const isDuplicate = (error: unknown): boolean => (error as { code?: number } | null)?.code === 11000;
export const DUPLICATE_SKU = "Cette référence est déjà utilisée par un autre produit.";
