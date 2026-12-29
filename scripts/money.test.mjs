import test from 'node:test';
import assert from 'node:assert/strict';
import { discountedPrice, formatMoney, formatOldOrderTotal, isRate, oldOrderTotalFcfa } from '../lib/money.ts';
import { age, plural } from '../lib/plural.ts';

const plain = text => text.replace(/[\u202f\u00a0]/g, ' ');
const usd = { total: 64.49, selectedCurrency: 'USD', valueCurrency: 562.33 };

test('bug du 29/12 : une commande de 64,49 USD ne s’affiche jamais « 36264.66 USD »', () => {
  assert.equal(Math.round(oldOrderTotalFcfa(usd)), 36265);
  assert.equal(plain(formatOldOrderTotal(usd, 'USD', 562.33)), '64,49 USD');
  assert.equal(plain(formatOldOrderTotal(usd, 'XOF', 562.33)), '36 265 FCFA');
});
test('le taux d’une ancienne commande est figé, même si le taux du jour change', () => {
  assert.equal(plain(formatOldOrderTotal(usd, 'USD', 700)), '64,49 USD');
  assert.equal(plain(formatOldOrderTotal(usd, 'XOF', 700)), '36 265 FCFA');
});
test('commande en FCFA : jamais multipliée, convertie au taux du jour', () => {
  for (const selectedCurrency of ['XOF', 'FCFA', undefined]) {
    const order = { total: 11246.6, selectedCurrency, valueCurrency: 1 };
    assert.equal(oldOrderTotalFcfa(order), 11246.6);
    assert.equal(plain(formatOldOrderTotal(order, 'XOF', 562.33)), '11 247 FCFA');
    assert.equal(plain(formatOldOrderTotal(order, 'USD', 562.33)), '20,00 USD');
  }
});
test('additionner des commandes de devises différentes donne un total en FCFA', () => {
  const total = [usd, { total: 10000, selectedCurrency: 'XOF', valueCurrency: 1 }].reduce((sum, order) => sum + oldOrderTotalFcfa(order), 0);
  assert.equal(plain(formatMoney(total)), '46 265 FCFA');
});
test('sans taux valable : des FCFA, jamais un faux montant en USD', () => {
  for (const rate of [undefined, null, 0, -1, NaN, Infinity]) assert.equal(plain(formatMoney(36265, 'USD', rate)), '36 265 FCFA');
  assert.equal(plain(formatOldOrderTotal({ total: 64.49, selectedCurrency: 'USD' }, 'XOF', 562.33)), '64,49 USD');
  assert.equal(isRate('562'), false);
});
test('remise et pluriels', () => {
  assert.equal(discountedPrice(8000, 15), 6800);
  assert.deepEqual([0, 1, 2].map(count => plural(count, 'commande')), ['0 commande', '1 commande', '2 commandes']);
  assert.equal(plural(1, 'livrée et payée', 'livrées et payées'), '1 livrée et payée');
  const now = new Date('2026-12-29T12:00:00Z');
  assert.deepEqual(['2026-12-29T11:59:50Z', '2026-12-29T11:15:00Z', '2026-12-29T03:00:00Z', '2026-12-28T10:00:00Z', '2026-12-20T10:00:00Z'].map(date => age(date, now)), ['à l’instant', 'il y a 45 min', 'il y a 9 h', 'il y a 1 jour', 'il y a 9 jours']);
});
