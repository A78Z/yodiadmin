"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { Camera, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { categories } from "@/lib/data";
import { discountedPrice, formatMoney } from "@/lib/money";
import { api, messageOf, notify } from "@/lib/notify";
import { resizePhoto } from "@/lib/resize-photo";

export type Product = {
  _id: string; title: string; price: number; discount?: number; stock?: number; category: string; subCategory?: string;
  imageUrl: string | null; brand?: string; sku?: string; etiquette?: string; description?: string; usage?: string; benefits?: string[];
};
const TEXTS = ["title", "category", "subCategory", "brand", "sku", "etiquette", "description", "usage"] as const;
const NUMBERS = ["price", "discount", "stock"] as const;
type Field = (typeof TEXTS)[number] | (typeof NUMBERS)[number];

// Le même formulaire sert à ajouter et à modifier : une seule logique à maintenir.
export function ProductForm({ product, onDone, onCancel }: { product?: Product; onDone: () => void; onCancel: () => void }) {
  const [form, setForm] = useState(() => Object.fromEntries([...TEXTS, ...NUMBERS].map(key => [key, String(product?.[key] ?? "")])) as Record<Field, string>);
  const [benefits, setBenefits] = useState(() => (product?.benefits ?? []).map((value, id) => ({ id: String(id), value })));
  const [photo, setPhoto] = useState<string | null>(null); // nouvelle photo seulement
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const field = (key: Field) => ({
    id: `produit-${key}`, value: form[key],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm(current => ({ ...current, [key]: event.target.value })),
  });
  const subcategories = categories.find(({ slug }) => slug === form.category)?.subcategories ?? [];
  const shown = photo ?? product?.imageUrl;
  const price = Number(form.price);
  const discount = Number(form.discount);

  const choosePhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // permet de rechoisir le même fichier
    if (!file) return;
    setError("");
    try { setPhoto(await resizePhoto(file)); } catch (error) { setError(messageOf(error)); }
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!shown) { setError("Ajoutez une photo du produit."); return; }
    setBusy(true);
    setError("");
    const body = {
      ...Object.fromEntries(TEXTS.map(key => [key, form[key]])),
      price, discount, stock: Number(form.stock),
      benefits: benefits.map(({ value }) => value),
      // Photo inchangée : on ne l'envoie pas, la base garde l'originale.
      ...(photo && { imageUrl: photo }),
    };
    try {
      await api(product ? `/api/products/${product._id}` : "/api/products", { method: product ? "PUT" : "POST", body });
      notify.ok(product ? "Produit enregistré" : "Produit ajouté");
      onDone();
    } catch (error) { setError(messageOf(error)); setBusy(false); }
  };

  return (
    <form onSubmit={save} className="formulaire produit-formulaire">
      <label className="photo-choix">
        {shown
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={shown} alt="Photo du produit" />
          : <span className="photo-invite"><Camera aria-hidden="true" />Ajouter une photo</span>}
        {shown && <span className="photo-changer"><Camera aria-hidden="true" />Changer la photo</span>}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={choosePhoto} />
      </label>

      <div className="champs">
        <div className="champ champ-plein"><label htmlFor="produit-title">Nom du produit</label><Input {...field("title")} required maxLength={200} autoComplete="off" /></div>
        <div className="champ"><label htmlFor="produit-price">Prix en FCFA</label><Input {...field("price")} type="number" inputMode="numeric" min={0} step="any" required /></div>
        <div className="champ">
          <label htmlFor="produit-discount">Remise en %</label><Input {...field("discount")} type="number" inputMode="numeric" min={0} max={100} step="any" placeholder="0" />
          {price > 0 && discount > 0 && discount <= 100 && <p className="petit">Vendu {formatMoney(discountedPrice(price, discount))}</p>}
        </div>
        <div className="champ"><label htmlFor="produit-stock">Quantité en stock</label><Input {...field("stock")} type="number" inputMode="numeric" min={0} step={1} required /></div>
        <div className="champ">
          <label htmlFor="produit-category">Catégorie</label>
          <select {...field("category")} required onChange={event => setForm(current => ({ ...current, category: event.target.value, subCategory: "" }))}>
            <option value="">Choisir</option>
            {/* Une catégorie absente de la liste est gardée telle quelle. */}
            {form.category && !categories.some(({ slug }) => slug === form.category) && <option value={form.category}>{form.category}</option>}
            {categories.map(({ slug, title }) => <option key={slug} value={slug}>{title}</option>)}
          </select>
        </div>

        <details className="details champ-plein" open={product ? true : undefined}>
          <summary>Description et détails</summary>
          <div className="champs">
            {(subcategories.length > 0 || form.subCategory) && (
              <div className="champ champ-plein">
                <label htmlFor="produit-subCategory">Sous-catégorie</label>
                <select {...field("subCategory")}>
                  <option value="">Aucune</option>
                  {form.subCategory && !subcategories.some(({ slug }) => slug === form.subCategory) && <option value={form.subCategory}>{form.subCategory}</option>}
                  {subcategories.map(({ slug, title }) => <option key={slug} value={slug}>{title}</option>)}
                </select>
              </div>
            )}
            <div className="champ champ-plein"><label htmlFor="produit-description">Description</label><Textarea {...field("description")} rows={5} /></div>
            <div className="champ champ-plein"><label htmlFor="produit-usage">Mode d’emploi</label><Textarea {...field("usage")} rows={4} /></div>
            <fieldset className="champ champ-plein avantages">
              <legend>Avantages</legend>
              {benefits.map(({ id, value }, index) => (
                <div key={id}>
                  <Input value={value} aria-label={`Avantage ${index + 1}`} onChange={event => setBenefits(current => current.map(item => item.id === id ? { ...item, value: event.target.value } : item))} />
                  <Button type="button" variant="ghost" size="icon" aria-label={`Retirer l’avantage ${index + 1}`} onClick={() => setBenefits(current => current.filter(item => item.id !== id))}><X /></Button>
                </div>
              ))}
              <Button type="button" variant="outline" onClick={() => setBenefits(current => [...current, { id: crypto.randomUUID(), value: "" }])}><Plus aria-hidden="true" />Ajouter un avantage</Button>
            </fieldset>
            <div className="champ"><label htmlFor="produit-brand">Marque</label><Input {...field("brand")} /></div>
            <div className="champ"><label htmlFor="produit-etiquette">Étiquette</label><Input {...field("etiquette")} placeholder="Nouveau, naturel…" /></div>
            <div className="champ"><label htmlFor="produit-sku">Référence (SKU)</label><Input {...field("sku")} autoComplete="off" /></div>
          </div>
        </details>
      </div>

      <div className="barre-actions">
        {error && <p role="alert" className="erreur">{error}</p>}
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>Annuler</Button>
        <Button type="submit" disabled={busy}>{busy ? "Enregistrement…" : product ? "Enregistrer" : "Ajouter le produit"}</Button>
      </div>
    </form>
  );
}
