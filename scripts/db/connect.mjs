// Connexion commune aux scripts de sauvegarde, restauration et données de test.
// L'adresse de la base vient de MONGO_URI_IBYTRADE_GOAPI (jamais écrite ici).
// Usage : node --env-file=/chemin/vers/.env scripts/db/<script>.mjs
import mongoose from "mongoose";

export const { EJSON } = mongoose.mongo.BSON;

export async function openDatabase(dbName) {
  const uri = process.env.MONGO_URI_IBYTRADE_GOAPI;
  if (!uri) throw new Error("MONGO_URI_IBYTRADE_GOAPI est absent : lance le script avec --env-file=/chemin/vers/.env");
  const client = new mongoose.mongo.MongoClient(uri, { serverSelectionTimeoutMS: 15000 });
  await client.connect();
  return { client, db: client.db(dbName) };
}

export function option(name) {
  return process.argv.find(argument => argument.startsWith(`--${name}=`))?.slice(name.length + 3);
}
