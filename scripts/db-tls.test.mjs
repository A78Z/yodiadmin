import assert from "node:assert/strict";
import { rootCertificates } from "node:tls";
import test from "node:test";
import { databaseTls } from "../lib/db/db-tls.ts";

test("sans autorité privée, la connexion garde les réglages habituels", () => {
  assert.deepEqual(databaseTls(""), {});
  assert.deepEqual(databaseTls(undefined), {});
});

test("l'autorité privée s'ajoute aux autorités publiques, sauts de ligne compris", () => {
  const { ca } = databaseTls("-----BEGIN-----\\nabc\\n-----END-----\n");
  assert.equal(ca.length, rootCertificates.length + 1);
  assert.equal(ca.at(-1), "-----BEGIN-----\nabc\n-----END-----");
});
