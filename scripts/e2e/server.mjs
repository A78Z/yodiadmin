// Lance l'admin sur une base MongoDB en mémoire : aucune donnée réelle, aucun SMS, aucun envoi de fichier.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';

export const ADMIN = 'admin@yodi-demo.test';
export const CUSTOMER = 'client@yodi-demo.test';
export const SECRET = 'secret-fictif-pour-les-essais-seulement';
const NEXT = 'node_modules/next/dist/bin/next';

// Toutes les variables sensibles sont fixées ici : un éventuel fichier .env ne peut pas les remplacer.
export function testEnv(mongoUri, port, extra = {}) {
  const url = `http://localhost:${port}`;
  return {
    PATH: process.env.PATH, HOME: process.env.HOME, NEXT_TELEMETRY_DISABLED: '1', NODE_ENV: 'production',
    MONGO_URI_IBYTRADE_GOAPI: mongoUri, NEXTAUTH_SECRET: SECRET, NEXTAUTH_URL: url,
    AXIOMTEXT_API_URL: 'http://127.0.0.1:9/', AXIOMTEXT_API_KEY: 'fictif',
    ADMIN_EMAILS: '', GALLERY_ADMIN_EMAILS: '', BLOB_READ_WRITE_TOKEN: '', GALLERY_BLOB_HOST: '', VERCEL_ENV: '', VERCEL_GIT_COMMIT_REF: '',
    ...extra,
  };
}

// Sans bloquer ce processus : il doit continuer à lire la sortie de la base en mémoire.
export async function build(env) {
  const [status] = await once(spawn(process.execPath, [NEXT, 'build'], { env, stdio: 'inherit' }), 'exit');
  if (status !== 0) throw new Error('Le build a échoué');
}

export async function freePort() {
  const probe = createServer().listen(0); await once(probe, 'listening');
  const { port } = probe.address(); probe.close(); await once(probe, 'close');
  return port;
}

export async function startAdmin(mongoUri, extra) {
  const port = await freePort();
  const child = spawn(process.execPath, [NEXT, 'start', '-p', String(port)], { env: testEnv(mongoUri, port, extra), stdio: ['ignore', 'pipe', 'pipe'] });
  let logs = ''; for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => { logs += chunk; });
  const url = `http://localhost:${port}`;
  for (let attempt = 0; ; attempt++) {
    if (child.exitCode !== null || attempt > 100) { child.kill(); throw new Error(`Serveur non démarré :\n${logs}`); }
    try { await fetch(`${url}/api/auth/csrf`); break; } catch { await new Promise(resolve => setTimeout(resolve, 200)); }
  }
  return { url, logs: () => logs, stop: async () => { if (child.exitCode === null) { child.kill(); await once(child, 'exit'); } } };
}
