import { rootCertificates } from "node:tls";

// Notre serveur MongoDB a un certificat signé par une autorité privée (MONGO_CA_CERT, non secrète).
// Elle s'ajoute aux autorités habituelles : la même configuration marche aussi avec MongoDB Atlas.
export function databaseTls(certificate = process.env.MONGO_CA_CERT): { ca?: string[] } {
  const ca = certificate?.replace(/\\n/g, "\n").trim();
  return ca ? { ca: [...rootCertificates, ca] } : {};
}
