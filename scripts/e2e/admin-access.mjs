// npm run test:e2e : compile l'admin, le démarre, puis essaie CHAQUE route et page comme anonyme, client et administrateur.
import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { globSync } from 'node:fs';
import { createServer } from 'node:http';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';
import jwt from 'next-auth/jwt';
import { apiHandlers } from './handlers.mjs';
import { ADMIN, CUSTOMER, SECRET, build, startAdmin, testEnv } from './server.mjs';

const PASSWORD = 'mot-de-passe-fictif';
const id = letter => letter.repeat(24);
const oid = letter => new mongoose.Types.ObjectId(id(letter));
const UUID = '11111111-1111-4111-8111-111111111111';
const productBody = { title: 'Savon fictif', price: 1000, category: 'savon', imageUrl: '/x.png', stock: 1, sku: 'NOUVEAU' };
const PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const newUser = { firstname: 'Awa', lastname: 'Démo', email: 'nouveau@yodi-demo.test', phone: '+221770000099', address: 'Fictif', city: 'Dakar' };

// Pour chaque route : l'adresse, le corps envoyé, et la réponse attendue pour un administrateur (200 par défaut).
const calls = {
  'POST /api/auth/register': { body: { phone: newUser.phone, email: newUser.email } },
  'POST /api/auth/register/verify': { body: { data: { ...newUser, password: PASSWORD, code: '1234' } } },
  'GET /api/clients': {},
  'GET /api/currency': {},
  'POST /api/currency': { body: { name: 'EUR', rate: 2 }, ok: 201 },
  'PUT /api/currency/[currencyId]': { url: `/api/currency/${id('c')}`, body: { rate: 3 } },
  'GET /api/gallery': { preview: true },
  'PATCH /api/gallery': { preview: true, body: { id: id('f'), published: false } },
  // 503 : l'accès est accordé, mais aucun stockage de fichiers n'est branché pendant les essais.
  'POST /api/gallery': { preview: true, body: {}, ok: 503 },
  'POST /api/gallery/upload': { preview: true, body: {}, ok: 503 },
  'GET /api/orders': {},
  'GET /api/orders/stats': {},
  'GET /api/orders/[id]/image': { url: `/api/orders/${id('d')}/image?ligne=0` },
  'PATCH /api/orders/[id]': { url: `/api/orders/${id('d')}`, body: { status: 'delivered' } },
  'DELETE /api/orders/[id]': { url: `/api/orders/${id('d')}` },
  'GET /api/products': {},
  'POST /api/products': { body: productBody, ok: 201 },
  'GET /api/products/[id]': { url: `/api/products/${id('a')}` },
  'GET /api/products/[id]/image': { url: `/api/products/${id('a')}/image` },
  'PUT /api/products/[id]': { url: `/api/products/${id('a')}`, body: { price: 1 } },
  'DELETE /api/products/[id]': { url: `/api/products/${id('a')}` },
  'GET /api/team': {},
  'POST /api/team': { body: { firstname: 'Fatou', lastname: 'Démo', email: 'fatou@yodi-demo.test', password: 'un-mot-de-passe' }, ok: 201 },
  'PATCH /api/team': { body: { email: ADMIN, password: 'un-nouveau-secret', currentPassword: PASSWORD } },
  'PATCH /api/team/[id]': { url: `/api/team/${id('9')}`, body: { password: 'un-nouveau-secret' } },
  'DELETE /api/team/[id]': { url: `/api/team/${id('9')}` },
  'GET /api/users': {},
  'DELETE /api/users/[id]': { url: `/api/users/${id('e')}` },
  'GET /api/whatsapp-orders': {},
  'GET /api/whatsapp-orders/dashboard': {},
  'GET /api/whatsapp-orders/summary': {},
  'PATCH /api/whatsapp-orders/[id]': { url: `/api/whatsapp-orders/${UUID}`, body: { shippingCost: 500 } },
};
const pages = globSync('app/dashboard/**/page.tsx').map(file => file.replace(/^app|\/page\.tsx$/g, ''));

