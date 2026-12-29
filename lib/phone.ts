// Un client = un numéro. « 77 123 45 67 », « +221 77… » et « 00221 77… » doivent donner la même clé.
export function phoneKey(phone: unknown, country = ""): string {
  const digits = String(phone ?? "").replace(/\D/g, "").replace(/^00/, "");
  if (digits.length === 9 && /^[37]/.test(digits)) return `221${digits}`; // numéro sénégalais sans indicatif
  if (digits.length === 10 && /canada|états-unis|etats-unis|usa/i.test(country)) return `1${digits}`;
  return digits;
}

export function formatPhone(key: string): string {
  if (/^221\d{9}$/.test(key)) return `+221 ${key.slice(3, 5)} ${key.slice(5, 8)} ${key.slice(8, 10)} ${key.slice(10)}`;
  if (/^1\d{10}$/.test(key)) return `+1 ${key.slice(1, 4)} ${key.slice(4, 7)} ${key.slice(7)}`;
  if (/^33\d{9}$/.test(key)) return `+33 ${key.slice(2, 3)} ${key.slice(3).replace(/(\d{2})(?=\d)/g, "$1 ")}`;
  return key ? `+${key}` : "Numéro absent";
}

export function chatHref(key: string, name = ""): string | null {
  if (!/^\d{8,15}$/.test(key)) return null;
  return `https://wa.me/${key}?text=${encodeURIComponent(`Bonjour${name ? ` ${name}` : ""}, ici Yodi-K.`)}`;
}
