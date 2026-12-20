(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.CargestUtils = api;
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  function todayISO(now) {
    const d = now ? new Date(now) : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const g = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + g;
  }

  function parseISODate(s) {
    const p = String(s).split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }

  function giorniAllaData(dataStr, oggiStr) {
    const a = parseISODate(dataStr);
    const b = parseISODate(oggiStr || todayISO());
    return Math.round((a - b) / 86400000);
  }

  function formatData(iso) {
    if (!iso) return '';
    const p = String(iso).split('-');
    if (p.length !== 3) return String(iso);
    return p[2] + '/' + p[1] + '/' + p[0];
  }

  function formatEuro(n) {
    const num = Number(n);
    if (!isFinite(num)) return '';
    const parts = Math.abs(num).toFixed(2).split('.');
    const intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (num < 0 ? '-' : '') + intPart + ',' + parts[1] + ' €';
  }

  function consumoMedio(litri, kmPrecedente, kmUltimo) {
    const l = Number(litri);
    const kp = Number(kmPrecedente);
    const ku = Number(kmUltimo);
    if (!(l > 0) || !(ku > kp)) return null;
    return (l / (ku - kp)) * 100;
  }

  function costoAlLitro(importo, litri) {
    const i = Number(importo);
    const l = Number(litri);
    if (!(l > 0) || !isFinite(i)) return null;
    return i / l;
  }

  function costoPerKm(consumo, prezzoAlLitro) {
    const c = Number(consumo);
    const p = Number(prezzoAlLitro);
    if (!isFinite(c) || !isFinite(p) || !(c > 0) || p < 0) return null;
    return (c * p) / 100;
  }

  function mediaConsumi(rifornimenti) {
    const ord = (rifornimenti || [])
      .filter(function (r) { return r && Number(r.km) > 0; })
      .slice()
      .sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; });
    let litri = 0;
    let km = 0;
    for (let i = 1; i < ord.length; i++) {
      const delta = Number(ord[i].km) - Number(ord[i - 1].km);
      const l = Number(ord[i].litri);
      if (delta > 0 && l > 0) {
        km += delta;
        litri += l;
      }
    }
    if (km <= 0 || litri <= 0) return null;
    return (litri / km) * 100;
  }

  function statoProssimaManutenzione(m, kmAttuali, oggiStr, entroGiorni, entroKm) {
    const gg = entroGiorni == null ? 30 : entroGiorni;
    const kmLim = entroKm == null ? 1000 : entroKm;
    const giorni = m && m.prossimaData ? giorniAllaData(m.prossimaData, oggiStr) : null;
    let deltaKm = null;
    if (m && m.prossimoKm != null && kmAttuali != null && isFinite(Number(kmAttuali)) && Number(kmAttuali) > 0) {
      deltaKm = Number(m.prossimoKm) - Number(kmAttuali);
    }
    let stato = 'nessuna';
    if ((giorni != null && giorni < 0) || (deltaKm != null && deltaKm <= 0)) {
      stato = 'scaduta';
    } else if ((giorni != null && giorni <= gg) || (deltaKm != null && deltaKm <= kmLim)) {
      stato = 'scadente';
    } else if (giorni != null || deltaKm != null) {
      stato = 'ok';
    }
    return { stato: stato, giorni: giorni, deltaKm: deltaKm };
  }

  function urgency(m, kmPerMezzo, oggiStr, gg, kmLim) {
    const st = statoProssimaManutenzione(m, kmPerMezzo ? kmPerMezzo[m.mezzoId] : null, oggiStr, gg, kmLim);
    return {
      rank: st.stato === 'scaduta' ? 0 : st.stato === 'scadente' ? 1 : 2,
      giorni: st.giorni == null ? Infinity : st.giorni,
      deltaKm: st.deltaKm == null ? Infinity : st.deltaKm,
    };
  }

  function manutenzioniInScadenza(manutenzioni, kmPerMezzo, oggiStr, entroGiorni, entroKm) {
    const gg = entroGiorni == null ? 30 : entroGiorni;
    const kmLim = entroKm == null ? 1000 : entroKm;
    return (manutenzioni || [])
      .filter(function (m) {
        const st = statoProssimaManutenzione(m, kmPerMezzo ? kmPerMezzo[m.mezzoId] : null, oggiStr, gg, kmLim);
        return st.stato === 'scaduta' || st.stato === 'scadente';
      })
      .sort(function (a, b) {
        const ua = urgency(a, kmPerMezzo, oggiStr, gg, kmLim);
        const ub = urgency(b, kmPerMezzo, oggiStr, gg, kmLim);
        if (ua.rank !== ub.rank) return ua.rank - ub.rank;
        if (ua.giorni !== ub.giorni) return ua.giorni - ub.giorni;
        return ua.deltaKm - ub.deltaKm;
      });
  }

  function meseLabel(chiave) {
    const names = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
    const p = String(chiave).split('-');
    return names[Number(p[1]) - 1] || chiave;
  }

  function speseUltimiMesi(spese, oggiStr, nMesi) {
    const n = nMesi || 6;
    const parts = String(oggiStr).split('-').map(Number);
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(parts[0], parts[1] - 1 - i, 1);
      const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      out.push({ chiave: key, label: meseLabel(key), totale: 0, corrente: i === 0 });
    }
    const byKey = {};
    out.forEach(function (o) { byKey[o.chiave] = o; });
    (spese || []).forEach(function (s) {
      const key = String(s.data || '').slice(0, 7);
      if (byKey[key]) byKey[key].totale += Number(s.importo || 0);
    });
    return out;
  }

  function totaleSpesePerMezzo(spese, mezzi) {
    const targa = {};
    (mezzi || []).forEach(function (m) { targa[m.id] = m.targa; });
    const totals = {};
    (spese || []).forEach(function (s) {
      totals[s.mezzoId] = (totals[s.mezzoId] || 0) + Number(s.importo || 0);
    });
    return Object.keys(totals).map(function (id) {
      return { mezzoId: id, targa: targa[id] || '?', totale: totals[id] };
    }).sort(function (a, b) { return b.totale - a.totale; });
  }

  function consumiPerMezzo(rifornimenti, mezzi) {
    const targa = {};
    (mezzi || []).forEach(function (m) { targa[m.id] = m.targa; });
    const perMezzo = {};
    (rifornimenti || []).forEach(function (r) {
      if (!perMezzo[r.mezzoId]) perMezzo[r.mezzoId] = [];
      perMezzo[r.mezzoId].push(r);
    });
    return Object.keys(perMezzo).map(function (id) {
      const c = mediaConsumi(perMezzo[id]);
      return c == null ? null : { mezzoId: id, targa: targa[id] || '?', consumo: c };
    }).filter(Boolean).sort(function (a, b) { return a.consumo - b.consumo; });
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function csvEscape(v) {
    const s = String(v == null ? '' : v);
    return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  return {
    todayISO: todayISO,
    parseISODate: parseISODate,
    giorniAllaData: giorniAllaData,
    formatData: formatData,
    formatEuro: formatEuro,
    consumoMedio: consumoMedio,
    costoAlLitro: costoAlLitro,
    costoPerKm: costoPerKm,
    mediaConsumi: mediaConsumi,
    meseLabel: meseLabel,
    speseUltimiMesi: speseUltimiMesi,
    totaleSpesePerMezzo: totaleSpesePerMezzo,
    consumiPerMezzo: consumiPerMezzo,
    statoProssimaManutenzione: statoProssimaManutenzione,
    manutenzioniInScadenza: manutenzioniInScadenza,
    escapeHtml: escapeHtml,
    csvEscape: csvEscape,
    uid: uid,
  };
});
