"use client";

import { useState } from "react";
import { Leaf } from "lucide-react";

// Balise <img> simple : la photo est déjà réduite par notre route, et elle demande d'être connecté.
export function ProductPhoto({ src, alt = "" }: { src: string | null | undefined; alt?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) return <span className="photo photo-vide" aria-hidden="true"><Leaf /></span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="photo" src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(src)} />;
}