let mongo, sms, admin, closed, preview, otherGallery, passwordHash;
const databases = () => ['admin_e2e', 'yodi_test'].map(name => mongoose.connection.useDb(name, { useCache: true }).db);
// Session d'une personne ajoutée depuis la page Utilisateurs.
const MEMBER = 'equipe@yodi-demo.test';
const memberCookie = async (memberId = id('9'), email = MEMBER) => `next-auth.session-token=${await jwt.encode({ token: { id: memberId, email, member: true }, secret: SECRET })}`;
const cookie = async email => `next-auth.session-token=${await jwt.encode({ token: { id: id('b'), email }, secret: SECRET })}`;

function call(server, name, session) {
  const [method, path] = name.split(' ');
  const { url = path, body } = calls[name];
  return fetch(server.url + url, {
    method, redirect: 'manual', body: body && JSON.stringify(body),
    headers: { origin: server.url, 'Content-Type': 'application/json', ...(session && { cookie: session }) },
  });
}
async function signIn(server, email, password) {
  const csrf = await fetch(`${server.url}/api/auth/csrf`);
  const { csrfToken } = await csrf.json();
  const response = await fetch(`${server.url}/api/auth/callback/credentials`, {
    method: 'POST', redirect: 'manual', headers: { cookie: csrf.headers.getSetCookie().map(value => value.split(';')[0]).join('; ') },
    body: new URLSearchParams({ csrfToken, email, password, json: 'true' }),
  });
  const session = response.headers.getSetCookie().find(value => value.startsWith('next-auth.session-token='));
  return { status: response.status, error: new URL((await response.json()).url).searchParams.get('error'), session: session?.split(';')[0] };
}
async function snapshot() {
  const content = [];
  for (const db of databases()) for (const { name } of (await db.listCollections().toArray()).sort((a, b) => a.name.localeCompare(b.name))) content.push([db.databaseName, name, await db.collection(name).find().sort({ _id: 1 }).toArray()]);
  return JSON.stringify(content);
}

before(async () => {
  mongo = await MongoMemoryServer.create({ binary: { version: '8.3.16' } });
  await mongoose.connect(mongo.getUri());
  passwordHash = await bcrypt.hash(PASSWORD, 4);
  sms = createServer((request, response) => response.setHeader('Content-Type', 'application/json').end('{"success":true}')).listen(0, '127.0.0.1');
  await once(sms, 'listening');
  const uri = mongo.getUri('admin_e2e');
  await build(testEnv(uri, 3000));
  const common = { AXIOMTEXT_API_URL: `http://127.0.0.1:${sms.address().port}/` };
  const gallery = { ...common, VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'refonte' };
  [admin, closed, preview, otherGallery] = await Promise.all([
    startAdmin(uri, { ...common, ADMIN_EMAILS: ` autre@yodi-demo.test , ${ADMIN}` }),
    startAdmin(uri, common),
    startAdmin(uri, { ...gallery, GALLERY_ADMIN_EMAILS: ADMIN }),
    startAdmin(uri, { ...gallery, GALLERY_ADMIN_EMAILS: CUSTOMER }),
  ]);
}, { timeout: 300_000 });
after(async () => {
  await Promise.all([admin, closed, preview, otherGallery].map(server => server?.stop()));
  sms?.close(); await mongoose.disconnect(); await mongo?.stop();
});
beforeEach(async () => {
  for (const db of databases()) {
    for (const { name } of await db.listCollections().toArray()) await db.collection(name).deleteMany({});
    await db.collection('users').insertMany([[oid('b'), ADMIN], [oid('e'), CUSTOMER]].map(([_id, email], n) => ({ ...newUser, _id, email, phone: `+22177000000${n}`, password: passwordHash })));
    await db.collection('admin_members').insertOne({ _id: oid('9'), firstname: 'Moussa', lastname: 'Démo', email: MEMBER, password: passwordHash, createdAt: new Date() });
    await db.collection('products').insertOne({ ...productBody, _id: oid('a'), sku: 'ANCIEN', imageUrl: PHOTO });
    await db.collection('currencies').insertOne({ _id: oid('c'), name: 'USD', rate: 1 });
    await db.collection('orders').insertOne({ _id: oid('d'), userId: id('e'), products: [{ title: 'Savon', price: 1000, quantity: 1, imageUrl: PHOTO, description: 'longue' }], shippingInfo: { firstname: 'Awa', lastname: 'Diop', phone: '77 000 00 01' }, shippingCost: 0, total: 1000, paymentMethod: 'cod', status: 'pending', createdAt: new Date() });
    await db.collection('whatsapp_requests').insertOne({ _id: UUID, status: 'whatsapp_a_confirmer', phone: '+221770000001', address: 'Fictif', deliveryCountry: 'Sénégal', products: [], productsTotal: 1000, shippingCost: null, createdAt: new Date(), updatedAt: new Date() });
    await db.collection('yodi_gallery_preview_refonte').insertOne({ _id: oid('f'), kind: 'photo', published: true, createdAt: new Date() });
  }
});

