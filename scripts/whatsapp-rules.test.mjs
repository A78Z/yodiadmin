import test from 'node:test';
import assert from 'node:assert/strict';
import { CANCELLED, CONFIRMED, PAID, PENDING, callHref, canChangeStatus, confirmationMessage, isOrderId, isShippingCost, isStatus, orderTotal, phoneSearchDigits, whatsappHref } from '../lib/whatsapp-orders/rules.ts';
import { TEST_ADMIN, adminAllowlist, isAdminEmail } from '../lib/admin-access.ts';
import { databaseName } from '../lib/db/db-name.ts';

const order = {
  _id: '11111111-1111-4111-8111-111111111111', status: PENDING, phone: '+221770000001', address: 'Médina', deliveryCountry: 'Sénégal', customerName: 'Awa', createdAt: '2026-12-27T10:00:00Z',
  products: [{ productId: 'a'.repeat(24), title: 'Huile & Karité', quantity: 2, price: 8000, discount: 15, unitPrice: 6800, lineTotal: 13600 }], productsTotal: 13600, shippingCost: null,
};
const plain = text => text.replace(/[\u202f\u00a0]/g, ' ');

test('statuts : seuls les passages prévus sont acceptés', () => {
  const allowed = [[PENDING, CONFIRMED], [PENDING, CANCELLED], [CONFIRMED, PAID], [CONFIRMED, CANCELLED], [CONFIRMED, PENDING], [PAID, CONFIRMED], [CANCELLED, PENDING]];
  const all = [PENDING, CONFIRMED, PAID, CANCELLED];
  for (const from of all) for (const to of all) assert.equal(canChangeStatus(from, to), allowed.some(([a, b]) => a === from && b === to), `${from} → ${to}`);
  for (const value of ['delivered', '', null, 'constructor', '__proto__', { $ne: '' }]) assert.equal(isStatus(value), false);
});
test('total : recalculé avec la livraison, même non définie ou offerte', () => {
  assert.equal(orderTotal(order), 13600);
  assert.equal(orderTotal({ ...order, shippingCost: 0 }), 13600);
  assert.equal(orderTotal({ ...order, shippingCost: 1500 }), 15100);
});
test('livraison : seulement un entier positif raisonnable', () => {
  for (const value of [0, 1500, 1_000_000]) assert.equal(isShippingCost(value), true);
  for (const value of [-1, 1.5, NaN, Infinity, 1_000_001, '1500', null, undefined, { $gt: 0 }]) assert.equal(isShippingCost(value), false);
});
test('recherche : tous les formats du même numéro donnent les mêmes chiffres', () => {
  assert.equal(phoneSearchDigits('77 000 00 01'), '770000001');
  assert.equal(phoneSearchDigits('+221 77 000 00 01'), '221770000001');
  assert.equal(phoneSearchDigits('00221770000001'), '221770000001');
  assert.equal(phoneSearchDigits('.*'), null);
});
test('message : adressé au client, avec récapitulatif et total exacts', () => {
  const url = new URL(whatsappHref({ ...order, shippingCost: 1500 }));
  assert.equal(url.origin + url.pathname, 'https://wa.me/221770000001');
  const text = plain(url.searchParams.get('text'));
  for (const part of ['Bonjour Awa', '2 × Huile & Karité : 13 600 FCFA', 'Livraison : 1 500 FCFA', 'livraison : 15 100 FCFA', 'Médina, Sénégal']) assert.ok(text.includes(part), part);
  const unknown = plain(confirmationMessage({ ...order, customerName: '' }));
  assert.ok(unknown.startsWith('Bonjour, ici Yodi-K.') && unknown.includes('Livraison : à confirmer') && unknown.includes('Total hors livraison : 13 600 FCFA'));
  assert.equal(callHref('+1 819 555 0123'), 'tel:+18195550123');
});
test('accès : liste vide ou absente = fermé, un client connecté est refusé', () => {
  assert.equal(isAdminEmail('owner@example.test', ' owner@example.test , b@example.test'), true);
  for (const [email, list] of [['client@example.test', 'owner@example.test'], ['owner@example.test', ''], ['', ''], ['', 'a@example.test,'], [undefined, 'owner@example.test'], ['OWNER@example.test', 'owner@example.test']]) assert.equal(isAdminEmail(email, list), false);
});
test('accès : le compte fictif ne vaut que dans une preview, jamais en production', () => {
  assert.equal(adminAllowlist({ VERCEL_ENV: 'preview', ADMIN_EMAILS: 'owner@example.test' }), TEST_ADMIN);
  assert.equal(adminAllowlist({ VERCEL_ENV: 'production', ADMIN_EMAILS: 'owner@example.test' }), 'owner@example.test');
  assert.equal(adminAllowlist({ VERCEL_ENV: 'production' }), '');
});
test('base : une preview utilise toujours la base de test, jamais la production', () => {
  assert.equal(databaseName('preview'), 'yodi_test');
  assert.equal(databaseName('production'), undefined);
});
test('identifiant : UUID seulement', () => {
  assert.equal(isOrderId(order._id), true);
  for (const id of ['a'.repeat(24), '', '../orders', `${order._id}\n`]) assert.equal(isOrderId(id), false);
});
