'use strict';

const assert = require('node:assert');
const U = require('../js/utils.js');

assert.strictEqual(U.giorniAllaData('2026-01-10', '2026-01-01'), 9);
assert.strictEqual(U.giorniAllaData('2025-12-31', '2026-01-01'), -1);
assert.strictEqual(U.giorniAllaData('2026-01-01', '2026-01-01'), 0);

assert.strictEqual(U.formatData('2026-03-05'), '05/03/2026');
assert.strictEqual(U.formatData(''), '');

assert.ok(Math.abs(U.consumoMedio(50, 10000, 10500) - 10) < 1e-9);
assert.strictEqual(U.consumoMedio(50, 10500, 10000), null);
assert.strictEqual(U.consumoMedio(0, 10000, 10500), null);

assert.ok(Math.abs(U.costoAlLitro(90, 50) - 1.8) < 1e-9);
assert.strictEqual(U.costoAlLitro(90, 0), null);

assert.ok(Math.abs(U.costoPerKm(10, 1.8) - 0.18) < 1e-9);
assert.strictEqual(U.costoPerKm(0, 1.8), null);

const rifornimenti = [
  { data: '2026-01-01', km: 10000, litri: 40 },
  { data: '2026-01-15', km: 10500, litri: 50 },
  { data: '2026-02-01', km: 11000, litri: 45 },
];
assert.ok(Math.abs(U.mediaConsumi(rifornimenti) - 9.5) < 1e-9);
assert.strictEqual(U.mediaConsumi([rifornimenti[0]]), null);
assert.strictEqual(U.mediaConsumi([]), null);

const scadenze = [
  { id: '1', data: '2025-12-01' },
  { id: '2', data: '2026-01-20' },
  { id: '3', data: '2026-06-01' },
];
assert.deepStrictEqual(U.scadenzeInScadenza(scadenze, '2026-01-01', 30).map(function (s) { return s.id; }), ['1', '2']);
assert.deepStrictEqual(U.scadenzeInScadenza(scadenze, '2026-01-01', 0).map(function (s) { return s.id; }), ['1']);
assert.strictEqual(U.statoScadenza('2025-12-01', '2026-01-01').stato, 'scaduta');
assert.strictEqual(U.statoScadenza('2026-01-20', '2026-01-01').stato, 'scadente');
assert.strictEqual(U.statoScadenza('2026-01-01', '2026-01-01').stato, 'scadente');
assert.strictEqual(U.statoScadenza('2026-06-01', '2026-01-01').stato, 'ok');

assert.strictEqual(U.escapeHtml('<b>"x"</b>'), '&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
assert.strictEqual(U.escapeHtml(null), '');
assert.strictEqual(U.csvEscape('a,b'), '"a,b"');
assert.strictEqual(U.csvEscape('abc'), 'abc');
assert.strictEqual(U.csvEscape('he said "hi"'), '"he said ""hi"""');
assert.strictEqual(U.csvEscape('a;b'), '"a;b"');

assert.ok(U.formatEuro(1234.5).indexOf('1.234,50') !== -1);

console.log('Tutti i test di utils sono passati.');
