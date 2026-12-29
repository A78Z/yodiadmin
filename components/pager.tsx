import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Pager({ label, page, totalPages, onChange }: { label: string; page: number; totalPages: number; onChange: (page: number) => void }) {
  return (
    <div className="pages">
      <p>{label}</p>
      {totalPages > 1 && <div>
        <Button variant="outline" size="icon" aria-label="Page précédente" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft /></Button>
        <span>Page {page} sur {totalPages}</span>
        <Button variant="outline" size="icon" aria-label="Page suivante" disabled={page >= totalPages} onClick={() => onChange(page + 1)}><ChevronRight /></Button>
      </div>}
    </div>
  );
}
