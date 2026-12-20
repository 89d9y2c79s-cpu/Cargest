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
    statoProssimaManutenzione: statoProssimaManutenzione,
    manutenzioniInScadenza: manutenzioniInScadenza,
    escapeHtml: escapeHtml,
    csvEscape: csvEscape,
    uid: uid,
  };
});
