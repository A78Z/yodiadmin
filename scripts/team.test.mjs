// Règles des personnes ajoutées à l'admin (lib/team.ts, lib/admin-access.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { MIN_PASSWORD, readNewMember, readNewPassword, suggestPassword } from '../lib/team.ts';
import { claimedRole } from '../lib/admin-access.ts';

const valid = { firstname: 'Awa', lastname: '', email: ' Awa@Exemple.TEST ', password: 'dix-lettres' };

test('saisie : adresse en minuscules, champs inconnus ignorés', () => {
  assert.deepEqual(readNewMember({ ...valid, role: 'owner' }), { member: { ...valid, email: 'awa@exemple.test' } });
});
test('saisie : tout ce qui n’est pas du texte est refusé', () => {
  for (const body of [null, 'texte', [], {}, { ...valid, email: { $gt: '' } }, { ...valid, password: 1234567890 }, { ...valid, email: 'a@b' }, { ...valid, email: 'a@b.c,d@e.f' }]) assert.ok('error' in readNewMember(body), JSON.stringify(body));
});
test('mot de passe proposé : accepté par les règles et jamais le même', () => {
  const proposals = Array.from({ length: 50 }, suggestPassword);
  assert.equal(new Set(proposals).size, 50);
  for (const password of proposals) { assert.ok(password.length >= MIN_PASSWORD); assert.ok('member' in readNewMember({ ...valid, password })); }
});
test('nouveau mot de passe : mêmes règles que pour un ajout', () => {
  assert.deepEqual(readNewPassword({ password: 'dix-lettres', role: 'owner' }), { password: 'dix-lettres' });
  for (const body of [null, 'texte', {}, { password: 'court' }, { password: ['un-mot-de-passe'] }, { password: 'é'.repeat(40) }]) assert.ok('error' in readNewPassword(body), JSON.stringify(body));
});
test('rôle : la marque « ajouté » l’emporte, et sans compte principal tout est fermé', () => {
  assert.equal(claimedRole({ email: 'a@b.c' }, 'a@b.c'), 'owner');
  assert.equal(claimedRole({ email: 'a@b.c', member: true }, 'a@b.c'), 'member');
  assert.equal(claimedRole({ email: 'x@b.c' }, 'a@b.c'), null);
  assert.equal(claimedRole({ email: 'x@b.c', member: true }, ' , '), null);
  assert.equal(claimedRole({ email: 'x@b.c', member: 'true' }, 'a@b.c'), null);
  assert.equal(claimedRole(null, 'a@b.c'), null);
});
