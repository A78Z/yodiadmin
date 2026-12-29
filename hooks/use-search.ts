import { useEffect, useState } from "react";

// Attend la fin de la frappe avant d'interroger la base.
export function useSearch(onSettled: () => void): [string, (text: string) => void, string] {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    if (text === search) return;
    const timer = setTimeout(() => { setSearch(text); onSettled(); }, 300);
    return () => clearTimeout(timer);
  });
  return [text, setText, search];
}
