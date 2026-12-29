// Le texte cherché n'est jamais une expression : « .* » cherche un point suivi d'une étoile.
export const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
