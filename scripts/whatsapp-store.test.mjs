// Base MongoDB en mémoire : aucune donnée réelle, aucune connexion à Atlas.
import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import { CANCELLED, CONFIRMED, PAID, PENDING } from '../lib/whatsapp-orders/rules.ts';
import { changeStatus, listOrders, mergeMonthlyStats, monthlySales, ordersSummary, setShippingCost } from '../lib/whatsapp-orders/store.ts';

let server, db;
const product = new mongoose.Types.ObjectId('a'.repeat(24));
const uuid = n => `11111111-1111-4111-8111-${String(n).padStart(12, '0')}`;
const make = (n, extra = {}) => ({
  _id: uuid(n), status: PENDING, phone: `+22177000000${n}`, address: 'Médina', deliveryCountry: 'Sénégal', currency: 'XOF', customerName: '', note: '',
  products: [{ productId: String(product), title: 'Huile', quantity: 2, price: 8000, discount: 0, unitPrice: 8000, lineTotal: 16000 }],
  productsTotal: 16000, shippingCost: null, createdAt: new Date(Date.UTC(2026, 11, n)), updatedAt: new Date(), ...extra,
});
const requests = () => db.collection('whatsapp_requests');
const stock = async () => (await db.collection('products').findOne({ _id: product })).stock;
const status = async n => (await requests().findOne({ _id: uuid(n) })).status;

before(async () => { server = await MongoMemoryServer.create({ binary: { version: "8.3.16" } }); await mongoose.connect(server.getUri(), { dbName: 'admin_test' }); db = mongoose.connection.db; });
after(async () => { await mongoose.disconnect(); await server.stop(); });
beforeEach(async () => { await db.dropDatabase(); await db.collection('products').insertOne({ _id: product, title: 'Huile', stock: 5 }); });

test('collection absente : tout répond vide, et rien n’est créé', async () => {
  assert.deepEqual(await listOrders({}), { orders: [], pagination: { total: 0, page: 1, totalPages: 1 } });
  assert.deepEqual(await ordersSummary(), { pending: 0, sales: { count: 0, totalAmount: 0 } });
  assert.deepEqual(await monthlySales(new Date(0)), []);
  assert.equal((await changeStatus(uuid(1), PENDING, CONFIRMED)).status, 404);
  assert.equal((await setShippingCost(uuid(1), 0)).status, 404);
  assert.equal((await db.listCollections({ name: 'whatsapp_requests' }).toArray()).length, 0);
});
test('parcours complet : une vente seulement une fois livrée et payée, stock jamais modifié', async () => {
  await requests().insertOne(make(1));
  assert.equal((await ordersSummary()).pending, 1);
  assert.equal((await changeStatus(uuid(1), PENDING, CONFIRMED)).ok, true);
  assert.equal((await ordersSummary()).sales.count, 0);
  const withoutShipping = await changeStatus(uuid(1), CONFIRMED, PAID);
  assert.equal(withoutShipping.status, 409); assert.match(withoutShipping.error, /frais de livraison/);
  assert.equal((await setShippingCost(uuid(1), 1500)).order.shippingCost, 1500);
  assert.equal((await changeStatus(uuid(1), CONFIRMED, PAID)).ok, true);
  assert.deepEqual(await ordersSummary(), { pending: 0, sales: { count: 1, totalAmount: 17500 } });
  assert.equal((await setShippingCost(uuid(1), 9000)).status, 409);
  await changeStatus(uuid(1), PAID, CONFIRMED);
  assert.equal((await ordersSummary()).sales.count, 0);
  await changeStatus(uuid(1), CONFIRMED, PAID);
  assert.equal((await ordersSummary()).sales.totalAmount, 17500);
  assert.equal(await stock(), 5);
});
test('double clic et requêtes simultanées : une vente, stock intact', async () => {
  await requests().insertOne(make(1, { status: CONFIRMED, shippingCost: 0 }));
  const results = await Promise.all(Array.from({ length: 20 }, () => changeStatus(uuid(1), CONFIRMED, PAID)));
  assert.ok(results.every(result => result.ok));
  assert.deepEqual((await ordersSummary()).sales, { count: 1, totalAmount: 16000 });
  assert.equal(await stock(), 5);
});
test('deux actions contraires en même temps : une seule gagne', async () => {
  await requests().insertOne(make(1, { status: CONFIRMED, shippingCost: 0 }));
  const results = await Promise.all([changeStatus(uuid(1), CONFIRMED, PAID), changeStatus(uuid(1), CONFIRMED, CANCELLED)]);
  assert.equal(results.filter(result => result.ok).length, 1);
  assert.equal(await status(1), results[0].ok ? PAID : CANCELLED);
});
test('écran périmé ou passage interdit : refusé sans rien changer', async () => {
  await requests().insertOne(make(1, { status: CANCELLED }));
  assert.equal((await changeStatus(uuid(1), PENDING, CONFIRMED)).status, 409);
  assert.equal((await changeStatus(uuid(1), CANCELLED, PAID)).status, 409);
  assert.equal(await status(1), CANCELLED);
});
test('stock : vérifié à la confirmation, comme pour le paiement à la livraison', async () => {
  await requests().insertOne(make(1));
  const set = values => db.collection('products').updateOne({ _id: product }, { $set: values });
  await set({ stock: 1 }); assert.match((await changeStatus(uuid(1), PENDING, CONFIRMED)).error, /Stock insuffisant/);
  await set({ stock: 2, disponible: false }); assert.match((await changeStatus(uuid(1), PENDING, CONFIRMED)).error, /indisponible/);
  await db.collection('products').deleteMany({}); assert.match((await changeStatus(uuid(1), PENDING, CONFIRMED)).error, /catalogue/);
  assert.equal(await status(1), PENDING);
  await db.collection('products').insertOne({ _id: product, stock: 2 });
  assert.equal((await changeStatus(uuid(1), PENDING, CONFIRMED)).ok, true);
  assert.equal(await stock(), 2);
});
test('liste : récentes d’abord, filtre, numéro et pages', async () => {
  await requests().insertMany([make(1), make(3, { status: PAID }), make(2)]);
  assert.deepEqual((await listOrders({})).orders.map(order => order._id), [uuid(3), uuid(2), uuid(1)]);
  assert.deepEqual((await listOrders({ status: PAID })).orders.map(order => order._id), [uuid(3)]);
  assert.deepEqual((await listOrders({ search: '77 000 00 02' })).orders.map(order => order._id), [uuid(2)]);
  assert.equal((await listOrders({ search: '.*' })).orders.length, 0);
  assert.equal((await listOrders({ page: 99 })).pagination.page, 1);
});
test('graphique : les ventes WhatsApp s’ajoutent au bon mois, jamais les autres statuts', async () => {
  await requests().insertMany([make(1, { status: PAID, shippingCost: 1000 }), make(2, { status: PAID, shippingCost: 0 }), make(3), make(4, { status: CONFIRMED })]);
  const sales = await monthlySales(new Date(Date.UTC(2026, 10, 1)));
  assert.deepEqual(sales, [{ month: '2026-12', count: 2, totalAmount: 33000 }]);
  assert.deepEqual(mergeMonthlyStats([{ month: '2026-12', count: 1, totalAmount: 500 }, { month: '2026-11', count: 1, totalAmount: 7 }], sales),
    [{ month: '2026-11', count: 1, totalAmount: 7 }, { month: '2026-12', count: 3, totalAmount: 33500 }]);
});
