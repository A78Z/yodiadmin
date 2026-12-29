// « 0 commande », « 1 commande », « 2 commandes » : en français, le pluriel commence à deux.
export function plural(count: number, singular: string, many = `${singular}s`): string {
  return `${new Intl.NumberFormat("fr-FR").format(count)} ${count >= 2 ? many : singular}`;
}

export function age(from: string | Date, now = new Date()): string {
  const minutes = Math.max(0, Math.floor((now.getTime() - new Date(from).getTime()) / 60_000));
  if (minutes < 1) return "à l’instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  return days < 60 ? `il y a ${plural(days, "jour")}` : `il y a ${Math.floor(days / 30)} mois`;
}
