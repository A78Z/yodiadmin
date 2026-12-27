// Sauvegarde complète en LECTURE SEULE : aucune écriture dans la base.
//   node --env-file=.env scripts/db/backup.mjs --dossier=/chemin/prive
// Le dossier contient des données personnelles : ne jamais le versionner ni le partager.
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { EJSON, openDatabase, option } from "./connect.mjs";

const root = option("dossier");
if (!root) throw new Error("Indique --dossier=/chemin/prive");
const { client, db } = await openDatabase(option("base"));
try {
  const folder = path.join(root, `${db.databaseName}-${new Date().toISOString().replace(/[:.]/g, "-")}`);
  await mkdir(folder, { recursive: true, mode: 0o700 });
  const manifest = { base: db.databaseName, date: new Date().toISOString(), collections: {} };
  for (const { name, type } of await db.listCollections().toArray()) {
    if (type === "view" || name.startsWith("system.")) continue;
    const documents = await db.collection(name).find().toArray();
    const indexes = await db.collection(name).indexes();
    // EJSON strict : conserve les types exacts (ObjectId, dates, nombres).
    const content = EJSON.stringify({ documents, indexes }, { relaxed: false });
    await writeFile(path.join(folder, `${name}.json`), content, { mode: 0o600 });
    manifest.collections[name] = { documents: documents.length, sha256: createHash("sha256").update(content).digest("hex") };
  }
  await writeFile(path.join(folder, "manifest.json"), JSON.stringify(manifest, null, 2), { mode: 0o600 });
  console.log(`Sauvegarde de « ${db.databaseName} » : ${folder}`);
  for (const [name, { documents }] of Object.entries(manifest.collections)) console.log(`  ${name} : ${documents}`);
} finally { await client.close(); }
