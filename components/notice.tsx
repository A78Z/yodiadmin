import { Button } from "@/components/ui/button";

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <div role="alert" className="vide"><p>{message}</p><Button variant="outline" onClick={onRetry}>Réessayer</Button></div>;
}

export function Placeholders({ count, height }: { count: number; height: number }) {
  return <div className="grille" role="status" aria-label="Chargement">{Array.from({ length: count }, (_, index) => <div key={index} className="squelette" style={{ height }} />)}</div>;
}
