import mongoose from "mongoose";
import { databaseName } from "./db-name";
import { databaseTls } from "./db-tls";

const globalWithMongoose = global as typeof global & {
  mongoose: {
    conn: typeof mongoose | null;
    promise: Promise<typeof mongoose> | null;
  };
};

let cached = globalWithMongoose.mongoose;

if (!cached) {
  cached = globalWithMongoose.mongoose = { conn: null, promise: null };
}

export const connectDB = async (): Promise<string> => {
  if (cached.conn) {
    return "Already connected to database";
  }

  if (!process.env.MONGO_URI_IBYTRADE_GOAPI) {
    throw new Error("MONGO_URI_IBYTRADE_GOAPI is not defined in the environment variables");
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(process.env.MONGO_URI_IBYTRADE_GOAPI!, { dbName: databaseName(), ...databaseTls() })
      .then((mongoose) => {
        return mongoose;
      });
  }
  try {
    cached.conn = await cached.promise;
  } catch (error) {
    // Sans cela, une seule coupure bloquerait ce serveur jusqu’à son redémarrage.
    cached.promise = null;
    throw error;
  }
  return "Connected to database with success";
};