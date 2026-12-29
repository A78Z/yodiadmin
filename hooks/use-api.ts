import { useCallback, useEffect, useRef, useState } from "react";
import { api, messageOf } from "@/lib/notify";

// Charge une adresse et la recharge quand elle change. Les anciennes données restent affichées
// pendant le rechargement (`loading`), pour que l'écran ne clignote pas.
export function useApi<T>(url: string) {
  const [state, setState] = useState<{ data: T | null; error: string; loading: boolean }>({ data: null, error: "", loading: true });

  // Une action peut se terminer après un changement de filtre : on recharge l'adresse affichée,
  // et seule la réponse à la demande la plus récente est gardée.
  const current = useRef(url);
  const latest = useRef(0);

  const load = useCallback(async (signal?: AbortSignal) => {
    const request = ++latest.current;
    const stale = () => signal?.aborted || request !== latest.current;
    setState(current => ({ ...current, loading: true }));
    try {
      const data = await api<T>(current.current, { signal });
      if (!stale()) setState({ data, error: "", loading: false });
    } catch (error) {
      if (!stale()) setState(current => ({ ...current, error: messageOf(error), loading: false }));
    }
  }, []);

  // Annule la demande précédente : une réponse lente ne peut pas écraser une recherche plus récente.
  useEffect(() => {
    current.current = url;
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load, url]);

  return { ...state, reload: load as () => Promise<void> };
}
