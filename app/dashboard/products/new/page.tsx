"use client";

import { useRouter } from "next/navigation";
import { ProductForm } from "@/components/product-form";

export default function NewProductPage() {
  const router = useRouter();
  const back = () => router.push("/dashboard/products");
  return <><div className="page-tete"><h1>Ajouter un produit</h1><p>Il sera visible dans la boutique dès l’enregistrement.</p></div><div className="carte"><ProductForm onDone={back} onCancel={back} /></div></>;
}
