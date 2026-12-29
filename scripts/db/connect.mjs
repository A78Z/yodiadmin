// Connexion commune aux scripts de sauvegarde, restauration et données de test.
// L'adresse de la base vient de MONGO_URI_IBYTRADE_GOAPI (jamais écrite ici).
// Usage : node --env-file=/chemin/vers/.env scripts/db/<script>.mjs
import { rootCertificates } from "node:tls";
import mongoose from "mongoose";

export const { EJSON } = mongoose.mongo.BSON;

export async function openDatabase(dbName) {
  const uri = process.env.MONGO_URI_IBYTRADE_GOAPI;
  if (!uri) throw new Error("MONGO_URI_IBYTRADE_GOAPI est absent : lance le script avec --env-file=/chemin/vers/.env");
  // Autorité privée de notre serveur (voir db-tls.ts) ; absente avec MongoDB Atlas.
  const ca = process.env.MONGO_CA_CERT?.replace(/\\n/g, "\n").trim();
  const client = new mongoose.mongo.MongoClient(uri, { serverSelectionTimeoutMS: 15000, ...(ca ? { ca: [...rootCertificates, ca] } : {}) });
  await client.connect();
  return { client, db: client.db(dbName) };
}

export function option(name) {
  return process.argv.find(argument => argument.startsWith(`--${name}=`))?.slice(name.length + 3);
}
