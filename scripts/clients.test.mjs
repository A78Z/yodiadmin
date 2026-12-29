import test from 'node:test';
import assert from 'node:assert/strict';
import { formatPaid, groupClients, searchClients } from '../lib/clients.ts';
import { formatPhone, phoneKey } from '../lib/phone.ts';
import { decodePhoto } from '../lib/product-image.ts';
import { productInput } from '../lib/product-input.ts';
import { CANCELLED, PAID } from '../lib/whatsapp-orders/rules.ts';

const request = (n, extra = {}) => ({ _id: `demande-${n}`, status: PAID, phone: '+221770000001', customerName: 'Awa', address: 'Médina', deliveryCountry: 'Sénégal', products: [{ title: 'Huile', quantity: 2 }], productsTotal: 10000, shippingCost: 1500, createdAt: `2026-12-${10 + n}T10:00:00Z`, ...extra });

test('téléphone : toutes les écritures d’un même numéro donnent une seule cliente', () => {
  for (const value of ['+221 77 000 00 01', '00221770000001', '221-77-000-00-01', '77 000 00 01']) assert.equal(phoneKey(value), '221770000001');
  assert.equal(phoneKey('819 555 0112', 'Canada'), '18195550112');
  assert.equal(phoneKey('+1 (819) 555-0112'), '18195550112');
  assert.equal(formatPhone('221770000001'), '+221 77 000 00 01');
  assert.equal(phoneKey(undefined), '');
});
test('clientes : WhatsApp, ancienne commande et compte réunis, seul le payé compte', () => {
  const old = { _id: 'vieille', status: 'delivered', total: 64.49, selectedCurrency: 'USD', valueCurrency: 562.33, products: [], createdAt: '2025-12-03T00:00:00Z', shippingInfo: { phone: '77 000 00 01', firstname: 'Awa', lastname: 'Ancienne' } };
  const [client, ...others] = groupClients([request(1), request(2, { status: CANCELLED, customerName: 'Awa Ndiaye' })], [old], [{ _id: 'compte', firstname: 'Awa', email: 'awa@example.test', phone: '221770000001' }], email => email === 'awa@example.test');
  assert.equal(others.length, 0);
  assert.equal(client.name, 'Awa Ndiaye');
  assert.deepEqual(client.orders.map(({ id }) => id), ['demande-2', 'demande-1', 'vieille']);
  assert.equal(Math.round(client.paid), 11500 + 36265);
  assert.equal(client.accounts[0].protected, true);
  // En USD : 11 500 FCFA au taux du jour (500) + 64,49 USD au taux figé. Convertir la somme donnerait 95,53.
  assert.equal(formatPaid(client, 'USD', 500), '87,49 USD');
});
test('clientes : deux personnes sans numéro ne sont pas mélangées', () => {
  assert.equal(groupClients([], [], [{ _id: 'a', firstname: 'A' }, { _id: 'b', firstname: 'B' }]).length, 2);
});
test('clientes : recherche par nom sans accent, ou par numéro', () => {
  const list = groupClients([request(1, { customerName: 'Aïssatou' }), request(2, { phone: '+221780000002', customerName: 'Fatou' })], [], []);
  assert.deepEqual(searchClients(list, 'aissa').map(({ name }) => name), ['Aïssatou']);
  assert.deepEqual(searchClients(list, '78 000').map(({ name }) => name), ['Fatou']);
  assert.equal(searchClients(list, '.*').length, 0);
});
const product = { title: ' Huile ', price: 8000, category: 'huile', stock: 3, imageUrl: 'data:image/jpeg;base64,AAAA' };
test('produit : champs nettoyés, inconnus ignorés', () => {
  const { set } = productInput({ ...product, sku: '  ', role: 'admin', $where: '1', benefits: [' doux ', '', 3] }, true);
  assert.deepEqual(set, { title: 'Huile', category: 'huile', price: 8000, stock: 3, benefits: ['doux'], imageUrl: product.imageUrl });
});
test('produit : une modification ne touche que les champs envoyés, et une référence vidée est retirée', () => {
  assert.deepEqual(productInput({ price: 1 }, false), { set: { price: 1 }, unset: {} });
  assert.deepEqual(productInput({ sku: '' }, false), { set: {}, unset: { sku: 1 } });
});
test('produit : l’adresse d’affichage ne remplace jamais la vraie photo', () => {
  for (const imageUrl of ['/api/products/aaaaaaaaaaaaaaaaaaaaaaaa/image?v=1', '//evil.test/a.png', 'http://x.test/a.png', 'javascript:alert(1)', 'data:image/svg+xml;base64,AAAA', '', null]) assert.ok('error' in productInput({ imageUrl }, false), String(imageUrl));
});
test('produit : valeurs impossibles refusées', () => {
  for (const bad of [{ price: -1 }, { price: '8000' }, { price: NaN }, { discount: 101 }, { stock: 1.5 }, { title: ' ' }, { category: { $ne: '' } }]) assert.ok('error' in productInput(bad, false), JSON.stringify(bad));
  for (const key of ['title', 'price', 'category', 'stock', 'imageUrl']) assert.ok('error' in productInput({ ...product, [key]: undefined }, true), key);
});
test('photo : seuls les formats d’image sûrs sont lus', () => {
  assert.equal(decodePhoto('data:image/png;base64,AAAA').type, 'image/png');
  for (const value of ['data:image/svg+xml;base64,AAAA', 'data:text/html;base64,AAAA', '/x.png', null]) assert.equal(decodePhoto(value), null);
});

test("les dates s'écrivent « 1er », les autres jours ne changent pas", async () => {
  const { frenchDate } = await import("../lib/french-date.ts");
  const utc = { day: "numeric", month: "long", timeZone: "UTC" };
  assert.equal(frenchDate("2026-08-01T10:00:00Z", utc), "1er août");
  for (const [date, text] of [["2026-08-11", "11 août"], ["2026-08-21", "21 août"], ["2026-12-31", "31 décembre"]]) assert.equal(frenchDate(`${date}T10:00:00Z`, utc), text);
});
