// Retour arrière : remet chaque document sauvegardé dans son état d'origine.
// Ne supprime JAMAIS les documents créés depuis la sauvegarde (ex. nouvelle commande) : il les signale.
//   Simulation : node --env-file=.env scripts/db/restore.mjs --dossier=<sauvegarde> --base=yodi
//   Réel       : ajouter --confirmer=yodi
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { EJSON, openDatabase, option } from "./connect.mjs";

const folder = option("dossier");
const target = option("base");
if (!folder || !target) throw new Error("Indique --dossier=<sauvegarde> et --base=<nom>");
const write = option("confirmer") === target;
const manifest = JSON.parse(await readFile(path.join(folder, "manifest.json"), "utf8"));

// Tout vérifier AVANT d'écrire quoi que ce soit.
const collections = [];
for (const [name, expected] of Object.entries(manifest.collections)) {
  const content = await readFile(path.join(folder, `${name}.json`), "utf8");
  if (createHash("sha256").update(content).digest("hex") !== expected.sha256) throw new Error(`Sauvegarde abîmée : ${name}`);
  collections.push({ name, ...EJSON.parse(content, { relaxed: false }) });
}

const { client, db } = await openDatabase(target);
try {
  console.log(write ? `RESTAURATION dans « ${target} »` : `SIMULATION sur « ${target} » (aucune écriture)`);
  for (const { name, documents, indexes } of collections) {
    const collection = db.collection(name);
    const saved = new Map(documents.map(document => [EJSON.stringify(document._id), EJSON.stringify(document, { relaxed: false })]));
    let same = 0, extra = 0;
    for await (const current of collection.find()) {
      const before = saved.get(EJSON.stringify(current._id));
      if (before === undefined) extra++;
      else if (before === EJSON.stringify(current, { relaxed: false })) same++;
    }
    console.log(`  ${name} : ${documents.length - same} à remettre, ${same} identique(s), ${extra} plus récent(s) conservé(s)`);
    if (!write) continue;
    if (documents.length) await collection.bulkWrite(documents.map(document => ({
      replaceOne: { filter: { _id: document._id }, replacement: document, upsert: true },
    })));
    for (const { v: _version, ns: _namespace, key, ...options } of indexes) if (options.name !== "_id_") await collection.createIndex(key, options);
  }
} finally { await client.close(); }