test('la liste des essais couvre toutes les routes', () => {
  assert.deepEqual(Object.keys(calls).sort(), apiHandlers().map(({ name }) => name).sort());
});
for (const [name, { preview: galleryOnly, ok = 200 }] of Object.entries(calls)) {
  test(`${name} : anonyme 401, client 403, administrateur ${ok}`, async () => {
    const server = galleryOnly ? preview : admin;
    const initial = await snapshot();
    assert.equal((await call(server, name)).status, 401);
    assert.equal((await call(server, name, 'next-auth.session-token=faux')).status, 401);
    const refused = await call(server, name, await cookie(CUSTOMER));
    assert.equal(refused.status, 403);
    assert.deepEqual(Object.keys(await refused.json()), ['error']);
    assert.equal(await snapshot(), initial, 'un refus ne doit rien modifier');
    const accepted = await call(server, name, await cookie(ADMIN));
    assert.equal(accepted.status, ok, await accepted.text());
  });
}
test('ADMIN_EMAILS absente : tout est fermé, même pour l’administrateur', async () => {
  for (const name of Object.keys(calls)) assert.equal((await call(closed, name, await cookie(ADMIN))).status, 403, name);
  assert.match((await signIn(closed, ADMIN, PASSWORD)).error, /pas autorisé/);
});
test('galerie : sa propre liste reste exigée, et ne remplace pas celle des administrateurs', async () => {
  for (const name of ['GET /api/gallery', 'PATCH /api/gallery', 'POST /api/gallery']) {
    assert.equal((await call(otherGallery, name, await cookie(ADMIN))).status, 403, name);
    assert.equal((await call(otherGallery, name, await cookie(CUSTOMER))).status, 403, name);
    assert.equal((await call(admin, name, await cookie(ADMIN))).status, 404, 'fermée hors de la Preview refonte');
  }
});
test('connexion : client refusé même avec le bon mot de passe, administrateur accepté', async () => {
  const customer = await signIn(admin, CUSTOMER, PASSWORD);
  assert.equal(customer.status, 401); assert.match(customer.error, /pas autorisé/); assert.equal(customer.session, undefined);
  assert.match((await signIn(admin, ADMIN, 'mauvais')).error, /Mot de passe incorrect/);
  assert.match((await signIn(admin, CUSTOMER, 'mauvais')).error, /Mot de passe incorrect/, 'ne révèle pas qui est administrateur');
  const owner = await signIn(admin, ADMIN, PASSWORD);
  assert.equal(owner.status, 200); assert.ok(owner.session);
  assert.equal((await call(admin, 'GET /api/users', owner.session)).status, 200);
});
test('compte administrateur : jamais supprimé depuis la page Clients', async () => {
  const response = await fetch(`${admin.url}/api/users/${id('b')}`, { method: 'DELETE', headers: { origin: admin.url, cookie: await cookie(ADMIN) } });
  assert.equal(response.status, 409);
  assert.ok(await databases()[0].collection('users').findOne({ _id: oid('b') }));
});
test('taux : un taux impossible est refusé, la boutique garde l’ancien', async () => {
  for (const rate of [0, -1, '3', null]) assert.equal((await fetch(`${admin.url}/api/currency/${id('c')}`, { method: 'PUT', body: JSON.stringify({ rate, name: 'x' }), headers: { 'Content-Type': 'application/json', cookie: await cookie(ADMIN) } })).status, 400);
  assert.deepEqual(await databases()[0].collection('currencies').findOne({ _id: oid('c') }), { _id: oid('c'), name: 'USD', rate: 1 });
});
test('produit : la modification garde la photo, et la liste ne la transporte pas', async () => {
  const headers = { 'Content-Type': 'application/json', cookie: await cookie(ADMIN) };
  assert.equal((await fetch(`${admin.url}/api/products/${id('a')}`, { method: 'PUT', body: JSON.stringify({ price: 2000 }), headers })).status, 200);
  const stored = await databases()[0].collection('products').findOne({ _id: oid('a') });
  assert.deepEqual([stored.price, stored.imageUrl], [2000, PHOTO]);
  const { products } = await (await fetch(`${admin.url}/api/products`, { headers })).json();
  assert.match(products[0].imageUrl, /^\/api\/products\/a{24}\/image\?v=\d+$/);
  assert.equal((await fetch(admin.url + products[0].imageUrl, { headers })).headers.get('content-type'), 'image/webp');
});
test('anciennes commandes : nom complet, numéro collé, photo par adresse', async () => {
  const headers = { cookie: await cookie(ADMIN) };
  const find = async search => (await (await fetch(`${admin.url}/api/orders?${new URLSearchParams({ search })}`, { headers })).json()).orders;
  for (const search of ['awa diop', 'Diop Awa', '770000001', '77 000 00 01', 'dddddd']) assert.equal((await find(search)).length, 1, search);
  for (const search of ['awa ndiaye', '.*', '780000001']) assert.equal((await find(search)).length, 0, search);
  const [line] = (await find('awa'))[0].products;
  assert.deepEqual([line.imageUrl, line.title, 'description' in line], [`/api/orders/${id('d')}/image?ligne=0`, 'Savon', false]);
  assert.equal((await fetch(admin.url + line.imageUrl, { headers })).headers.get('content-type'), 'image/webp');
  assert.equal((await fetch(`${admin.url}/api/orders/${id('d')}/image?ligne=9`, { headers })).status, 404);
});
test('listes : une page qui n’existe plus renvoie la dernière', async () => {
  const headers = { cookie: await cookie(ADMIN) };
  const products = await (await fetch(`${admin.url}/api/products?page=2`, { headers })).json();
  assert.deepEqual([products.products.length, products.pagination.page], [1, 1]);
  const orders = await (await fetch(`${admin.url}/api/orders?page=9`, { headers })).json();
  assert.deepEqual([orders.orders.length, orders.pagination.page], [1, 1]);
});
test('taux : enregistrer sans connaître l’ancien ne crée jamais un second taux', async () => {
  const response = await fetch(`${admin.url}/api/currency`, { method: 'POST', body: JSON.stringify({ name: 'dollar', rate: 600 }), headers: { 'Content-Type': 'application/json', cookie: await cookie(ADMIN) } });
  assert.equal(response.status, 201);
  const all = await databases()[0].collection('currencies').find().toArray();
  assert.deepEqual(all.map(({ name, rate }) => [name, rate]), [['USD', 600]]);
});
test('pages : anonyme et client renvoyés à la connexion sans boucle, administrateur accepté', async () => {
  assert.ok(pages.length >= 5);
  const open = async (path, session) => {
    const response = await fetch(admin.url + path, { redirect: 'manual', headers: session ? { cookie: session } : {} });
    return [response.status, response.headers.get('location')?.replace(admin.url, '')];
  };
  for (const page of pages) {
    for (const session of [undefined, await cookie(CUSTOMER)]) assert.deepEqual(await open(page, session), [307, '/'], page);
    if (page !== '/dashboard/gallery') assert.equal((await open(page, await cookie(ADMIN)))[0], 200, page);
  }
  assert.equal((await open('/'))[0], 200);
  assert.equal((await open('/', await cookie(CUSTOMER)))[0], 200);
  assert.deepEqual(await open('/', await cookie(ADMIN)), [307, '/dashboard']);
});

