"use client";

import { useState } from "react";
import Link from "next/link";
import { MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useAdmin } from "@/components/admin-context";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { LoadError, Placeholders } from "@/components/notice";
import { Pager } from "@/components/pager";
import type { Product } from "@/components/product-form";
import { EditProductDialog } from "@/components/product-dialog";
import { ProductPhoto } from "@/components/product-photo";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useApi } from "@/hooks/use-api";
import { useSearch } from "@/hooks/use-search";
import { categories } from "@/lib/data";
import { discountedPrice } from "@/lib/money";
import { api, messageOf, notify } from "@/lib/notify";
import { plural } from "@/lib/plural";


type Result = { products: Product[]; categories: string[]; pagination: { total: number; page: number; totalPages: number } };
const categoryName = (slug: string) => categories.find(category => category.slug === slug)?.title ?? slug;

export default function ProductsPage() {
  const { money } = useAdmin();
  const [category, setCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [text, setText, search] = useSearch(() => setPage(1));
  const [edited, setEdited] = useState<Product | null>(null);
  const [removed, setRemoved] = useState<Product | null>(null);
  const { data, error, loading, reload } = useApi<Result>(`/api/products?${new URLSearchParams({ page: String(page), limit: "24", search, category })}`);

  const remove = async () => {
    try {
      await api(`/api/products/${removed!._id}`, { method: "DELETE" });
      notify.ok("Produit supprimé");
      await reload();
      return true;
    } catch (error) { notify.error(messageOf(error)); return false; }
  };
  return (
    <>
      <div className="page-tete"><h1>Produits</h1><Button asChild size="lg"><Link href="/dashboard/products/new"><Plus aria-hidden="true" />Ajouter un produit</Link></Button></div>
      <div className="filtres">
        <Input type="search" aria-label="Rechercher un produit" placeholder="Nom, marque ou référence" value={text} onChange={event => setText(event.target.value)} />
        <div className="puces" role="group" aria-label="Filtrer par catégorie">
          {["all", ...(data?.categories ?? [])].map(value => <button key={value} type="button" className="puce" aria-pressed={category === value} onClick={() => { setCategory(value); setPage(1); }}>{value === "all" ? "Tous" : categoryName(value)}</button>)}
        </div>
      </div>
      {error && <LoadError message={error} onRetry={reload} />}
      {!data && loading && <Placeholders count={4} height={380} />}
      {data && (data.products.length === 0
        ? <div className="vide" role="status"><p>{search || category !== "all" ? "Aucun produit ne correspond à cette recherche." : "Ajoutez votre premier produit : une photo, un nom et un prix suffisent."}</p></div>
        : (
          <ul className="produits cascade" data-attente={loading || undefined}>
            {data.products.map(product => (
              <li key={product._id} className="carte produit">
                <button type="button" className="produit-photo" onClick={() => setEdited(product)} aria-label={`Modifier ${product.title}`}>
                  <ProductPhoto src={product.imageUrl} />
                  {!!product.discount && <span className="remise">−{product.discount} %</span>}
                </button>
                <div className="produit-texte">
                  <h2>{product.title}</h2>
                  <p className="produit-prix"><strong>{money(discountedPrice(product.price, product.discount))}</strong>{!!product.discount && <s>{money(product.price)}</s>}</p>
                  {typeof product.stock === "number" && <p className="produit-stock" data-vide={product.stock === 0 || undefined}>{product.stock === 0 ? "Stock épuisé" : `${product.stock} en stock`}</p>}
                </div>
                <div className="produit-actions">
                  <Button variant="outline" onClick={() => setEdited(product)}><Pencil aria-hidden="true" />Modifier</Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Autres actions pour ${product.title}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="menu"><DropdownMenuItem variant="destructive" onSelect={() => setRemoved(product)}><Trash2 aria-hidden="true" />Supprimer le produit</DropdownMenuItem></DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </li>
            ))}
          </ul>
        ))}
      {data && data.pagination.total > 0 && <Pager label={plural(data.pagination.total, "produit")} page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} />}
      <EditProductDialog product={edited} onClose={() => setEdited(null)} onSaved={reload} />
      {removed && (
        <ConfirmDialog open title="Supprimer ce produit ?" action="Supprimer définitivement" onConfirm={remove} onClose={() => setRemoved(null)}>
          <p>« {removed.title} » disparaîtra de la boutique et vous ne pourrez pas le récupérer. S’il manque seulement de stock, mettez plutôt sa quantité à 0.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
