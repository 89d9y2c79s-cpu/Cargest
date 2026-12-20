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

let st = U.statoProssimaManutenzione({ prossimaData: '2025-12-01' }, null, '2026-01-01');
assert.strictEqual(st.stato, 'scaduta');
assert.strictEqual(st.giorni, -31);

st = U.statoProssimaManutenzione({ prossimaData: '2026-01-20' }, null, '2026-01-01');
assert.strictEqual(st.stato, 'scadente');
assert.strictEqual(st.giorni, 19);

st = U.statoProssimaManutenzione({ prossimaData: '2026-06-01' }, null, '2026-01-01');
assert.strictEqual(st.stato, 'ok');

st = U.statoProssimaManutenzione({}, null, '2026-01-01');
assert.strictEqual(st.stato, 'nessuna');

st = U.statoProssimaManutenzione({ prossimoKm: 11000 }, 10500, '2026-01-01');
assert.strictEqual(st.stato, 'scadente');
assert.strictEqual(st.deltaKm, 500);

st = U.statoProssimaManutenzione({ prossimoKm: 10000 }, 10500, '2026-01-01');
assert.strictEqual(st.stato, 'scaduta');
assert.strictEqual(st.deltaKm, -500);

st = U.statoProssimaManutenzione({ prossimoKm: 13000 }, 10500, '2026-01-01');
assert.strictEqual(st.stato, 'ok');

st = U.statoProssimaManutenzione({ prossimoKm: 11000 }, null, '2026-01-01');
assert.strictEqual(st.stato, 'nessuna');

st = U.statoProssimaManutenzione({ prossimoKm: 11000 }, 0, '2026-01-01');
assert.strictEqual(st.stato, 'nessuna');

st = U.statoProssimaManutenzione({ prossimaData: '2026-12-01', prossimoKm: 10000 }, 10500, '2026-01-01');
assert.strictEqual(st.stato, 'scaduta');

st = U.statoProssimaManutenzione({ prossimaData: '2026-02-15' }, null, '2026-01-01', 60, 1000);
assert.strictEqual(st.stato, 'scadente');
st = U.statoProssimaManutenzione({ prossimaData: '2026-02-15' }, null, '2026-01-01', 30, 1000);
assert.strictEqual(st.stato, 'ok');

const manutenzioniTest = [
  { id: 'a', mezzoId: 'm1', prossimaData: '2025-12-01' },
  { id: 'b', mezzoId: 'm1', prossimoKm: 11000 },
  { id: 'c', mezzoId: 'm2', prossimaData: '2026-06-01' },
  { id: 'd', mezzoId: 'm2' },
  { id: 'e', mezzoId: 'm2', prossimoKm: 44000 },
];
const kmMap = { m1: 10500, m2: 45000 };
assert.deepStrictEqual(
  U.manutenzioniInScadenza(manutenzioniTest, kmMap, '2026-01-01', 30, 1000).map(function (m) { return m.id; }),
  ['a', 'e', 'b']
);
assert.deepStrictEqual(U.manutenzioniInScadenza([], kmMap, '2026-01-01'), []);

assert.strictEqual(U.escapeHtml('<b>"x"</b>'), '&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
assert.strictEqual(U.escapeHtml(null), '');
assert.strictEqual(U.csvEscape('a,b'), '"a,b"');
assert.strictEqual(U.csvEscape('abc'), 'abc');
assert.strictEqual(U.csvEscape('he said "hi"'), '"he said ""hi"""');
assert.strictEqual(U.csvEscape('a;b'), '"a;b"');

assert.ok(U.formatEuro(1234.5).indexOf('1.234,50') !== -1);

const mesi = U.speseUltimiMesi([
  { data: '2026-12-05', importo: 100 },
  { data: '2026-10-15', importo: 50 },
  { data: '2026-01-10', importo: 999 },
], '2026-12-20', 6);
assert.strictEqual(mesi.length, 6);
assert.deepStrictEqual(mesi.map(function (m) { return m.label; }), ['lug', 'ago', 'set', 'ott', 'nov', 'dic']);
assert.strictEqual(mesi[5].totale, 100);
assert.strictEqual(mesi[5].corrente, true);
assert.strictEqual(mesi[3].totale, 50);
assert.strictEqual(mesi[0].totale, 0);
assert.strictEqual(mesi[0].corrente, false);

const perMezzo = U.totaleSpesePerMezzo([
  { mezzoId: 'm1', importo: 100 },
  { mezzoId: 'm2', importo: 200 },
  { mezzoId: 'm1', importo: 50 },
], [{ id: 'm1', targa: 'AA111AA' }, { id: 'm2', targa: 'BB222BB' }]);
assert.deepStrictEqual(perMezzo.map(function (x) { return x.targa; }), ['BB222BB', 'AA111AA']);
assert.strictEqual(perMezzo[0].totale, 200);
assert.strictEqual(perMezzo[1].totale, 150);
assert.deepStrictEqual(U.totaleSpesePerMezzo([], []), []);

const rifornimentiMezzi = [
  { mezzoId: 'm1', data: '2026-01-01', km: 10000, litri: 40 },
  { mezzoId: 'm1', data: '2026-01-15', km: 10500, litri: 50 },
  { mezzoId: 'm1', data: '2026-02-01', km: 11000, litri: 45 },
  { mezzoId: 'm2', data: '2026-01-05', km: 5000, litri: 30 },
];
const mezziTest = [{ id: 'm1', targa: 'AA111AA' }, { id: 'm2', targa: 'BB222BB' }];
const consumi = U.consumiPerMezzo(rifornimentiMezzi, mezziTest);
assert.strictEqual(consumi.length, 1);
assert.strictEqual(consumi[0].targa, 'AA111AA');
assert.ok(Math.abs(consumi[0].consumo - 9.5) < 1e-9);

console.log('Tutti i test di utils sono passati.');
