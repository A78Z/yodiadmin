import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

// Une connexion lancée au chargement du fichier, sans « await », peut expirer pendant que Vercel
// met le serveur en pause : l'erreur n'est attrapée par personne et le serveur s'arrête.
test("chaque route se connecte pendant la demande, en attendant le résultat", () => {
  const files = ["app", "lib"].flatMap(root => readdirSync(root, { recursive: true }).map(file => `${root}/${file}`)).filter(file => /\.tsx?$/.test(file));
  assert.ok(files.length > 50);
  const faulty = files.filter(file => /^(await )?connectDB\(\)|^\s+connectDB\(\)/m.test(readFileSync(file, "utf8")));
  assert.deepEqual(faulty, []);
});
