/** Date en français, avec « 1er » : le navigateur écrit « 1 août ». */
export const frenchDate = (value: string | Date, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) =>
  new Date(value).toLocaleString("fr-FR", options).replace(/\b1 (?=\p{L})/u, "1er ");
