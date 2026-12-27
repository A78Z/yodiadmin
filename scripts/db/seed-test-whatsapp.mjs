// Ajoute des commandes WhatsApp FICTIVES et un compte administrateur de test. Refuse toute base réelle.
// Remet à neuf ses propres exemples (identifiants d3300000-…) ; ne touche à aucun autre document.
//   node --env-file=<.env de la base> --env-file=.env.test.local scripts/db/seed-test-whatsapp.mjs
import bcrypt from "bcrypt";
import { openDatabase, option } from "./connect.mjs";

const name = option("base") ?? "yodi_test";
if (!name.endsWith("_test")) throw new Error("Refusé : le nom de la base doit finir par _test");
const { TEST_ADMIN_EMAIL: email, TEST_ADMIN_PASSWORD: password } = process.env;
if (!email?.endsWith(".test") || !password) throw new Error("TEST_ADMIN_EMAIL (en .test) et TEST_ADMIN_PASSWORD sont requis");

const HOUR = 3_600_000;
const samples = [
  ["whatsapp_a_confirmer", "+221770000011", "Médina, rue 22 (fictif)", "Sénégal", "Awa Démo", "Appeler après 17 h", null, 1, [["Huile Barbe", 2], ["Savon Doux", 1]]],
  ["whatsapp_a_confirmer", "+18195550112", "120 rue Principale, Gatineau (fictif)", "Canada", "", "", null, 5, [["Baume Capillaire", 1]]],
  ["whatsapp_a_confirmer", "+221770000013", "Parcelles Assainies U15 (fictif)", "Sénégal", "Stock Insuffisant Démo", "", 1500, 9, [["Huile Locks", 50]]],
  ["whatsapp_confirmee", "+221770000014", "Mermoz (fictif)", "Sénégal", "Moussa Démo", "", 2000, 28, [["Huile Pousse", 1], ["Tisane du Soir", 3]]],
  ["whatsapp_livree_payee", "+221770000015", "Thiès, quartier Dixième (fictif)", "Sénégal", "Fatou Démo", "", 1500, 52, [["Huile Sèche", 2]]],
  ["whatsapp_annulee", "+221770000016", "Rufisque (fictif)", "Sénégal", "Ibou Démo", "Doublon", null, 80, [["Baume Barbe", 1]]],
];

const { client, db } = await openDatabase(name);
try {
  const products = await db.collection("products").find({ title: /Démo$/ }).toArray();
  for (const [index, [status, phone, address, deliveryCountry, customerName, note, shippingCost, hours, items]] of samples.entries()) {
    const lines = items.map(([label, quantity]) => {
      const product = products.find(({ title }) => title === `${label} Démo`);
      if (!product) throw new Error("Produits « Démo » absents : lance d'abord seed-test.mjs de la boutique");
      const { _id, title, price, discount = 0 } = product;
      const unitPrice = price - (price * discount) / 100;
      return { productId: String(_id), title, quantity, price, discount, unitPrice, lineTotal: unitPrice * quantity };
    });
    const createdAt = new Date(Date.now() - hours * HOUR);
    await db.collection("whatsapp_requests").replaceOne(
      { _id: `d3300000-0000-4000-8000-${String(index + 1).padStart(12, "0")}` },
      { status, currency: "XOF", phone, address, deliveryCountry, customerName, note, products: lines, productsTotal: lines.reduce((sum, line) => sum + line.lineTotal, 0), shippingCost, createdAt, updatedAt: createdAt },
      { upsert: true });
  }
  const hash = await bcrypt.hash(password, 10);
  for (const [address, firstname] of [[email, "Admin"], [`client-${email}`, "Client"]]) {
    await db.collection("users").updateOne({ email: address }, { $setOnInsert: { firstname, lastname: "Démo", email: address, phone: "+221770000000", address: "Fictif", city: "Dakar", password: hash, createdAt: new Date(), updatedAt: new Date() } }, { upsert: true });
  }
  console.log(`${name} : ${samples.length} commandes fictives prêtes, comptes de test prêts`);
} finally { await client.close(); }