const team = async (session, method = 'GET', body, path = '') => {
  const response = await fetch(`${admin.url}/api/team${path}`, { method, headers: { 'Content-Type': 'application/json', cookie: session }, body: body && JSON.stringify(body) });
  return { status: response.status, data: await response.json() };
};
const fatou = { firstname: ' Fatou ', lastname: '', email: ' Fatou@Yodi-Demo.test ', password: 'un-mot-de-passe' };

test('utilisateur ajouté : se connecte, travaille, mais ne gère pas les accès', async () => {
  assert.equal((await team(await cookie(ADMIN), 'POST', fatou)).status, 201);
  const stored = await databases()[0].collection('admin_members').findOne({ email: 'fatou@yodi-demo.test' });
  assert.equal(stored.firstname, 'Fatou');
  assert.ok(stored.password.startsWith('$2') && !JSON.stringify(stored).includes(fatou.password), 'mot de passe jamais enregistré en clair');
  assert.match((await signIn(admin, fatou.email, 'mauvais')).error, /Mot de passe incorrect/);
  const { session } = await signIn(admin, 'FATOU@yodi-demo.test', fatou.password);
  assert.ok(session);
  assert.equal((await fetch(`${admin.url}/dashboard`, { redirect: 'manual', headers: { cookie: session } })).status, 200);
  assert.equal((await fetch(`${admin.url}/`, { redirect: 'manual', headers: { cookie: session } })).headers.get('location'), '/dashboard');
  for (const name of Object.keys(calls).filter(name => name.startsWith('GET ') && !calls[name].preview)) assert.equal((await call(admin, name, session)).status, name === 'GET /api/team' ? 403 : 200, name);
  const initial = await snapshot();
  assert.equal((await team(session, 'POST', { ...fatou, email: 'intrus@yodi-demo.test' })).status, 403);
  assert.equal((await team(session, 'DELETE', undefined, `/${id('9')}`)).status, 403);
  assert.equal(await snapshot(), initial);
  const page = await (await fetch(`${admin.url}/dashboard/users`, { headers: { cookie: session } })).text();
  assert.match(page, /Seul le compte principal/);
});
test('utilisateur supprimé : sa session ouverte est coupée aussitôt, sans boucle', async () => {
  const session = await memberCookie();
  assert.equal((await call(admin, 'GET /api/orders', session)).status, 200);
  assert.equal((await team(await cookie(ADMIN), 'DELETE', undefined, `/${id('9')}`)).status, 200);
  for (const name of Object.keys(calls).filter(name => !calls[name].preview)) assert.equal((await call(admin, name, session)).status, 403, name);
  const page = await fetch(`${admin.url}/dashboard`, { redirect: 'manual', headers: { cookie: session } });
  assert.deepEqual([page.status, page.headers.get('location')], [307, '/']);
  assert.equal((await fetch(`${admin.url}/`, { redirect: 'manual', headers: { cookie: session } })).status, 200);
  assert.match((await signIn(admin, MEMBER, PASSWORD)).error, /incorrect/);
  assert.equal((await team(await cookie(ADMIN), 'DELETE', undefined, `/${id('9')}`)).status, 404);
  assert.equal((await team(await cookie(ADMIN), 'DELETE', undefined, '/pas-un-identifiant')).status, 404);
  // Ajoutée de nouveau, la personne doit se reconnecter : l'ancienne session reste fermée.
  assert.equal((await team(await cookie(ADMIN), 'POST', { ...fatou, email: MEMBER })).status, 201);
  assert.equal((await call(admin, 'GET /api/orders', session)).status, 403);
});
test('utilisateurs : doublons, compte principal et saisies invalides refusés', async () => {
  const owner = await cookie(ADMIN);
  const initial = await snapshot();
  for (const email of [MEMBER, MEMBER.toUpperCase(), ADMIN, ADMIN.toUpperCase()]) assert.equal((await team(owner, 'POST', { ...fatou, email })).status, 409, email);
  for (const wrong of [{ firstname: ' ' }, { email: 'pas-une-adresse' }, { email: { $ne: '' } }, { password: 'court' }, { password: ['un-mot-de-passe'] }, { password: 'é'.repeat(40) }]) assert.equal((await team(owner, 'POST', { ...fatou, ...wrong })).status, 400, JSON.stringify(wrong));
  assert.equal(await snapshot(), initial);
  const twice = await Promise.all([1, 2].map(() => team(owner, 'POST', fatou)));
  assert.deepEqual(twice.map(({ status }) => status).sort(), [201, 409]);
});
test('mot de passe d’un utilisateur : le nouveau marche, l’ancien et les sessions ouvertes sont fermés', async () => {
  const owner = await cookie(ADMIN), next = 'un-nouveau-secret';
  const { session } = await signIn(admin, MEMBER, PASSWORD);
  assert.equal((await call(admin, 'GET /api/orders', session)).status, 200);
  const initial = await snapshot();
  assert.equal((await team(session, 'PATCH', { password: next }, `/${id('9')}`)).status, 403, 'un utilisateur ne change aucun mot de passe');
  assert.equal((await team(session, 'PATCH', { email: ADMIN, password: next, currentPassword: PASSWORD })).status, 403);
  for (const password of ['court', undefined, { $ne: '' }]) assert.equal((await team(owner, 'PATCH', { password }, `/${id('9')}`)).status, 400);
  for (const path of [`/${id('8')}`, '/pas-un-identifiant']) assert.equal((await team(owner, 'PATCH', { password: next }, path)).status, 404);
  assert.equal(await snapshot(), initial);
  assert.equal((await team(owner, 'PATCH', { password: next }, `/${id('9')}`)).status, 200);
  assert.equal((await call(admin, 'GET /api/orders', session)).status, 403);
  assert.match((await signIn(admin, MEMBER, PASSWORD)).error, /Mot de passe incorrect/);
  const again = await signIn(admin, MEMBER, next);
  assert.equal((await call(admin, 'GET /api/orders', again.session)).status, 200);
  assert.ok(!(await snapshot()).includes(next), 'jamais enregistré en clair');
});
test('mot de passe d’un compte principal : exige celui de la personne connectée, et ferme ses sessions sans boucle', async () => {
  const { session } = await signIn(admin, ADMIN, PASSWORD), next = 'un-nouveau-secret';
  const initial = await snapshot();
  for (const currentPassword of ['mauvais', undefined, { $ne: '' }]) assert.equal((await team(session, 'PATCH', { email: ADMIN, password: next, currentPassword })).status, 400);
  assert.equal((await team(session, 'PATCH', { email: ADMIN, password: 'court', currentPassword: PASSWORD })).status, 400);
  // Ni un client, ni une adresse sans compte, ni une requête déguisée.
  for (const email of [CUSTOMER, 'autre@yodi-demo.test', { $ne: '' }, undefined]) assert.equal((await team(session, 'PATCH', { email, password: next, currentPassword: PASSWORD })).status, 404);
  assert.equal(await snapshot(), initial);
  assert.equal((await team(session, 'PATCH', { email: ADMIN, password: next, currentPassword: PASSWORD })).status, 200);
  assert.equal((await call(admin, 'GET /api/orders', session)).status, 403);
  const page = await fetch(`${admin.url}/dashboard`, { redirect: 'manual', headers: { cookie: session } });
  assert.deepEqual([page.status, page.headers.get('location')], [307, '/']);
  assert.equal((await fetch(`${admin.url}/`, { redirect: 'manual', headers: { cookie: session } })).status, 200);
  assert.match((await signIn(admin, ADMIN, PASSWORD)).error, /Mot de passe incorrect/);
  assert.equal((await call(admin, 'GET /api/team', (await signIn(admin, ADMIN, next)).session)).status, 200);
});
test('utilisateurs : la liste ne contient aucun mot de passe', async () => {
  const { data } = await team(await cookie(ADMIN));
  assert.deepEqual(data.owners.map(({ email }) => email), ['autre@yodi-demo.test', ADMIN]);
  assert.deepEqual(data.members.map(({ email, name }) => [email, name]), [[MEMBER, 'Moussa Démo']]);
  assert.doesNotMatch(JSON.stringify(data), /password|\$2/);
});
test('utilisateurs : aucun moyen détourné d’obtenir l’accès', async () => {
  // Une session d'utilisateur ne devient jamais compte principal, même avec son adresse.
  assert.equal((await team(await memberCookie(id('9'), ADMIN))).status, 403);
  assert.equal((await call(admin, 'GET /api/orders', await memberCookie(id('b'), ADMIN))).status, 403);
  // « autre@ » est dans ADMIN_EMAILS mais n'a pas encore de compte : un utilisateur ne doit pas pouvoir le créer.
  const claim = await fetch(`${admin.url}/api/auth/register/verify`, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie: await memberCookie() }, body: JSON.stringify({ data: { ...newUser, email: 'autre@yodi-demo.test', password: PASSWORD, code: '1234' } }) });
  assert.equal(claim.status, 403);
  assert.equal(await databases()[0].collection('users').countDocuments({ email: 'autre@yodi-demo.test' }), 0);
  // L'adresse seule ne suffit pas : il faut la session ouverte avec le mot de passe de l'utilisateur.
  assert.equal((await call(admin, 'GET /api/orders', await cookie(MEMBER))).status, 403);
  // Sans ADMIN_EMAILS, les utilisateurs ajoutés sont fermés eux aussi.
  assert.equal((await call(closed, 'GET /api/orders', await memberCookie())).status, 403);
  assert.match((await signIn(closed, MEMBER, PASSWORD)).error, /pas autorisé/);
});
