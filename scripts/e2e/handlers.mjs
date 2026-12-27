// Recense les fonctions exportées par les routes de app/api, à partir des fichiers.
import { globSync, readFileSync } from 'node:fs';

// Connexion, déconnexion et session : doit rester accessible sans être connecté.
const PUBLIC = 'app/api/auth/[...nextauth]/route.ts';

export function apiHandlers() {
  return globSync('app/api/**/route.ts').filter(file => file !== PUBLIC).sort().flatMap(file => {
    const source = readFileSync(file, 'utf8').replace(/^\s*\/\/.*$/gm, '');
    const path = file.replace(/^app/, '').replace(/\/route\.ts$/, '');
    if (/export\s*(\{|\*|const\s+(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b)/.test(source)) throw new Error(`${file} : utiliser « export async function »`);
    return [...source.matchAll(/export async function ([A-Z]+)\([\s\S]*?\)\s*\{\n([\s\S]*?)(?=\nexport |$)/g)]
      .map(([, method, body]) => ({ name: `${method} ${path}`, method, path, body }));
  });
}
