// Aucune route de l'admin ne doit être oubliée : chaque fonction exportée commence par le contrôle administrateur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { apiHandlers } from './e2e/handlers.mjs';

test('API : chaque route commence par denyUnlessAdmin', () => {
  const handlers = apiHandlers();
  assert.ok(handlers.length >= 20, 'routes introuvables');
  const open = handlers.filter(({ body }) => !/^\s*const denied = await (denyUnlessAdmin|permitted)\(\);\s*if \(denied\) return denied;/.test(body));
  assert.deepEqual(open.map(({ name }) => name), []);
});
test('galerie : son contrôle commence lui aussi par denyUnlessAdmin', () => {
  assert.match(readFileSync('app/api/gallery/route.ts', 'utf8'), /async function permitted\(\) \{\s*const denied = await denyUnlessAdmin\(\);\s*if \(denied\) return denied;/);
});
test('pages : tout /dashboard passe par le middleware et par la mise en page serveur', () => {
  assert.match(readFileSync('middleware.ts', 'utf8'), /matcher: \["\/", "\/dashboard\/:path\*"\]/);
  assert.match(readFileSync('app/dashboard/layout.tsx', 'utf8'), /if \(!\(await isAdmin\(\)\)\) redirect\("\/"\)/);
});
