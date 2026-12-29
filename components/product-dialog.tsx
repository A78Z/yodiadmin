"use client";

import { ProductForm, type Product } from "@/components/product-form";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function EditProductDialog({ product, onClose, onSaved }: { product: Product | null; onClose: () => void; onSaved: () => void }) {
  return (
    <Dialog open={product !== null} onOpenChange={open => { if (!open) onClose(); }}>
      {/* Un appui à côté de la fenêtre ne doit pas faire perdre la saisie. */}
      <DialogContent className="fenetre-produit" aria-describedby={undefined} onInteractOutside={event => event.preventDefault()}>
        <DialogHeader><DialogTitle>Modifier le produit</DialogTitle></DialogHeader>
        {product && <ProductForm product={product} onCancel={onClose} onDone={() => { onClose(); onSaved(); }} />}
      </DialogContent>
    </Dialog>
  );
}
