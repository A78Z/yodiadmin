import { toast } from "sonner";

export const notify = {
  ok: (message: string) => toast.success(message),
  error: (message: string) => toast.error(message, { duration: 6000 }),
};

// Appel à notre API : renvoie les données, ou une erreur avec un message que l'on peut afficher.
export async function api<T>(url: string, init?: { method?: string; body?: unknown; signal?: AbortSignal }): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: init?.method, signal: init?.signal, cache: "no-store",
      ...(init?.body !== undefined && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(init.body) }),
    });
  } catch (error) {
    if (init?.signal?.aborted) throw error;
    throw new Error("Pas de connexion. Vérifiez votre réseau, puis réessayez.");
  }
  if (response.status === 401) throw new Error("Votre session est terminée. Reconnectez-vous.");
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Une erreur est survenue. Réessayez.");
  return data;
}

export const messageOf = (error: unknown) => error instanceof Error ? error.message : "Une erreur est survenue. Réessayez.";
