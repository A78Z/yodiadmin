// Sauvegarde puis retour arrière, essayés de bout en bout sur une base en mémoire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';

test('le retour arrière remet l’état sauvegardé et garde les documents plus récents', async () => {
  const server = await MongoMemoryServer.create({ binary: { version: "8.3.16" } });
  const folder = await mkdtemp(path.join(tmpdir(), 'yodi-backup-'));
  const client = await new mongoose.mongo.MongoClient(server.getUri()).connect();
  const run = (script, ...args) => promisify(execFile)(process.execPath, [`scripts/db/${script}.mjs`, ...args], { env: { ...process.env, MONGO_URI_IBYTRADE_GOAPI: server.getUri() } });
  try {
    const requests = client.db('essai').collection('whatsapp_requests');
    await requests.insertOne({ _id: 'a', status: 'whatsapp_a_confirmer', createdAt: new Date(0) });
    await run('backup', '--base=essai', `--dossier=${folder}`);
    const saved = `--dossier=${path.join(folder, (await readdir(folder))[0])}`;
    await requests.updateOne({ _id: 'a' }, { $set: { status: 'whatsapp_annulee' } });
    await requests.insertOne({ _id: 'b', status: 'whatsapp_a_confirmer' });
    await run('restore', saved, '--base=essai');
    assert.equal((await requests.findOne({ _id: 'a' })).status, 'whatsapp_annulee', 'la simulation n’écrit rien');
    await run('restore', saved, '--base=essai', '--confirmer=essai');
    assert.deepEqual(await requests.findOne({ _id: 'a' }), { _id: 'a', status: 'whatsapp_a_confirmer', createdAt: new Date(0) });
    assert.ok(await requests.findOne({ _id: 'b' }));
  } finally { await client.close(); await server.stop(); await rm(folder, { recursive: true }); }
});
