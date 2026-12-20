(function () {
  'use strict';

  const U = window.CargestUtils;
  const DB = window.CargestDB;

  const CATALOGO = {
    Ordinaria: ['Tagliando', 'Filtro aria', 'Filtro abitacolo', 'Candele', 'Pastiglie freno', 'Dischi freno', 'Cinghia di distribuzione', 'Liquido freni', 'Batteria', 'Pneumatici', 'Altro'],
    Straordinaria: ['Frizione', 'Ammortizzatori', 'Turbo', 'Alternatore', 'Cambio', 'Motore', 'Climatizzazione', 'Impianto elettrico', 'Altro'],
    Adempimenti: ['Bollo', 'Assicurazione', 'Revisione', 'Altro'],
  };
  const CATEGORIE = ['Ordinaria', 'Straordinaria', 'Adempimenti'];
  const ALIMENTAZIONI = ['Benzina', 'Diesel', 'GPL', 'Metano', 'Elettrico', 'Ibrido', 'Altro'];
  const CATEGORIE_SPESA = ['Manutenzione', 'Gomme/pneumatici', 'Pedaggi', 'Assicurazione', 'Bollo/tasse', 'Altro'];

  let pageData = { manutenzioni: [] };

  const ICONS = {
    car: '<path d="M3 16v-4l2-5h14l2 5v4"/><path d="M3 16h18"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/><path d="M5 11h14"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    fuel: '<path d="M3 22V4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v18"/><path d="M3 10h10"/><path d="M13 6h4a2 2 0 0 1 2 2v9a2 2 0 0 0 4 0v-7l-3-3"/>',
    euro: '<path d="M18.5 7a7 7 0 1 0 0 10"/><path d="M4 10h9"/><path d="M4 14h9"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    edit: '<path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    note: '<path d="M4 4h16v12l-4 4H4z"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="13" y2="13"/>',
  };

  function icon(name, extraClass) {
    return '<svg class="ic' + (extraClass ? ' ' + extraClass : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  function esc(s) { return U.escapeHtml(s); }
  function $(sel) { return document.querySelector(sel); }

  function formatNumber(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', localStorage.getItem('cargest-theme') || 'light');
  }

  function options(list, selected) {
    return list.map(function (o) {
      return '<option value="' + esc(o) + '"' + (o === selected ? ' selected' : '') + '>' + esc(o) + '</option>';
    }).join('');
  }

  function byDataAsc(a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; }
  function byDataDesc(a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; }
  function byTarga(a, b) { return (a.targa || '') < (b.targa || '') ? -1 : 1; }

  function go(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  function mezzoIcon(extraClass) {
    return '<img src="./icons/icon-192.png" class="mezzo-icon' + (extraClass ? ' ' + extraClass : '') + '" alt="">';
  }

  function badgeManutenzione(m, kmAttuali, oggi) {
    const st = U.statoProssimaManutenzione(m, kmAttuali, oggi);
    if (st.stato === 'scaduta') {
      if (st.giorni != null && st.giorni < 0) {
        return '<span class="badge badge-danger">Scaduta da ' + Math.abs(st.giorni) + ' gg</span>';
      }
      if (st.deltaKm != null && st.deltaKm <= 0) {
        return '<span class="badge badge-danger">Scaduta di ' + Math.abs(st.deltaKm) + ' km</span>';
      }
      return '<span class="badge badge-danger">Scaduta</span>';
    }
    if (st.stato === 'scadente') {
      if (st.giorni != null && st.giorni <= 30) {
        return '<span class="badge badge-warn">' + (st.giorni === 0 ? 'Scade oggi' : 'Tra ' + st.giorni + ' gg') + '</span>';
      }
      if (st.deltaKm != null) {
        return '<span class="badge badge-warn">Tra ' + st.deltaKm + ' km</span>';
      }
      return '<span class="badge badge-warn">In scadenza</span>';
    }
    return '';
  }

  function badgePerMezzo(manutenzioni, mezzo, oggi) {
    let worst = '';
    manutenzioni.forEach(function (x) {
      if (x.mezzoId !== mezzo.id) return;
      const st = U.statoProssimaManutenzione(x, mezzo.km, oggi);
      if (st.stato === 'scaduta') worst = 'scaduta';
      else if (st.stato === 'scadente' && worst !== 'scaduta') worst = 'scadente';
    });
    if (worst === 'scaduta') return '<span class="badge badge-danger">Manutenzione scaduta</span>';
    if (worst === 'scadente') return '<span class="badge badge-warn">In scadenza</span>';
    return '';
  }

  function descrizioneProssima(m) {
    const parts = [];
    if (m.prossimaData) parts.push(U.formatData(m.prossimaData));
    if (m.prossimoKm != null) parts.push('a ' + formatNumber(m.prossimoKm) + ' km');
    return parts.length ? parts.join(' · ') : 'Senza data/km di prossimo intervento';
  }

  function delButton(store, id, mezzoId) {
    return '<button class="btn btn-icon btn-danger" data-action="del" data-store="' + store +
      '" data-id="' + esc(id) + '" data-mezzo="' + esc(mezzoId || '') + '" aria-label="Elimina">' + icon('trash') + '</button>';
  }

  function statCard(value, label, variant) {
    return '<div class="stat stat-' + (variant || 'blue') + '"><div class="stat-value">' + esc(value) + '</div>' +
      '<div class="stat-label">' + esc(label) + '</div></div>';
  }

  const DONUT_COLORS = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4'];

  function graphSpeseMesi(spese, oggi) {
    const data = U.speseUltimiMesi(spese, oggi, 6);
    const max = Math.max.apply(null, data.map(function (d) { return d.totale; }).concat([1]));
    const base = 118;
    const barW = 30;
    const gap = 300 / data.length;
    let svg = '<svg viewBox="0 0 320 150" class="chart" role="img" aria-label="Spese degli ultimi 6 mesi">';
    data.forEach(function (d, i) {
      const x = 10 + i * gap + (gap - barW) / 2;
      const h = d.totale > 0 ? Math.max(4, (d.totale / max) * 80) : 2;
      const y = base - h;
      const color = d.corrente ? '#2563eb' : '#93b4f5';
      svg += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW + '" height="' + h.toFixed(1) + '" rx="5" fill="' + color + '"></rect>';
      if (d.totale > 0) {
        svg += '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (y - 5).toFixed(1) + '" text-anchor="middle" class="chart-val">' + Math.round(d.totale) + ' €</text>';
      }
      svg += '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (base + 16) + '" text-anchor="middle" class="chart-lbl' + (d.corrente ? ' chart-lbl-curr' : '') + '">' + d.label + '</text>';
    });
    svg += '<line x1="10" y1="' + base + '" x2="310" y2="' + base + '" stroke="var(--border)" stroke-width="1"></line></svg>';
    return svg;
  }

  function graphDonut(items) {
    const totale = items.reduce(function (a, x) { return a + x.totale; }, 0);
    let offset = 0;
    let circles = '';
    let legend = '';
    items.forEach(function (it, i) {
      const color = DONUT_COLORS[i % DONUT_COLORS.length];
      const pct = (it.totale / totale) * 100;
      circles += '<circle cx="21" cy="21" r="15.9155" fill="none" stroke="' + color + '" stroke-width="7" stroke-dasharray="' + pct.toFixed(2) + ' ' + (100 - pct).toFixed(2) + '" stroke-dashoffset="' + (25 - offset).toFixed(2) + '"></circle>';
      offset += pct;
      legend += '<div class="legend-row"><span class="legend-dot" style="background:' + color + '"></span>' +
        '<span class="grow">' + esc(it.targa) + '</span><span class="muted">' + Math.round(pct) + '%</span>' +
        '<strong>' + U.formatEuro(it.totale) + '</strong></div>';
    });
    return '<div class="donut-wrap"><svg viewBox="0 0 42 42" class="donut">' + circles +
      '<text x="21" y="20" text-anchor="middle" class="donut-total">' + Math.round(totale) + ' €</text>' +
      '<text x="21" y="25" text-anchor="middle" class="donut-lbl">totale</text></svg>' +
      '<div class="legend">' + legend + '</div></div>';
  }

  function graphConsumi(items) {
    const max = Math.max.apply(null, items.map(function (x) { return x.consumo; }).concat([1]));
    return '<div class="bars">' + items.map(function (it) {
      const pct = Math.max(4, (it.consumo / max) * 100);
      return '<div class="bar-row"><span class="bar-label">' + esc(it.targa) + '</span>' +
        '<span class="bar-track"><span class="bar-fill" style="width:' + pct.toFixed(1) + '%"></span></span>' +
        '<strong class="bar-val">' + it.consumo.toFixed(1) + ' l/100 km</strong></div>';
    }).join('') + '</div>';
  }

  function formMezzo(mezzo) {
    const m = mezzo || {};
    return '<form data-kind="mezzo" class="card form hidden" id="form-mezzo">' +
      (m.id ? '<input type="hidden" name="id" value="' + esc(m.id) + '">' : '') +
      '<h3>' + (m.id ? 'Modifica mezzo' : 'Nuovo mezzo') + '</h3>' +
      '<label class="field"><span>Targa *</span><input name="targa" required value="' + esc(m.targa || '') + '" placeholder="AB123CD"></label>' +
      '<div class="grid2">' +
      '<label class="field"><span>Marca</span><input name="marca" value="' + esc(m.marca || '') + '" placeholder="Fiat"></label>' +
      '<label class="field"><span>Modello</span><input name="modello" value="' + esc(m.modello || '') + '" placeholder="Ducato"></label>' +
      '</div>' +
      '<div class="grid2">' +
      '<label class="field"><span>Anno</span><input name="anno" type="number" min="1950" max="2100" value="' + esc(m.anno || '') + '"></label>' +
      '<label class="field"><span>Alimentazione</span><select name="alimentazione">' + options(ALIMENTAZIONI, m.alimentazione) + '</select></label>' +
      '</div>' +
      '<label class="field"><span>Chilometri attuali</span><input name="km" type="number" min="0" step="1" value="' + esc(m.km || '') + '"></label>' +
      '<label class="field"><span>Note</span><textarea name="note" rows="2">' + esc(m.note || '') + '</textarea></label>' +
      '<button class="btn btn-primary" type="submit">Salva mezzo</button>' +
      '</form>';
  }

  function formKm(mezzo) {
    return '<form data-kind="km" class="form hidden" id="form-km">' +
      '<input type="hidden" name="id" value="' + esc(mezzo.id) + '">' +
      '<label class="field"><span>Nuovi chilometri attuali</span>' +
      '<input type="number" name="km" min="0" step="1" required value="' + esc(mezzo.km || '') + '"></label>' +
      '<button class="btn btn-primary" type="submit">Salva km</button></form>';
  }

  function formManutenzione(mezzoId) {
    return '<form data-kind="manutenzione" class="form hidden" id="form-manutenzione">' +
      '<input type="hidden" name="id" value="">' +
      '<input type="hidden" name="mezzoId" value="' + esc(mezzoId) + '">' +
      '<h4>Registra manutenzione</h4>' +
      '<div class="grid2">' +
      '<label class="field"><span>Categoria *</span><select name="categoria">' + options(CATEGORIE) + '</select></label>' +
      '<label class="field"><span>Tipo *</span><select name="tipo">' + options(CATALOGO.Ordinaria) + '</select></label>' +
      '</div>' +
      '<div class="grid2">' +
      '<label class="field"><span>Data intervento</span><input type="date" name="dataIntervento"></label>' +
      '<label class="field"><span>Km intervento</span><input type="number" name="kmIntervento" min="0" step="1"></label>' +
      '</div>' +
      '<div class="grid2">' +
      '<label class="field"><span>Prossima data</span><input type="date" name="prossimaData"></label>' +
      '<label class="field"><span>Prossimi km</span><input type="number" name="prossimoKm" min="0" step="1"></label>' +
      '</div>' +
      '<p class="muted small">Indicare data o km di prossimo intervento attiva gli avvisi in home.</p>' +
      '<label class="field"><span>Importo (€)</span><input type="number" name="importo" min="0" step="0.01"></label>' +
      '<label class="field"><span>Note</span><input name="note"></label>' +
      '<button class="btn btn-primary" type="submit">Salva manutenzione</button></form>';
  }

  function popolaTipi(categoria, selected) {
    const sel = document.querySelector('#form-manutenzione [name=tipo]');
    if (sel) sel.innerHTML = options(CATALOGO[categoria] || CATALOGO.Ordinaria, selected);
  }

  function resetFormManutenzione() {
    const form = document.getElementById('form-manutenzione');
    if (!form) return;
    form.reset();
    form.querySelector('[name=id]').value = '';
    form.querySelector('h4').textContent = 'Registra manutenzione';
    popolaTipi(form.querySelector('[name=categoria]').value, null);
  }

  function manutenzioniList(manutenzioni, mezzo, oggi) {
    if (!manutenzioni.length) return '<p class="muted">Nessuna manutenzione registrata.</p>';
    const ord = manutenzioni.slice().sort(function (a, b) {
      const ka = a.dataIntervento || a.prossimaData || '';
      const kb = b.dataIntervento || b.prossimaData || '';
      return ka < kb ? 1 : ka > kb ? -1 : 0;
    });
    return '<div class="list">' + ord.map(function (m) {
      const righe = [];
      if (m.dataIntervento) {
        righe.push('Fatto il ' + U.formatData(m.dataIntervento) +
          (m.kmIntervento != null ? ' a ' + formatNumber(m.kmIntervento) + ' km' : ''));
      } else {
        righe.push('Intervento non datato');
      }
      if (m.prossimaData || m.prossimoKm != null) {
        righe.push('Prossima: ' + descrizioneProssima(m));
      }
      let infoKm = '';
      if (m.prossimoKm != null) {
        if (m.kmIntervento != null && Number(m.prossimoKm) > Number(m.kmIntervento)) {
          infoKm = 'Intervallo previsto: ' + formatNumber(Number(m.prossimoKm) - Number(m.kmIntervento)) + ' km';
        }
        if (mezzo.km != null && Number(mezzo.km) > 0) {
          infoKm += (infoKm ? ' · ' : '') + 'Km attuali: ' + formatNumber(mezzo.km) + ' km';
        }
      }
      return '<div class="row"><div>' +
        '<span class="badge badge-cat">' + esc(m.categoria || 'Ordinaria') + '</span> <strong>' + esc(m.tipo) + '</strong>' +
        '<div class="muted small">' + esc(righe.join(' · ')) + '</div>' +
        (infoKm ? '<div class="muted small">' + esc(infoKm) + '</div>' : '') +
        (m.importo != null ? '<div class="small">' + U.formatEuro(m.importo) + '</div>' : '') +
        (m.note ? '<div class="muted small">' + icon('note') + ' ' + esc(m.note) + '</div>' : '') +
        '</div><div class="col gap end">' + badgeManutenzione(m, mezzo.km, oggi) +
        '<div class="row gap">' +
        '<button class="btn btn-icon" data-action="edit-manutenzione" data-id="' + esc(m.id) + '" aria-label="Modifica">' + icon('edit') + '</button>' +
        delButton('manutenzioni', m.id, mezzo.id) +
        '</div></div></div>';
    }).join('') + '</div>';
  }

  async function viewHome() {
    const results = await Promise.all([DB.getAll('mezzi'), DB.getAll('manutenzioni'), DB.getAll('spese'), DB.getAll('rifornimenti')]);
    const mezzi = results[0].slice().sort(byTarga);
    const manutenzioni = results[1];
    const spese = results[2];
    const rifornimenti = results[3];
    const oggi = U.todayISO();
    const kmPerMezzo = {};
    mezzi.forEach(function (m) { kmPerMezzo[m.id] = m.km; });
    const targaDi = function (id) {
      const m = mezzi.find(function (x) { return x.id === id; });
      return m ? m.targa : '?';
    };
    const inScadenza = U.manutenzioniInScadenza(manutenzioni, kmPerMezzo, oggi, 30, 1000);
    const mese = oggi.slice(0, 7);
    const speseMese = spese.filter(function (s) { return (s.data || '').slice(0, 7) === mese; })
      .reduce(function (a, s) { return a + Number(s.importo || 0); }, 0);
    const ultimeSpese = spese.slice().sort(byDataDesc).slice(0, 4);
    const lastExport = localStorage.getItem('cargest-last-export');
    const giorniDaExport = lastExport ? U.giorniAllaData(oggi, lastExport) : 9999;

    let html = '<header class="hero">' + icon('car', 'hero-ic') +
      '<div><h1>Cargest</h1><p>Il tuo gestionale veicoli, offline e privato.</p></div></header>';
    if (giorniDaExport > 7) {
      html += '<div class="banner">' + icon('database') + ' Ricorda di fare un <a href="#/impostazioni">backup JSON</a>: ' +
        "passano più di 7 giorni dall'ultimo export.</div>";
    }
    html += '<section class="stats">' +
      statCard(mezzi.length, 'Mezzi', 'blue') +
      statCard(inScadenza.length, 'Manut. in scadenza', 'amber') +
      statCard(U.formatEuro(speseMese), 'Spese del mese', 'green') +
      '</section>';

    const speseMezzi = U.totaleSpesePerMezzo(spese, mezzi);
    const consumiMezzi = U.consumiPerMezzo(rifornimenti, mezzi);
    if (spese.length) {
      html += '<h2>Spese: ultimi 6 mesi</h2><div class="card">' + graphSpeseMesi(spese, oggi) + '</div>';
    }
    if (speseMezzi.length) {
      html += '<h2>Spese per mezzo</h2><div class="card">' + graphDonut(speseMezzi) + '</div>';
    }
    if (consumiMezzi.length) {
      html += '<h2>Consumo medio per mezzo</h2><div class="card">' + graphConsumi(consumiMezzi) + '</div>';
    }

    html += '<h2>I tuoi mezzi</h2>';
    if (!mezzi.length) {
      html += '<p class="muted">Nessun mezzo. <a href="#/mezzi">Aggiungi il primo</a>.</p>';
    } else {
      html += '<div class="list">' + mezzi.map(function (m) {
        return '<a class="card mezzo-row" href="#/mezzo/' + esc(m.id) + '">' +
          mezzoIcon() +
          '<div class="grow"><strong class="targa">' + esc(m.targa) + '</strong>' +
          '<div class="muted small">' + esc([m.marca, m.modello].filter(Boolean).join(' ')) +
          (m.km ? ' · ' + formatNumber(m.km) + ' km' : '') + '</div></div>' +
          badgePerMezzo(manutenzioni, m, oggi) + '</a>';
      }).join('') + '</div>';
    }

    html += '<h2>Manutenzioni in scadenza</h2>';
    if (!inScadenza.length) {
      html += '<p class="muted">Nessuna manutenzione scaduta o in scadenza (30 gg / 1.000 km).</p>';
    } else {
      html += '<div class="list">' + inScadenza.map(function (m) {
        return '<div class="row"><div><span class="badge badge-cat">' + esc(m.categoria || 'Ordinaria') + '</span> ' +
          '<strong>' + esc(m.tipo) + '</strong> · ' + esc(targaDi(m.mezzoId)) +
          '<div class="muted small">' + esc(descrizioneProssima(m)) + '</div></div>' +
          badgeManutenzione(m, kmPerMezzo[m.mezzoId], oggi) + '</div>';
      }).join('') + '</div>';
    }

    html += '<h2>Ultime spese</h2>';
    if (!ultimeSpese.length) {
      html += '<p class="muted">Nessuna spesa registrata.</p>';
    } else {
      html += '<div class="list">' + ultimeSpese.map(function (s) {
        return '<div class="row"><div><strong>' + U.formatData(s.data) + '</strong> · ' +
          esc(targaDi(s.mezzoId)) + ' · ' + esc(s.categoria || 'Altro') + '</div>' +
          '<strong>' + U.formatEuro(s.importo) + '</strong></div>';
      }).join('') + '</div>';
    }
    return html;
  }

  async function viewMezzi() {
    const results = await Promise.all([DB.getAll('mezzi'), DB.getAll('manutenzioni')]);
    const mezzi = results[0].slice().sort(byTarga);
    const manutenzioni = results[1];
    const oggi = U.todayISO();
    let html = '<header class="page-header"><h1>Mezzi</h1></header>';
    html += '<button class="btn btn-primary" data-action="toggle-form" data-target="form-mezzo">' + icon('plus') + ' Aggiungi mezzo</button>';
    html += formMezzo(null);
    if (!mezzi.length) {
      html += '<p class="muted">Nessun mezzo ancora. Aggiungi il tuo primo veicolo.</p>';
      return html;
    }
    mezzi.forEach(function (m) {
      html += '<a class="card mezzo-card" href="#/mezzo/' + esc(m.id) + '">' +
        '<div class="row">' + mezzoIcon() +
        '<strong class="targa grow">' + esc(m.targa) + '</strong>' +
        badgePerMezzo(manutenzioni, m, oggi) + '</div>' +
        '<div class="muted">' + esc([m.marca, m.modello].filter(Boolean).join(' ')) +
        (m.anno ? ' · ' + esc(m.anno) : '') + '</div>' +
        (m.km ? '<div class="muted small">' + formatNumber(m.km) + ' km</div>' : '') +
        '</a>';
    });
    return html;
  }

  async function viewMezzo(id) {
    const mezzo = await DB.get('mezzi', id);
    if (!mezzo) return '<p>Mezzo non trovato. <a href="#/mezzi">Torna ai mezzi</a></p>';
    const results = await Promise.all([
      DB.byIndex('manutenzioni', 'mezzoId', id),
      DB.byIndex('rifornimenti', 'mezzoId', id),
      DB.byIndex('spese', 'mezzoId', id),
      DB.byIndex('assegnazioni', 'mezzoId', id),
    ]);
    const manutenzioni = results[0];
    const rifornimenti = results[1].sort(byDataDesc);
    const spese = results[2].sort(byDataDesc);
    const assegnazioni = results[3].sort(byDataDesc);
    pageData.manutenzioni = manutenzioni;
    const oggi = U.todayISO();

    let html = '<a href="#/mezzi" class="back">← Mezzi</a>';
    html += '<header class="page-header mezzo-head">' + mezzoIcon('mezzo-icon-lg') +
      '<div><h1>' + esc(mezzo.targa) + '</h1><p class="muted">' +
      esc([mezzo.marca, mezzo.modello].filter(Boolean).join(' ')) +
      (mezzo.anno ? ' · ' + esc(mezzo.anno) : '') +
      (mezzo.alimentazione ? ' · ' + esc(mezzo.alimentazione) : '') + '</p></div></header>';
    html += '<div class="row gap">' +
      '<button class="btn" data-action="toggle-form" data-target="form-mezzo">Modifica</button>' +
      '<button class="btn btn-danger" data-action="del" data-store="mezzi" data-id="' + esc(mezzo.id) + '">Elimina mezzo</button></div>';
    html += formMezzo(mezzo);
    html += '<div class="row gap"><p class="muted">Chilometri attuali: ' +
      (mezzo.km ? formatNumber(mezzo.km) + ' km' : 'non rilevati') + '</p>' +
      '<button class="btn btn-icon" data-action="toggle-form" data-target="form-km" aria-label="Aggiorna km">' + icon('edit') + '</button></div>';
    html += formKm(mezzo);
    if (mezzo.note) html += '<p class="note">' + icon('note') + ' ' + esc(mezzo.note) + '</p>';

    const hasAlerts = manutenzioni.some(function (m) {
      const st = U.statoProssimaManutenzione(m, mezzo.km, oggi);
      return st.stato === 'scaduta' || st.stato === 'scadente';
    });
    html += '<details class="card"' + (hasAlerts ? ' open' : '') + '><summary>' + icon('wrench') + ' Manutenzioni e scadenze (' + manutenzioni.length + ')</summary>' +
      '<button class="btn" data-action="toggle-form" data-target="form-manutenzione">' + icon('plus') + ' Registra manutenzione</button>' +
      manutenzioniList(manutenzioni, mezzo, oggi) +
      formManutenzione(id) +
      '</details>';

    const asc = rifornimenti.slice().sort(byDataAsc);
    const consumoPerId = {};
    for (let i = 1; i < asc.length; i++) {
      const c = U.consumoMedio(asc[i].litri, asc[i - 1].km, asc[i].km);
      if (c != null) consumoPerId[asc[i].id] = c;
    }
    const media = U.mediaConsumi(rifornimenti);
    html += '<details class="card"><summary>' + icon('fuel') + ' Rifornimenti (' + rifornimenti.length + ')</summary>' +
      '<button class="btn" data-action="toggle-form" data-target="form-rifornimento">' + icon('plus') + ' Aggiungi rifornimento</button>' +
      (media != null ? '<p><strong>Consumo medio: ' + media.toFixed(1) + ' l/100 km</strong></p>' : '') +
      (rifornimenti.length ? '<div class="list">' + rifornimenti.map(function (r) {
        const pl = U.costoAlLitro(r.importo, r.litri);
        return '<div class="row"><div><strong>' + U.formatData(r.data) + '</strong> · ' +
          esc(r.litri) + ' l · ' + U.formatEuro(r.importo) +
          '<div class="muted small">' + formatNumber(r.km) + ' km' +
          (consumoPerId[r.id] != null ? ' · ' + icon('fuel') + ' ' + consumoPerId[r.id].toFixed(1) + ' l/100 km' : '') +
          (pl != null ? ' · ' + U.formatEuro(pl) + '/l' : '') + '</div>' +
          (r.note ? '<div class="muted small">' + icon('note') + ' ' + esc(r.note) + '</div>' : '') +
          '</div>' + delButton('rifornimenti', r.id, id) + '</div>';
      }).join('') + '</div>' : '<p class="muted">Nessun rifornimento registrato.</p>') +
      formRifornimento(id) + '</details>';

    const totaleSpese = spese.reduce(function (a, s) { return a + Number(s.importo || 0); }, 0);
    html += '<details class="card"><summary>' + icon('euro') + ' Spese (' + spese.length + ')</summary>' +
      '<button class="btn" data-action="toggle-form" data-target="form-spesa">' + icon('plus') + ' Aggiungi spesa</button>' +
      (spese.length ? '<p><strong>Totale: ' + U.formatEuro(totaleSpese) + '</strong></p>' : '') +
      (spese.length ? '<div class="list">' + spese.map(function (s) {
        return '<div class="row"><div><strong>' + U.formatData(s.data) + '</strong> · ' + esc(s.categoria || 'Altro') +
          '<div class="muted small">' + U.formatEuro(s.importo) + '</div>' +
          (s.note ? '<div class="muted small">' + icon('note') + ' ' + esc(s.note) + '</div>' : '') +
          '</div>' + delButton('spese', s.id, id) + '</div>';
      }).join('') + '</div>' : '<p class="muted">Nessuna spesa registrata.</p>') +
      formSpesa(id) + '</details>';

    html += '<details class="card"><summary>' + icon('user') + ' Assegnazioni (' + assegnazioni.length + ')</summary>' +
      '<button class="btn" data-action="toggle-form" data-target="form-assegnazione">' + icon('plus') + ' Aggiungi assegnazione</button>' +
      (assegnazioni.length ? '<div class="list">' + assegnazioni.map(function (a) {
        return '<div class="row"><div><strong>' + esc(a.nome) + '</strong>' +
          '<div class="muted small">' +
          (a.dal ? U.formatData(a.dal) : '?') + ' → ' + (a.al ? U.formatData(a.al) : 'oggi') + '</div>' +
          (a.note ? '<div class="muted small">' + icon('note') + ' ' + esc(a.note) + '</div>' : '') +
          '</div></div>' + delButton('assegnazioni', a.id, id) + '</div>';
      }).join('') + '</div>' : '<p class="muted">Nessuna assegnazione registrata.</p>') +
      formAssegnazione(id) + '</details>';

    return html;
  }

  function formRifornimento(mezzoId) {
    return '<form data-kind="rifornimento" class="form hidden" id="form-rifornimento">' +
      '<input type="hidden" name="mezzoId" value="' + esc(mezzoId) + '">' +
      '<h4>Aggiungi rifornimento</h4>' +
      '<label class="field"><span>Data *</span><input type="date" name="data" required></label>' +
      '<div class="grid2">' +
      '<label class="field"><span>Km *</span><input type="number" name="km" min="0" step="1" required></label>' +
      '<label class="field"><span>Litri *</span><input type="number" name="litri" min="0" step="0.01" required></label>' +
      '</div>' +
      '<label class="field"><span>Importo (€) *</span><input type="number" name="importo" min="0" step="0.01" required></label>' +
      '<label class="field"><span>Note</span><input name="note"></label>' +
      '<button class="btn btn-primary" type="submit">Salva rifornimento</button></form>';
  }

  function formSpesa(mezzoId) {
    return '<form data-kind="spesa" class="form hidden" id="form-spesa">' +
      '<input type="hidden" name="mezzoId" value="' + esc(mezzoId) + '">' +
      '<h4>Aggiungi spesa</h4>' +
      '<div class="grid2">' +
      '<label class="field"><span>Data *</span><input type="date" name="data" required></label>' +
      '<label class="field"><span>Categoria</span><select name="categoria">' + options(CATEGORIE_SPESA) + '</select></label>' +
      '</div>' +
      '<label class="field"><span>Importo (€) *</span><input type="number" name="importo" min="0" step="0.01" required></label>' +
      '<label class="field"><span>Note</span><input name="note"></label>' +
      '<button class="btn btn-primary" type="submit">Salva spesa</button></form>';
  }

  function formAssegnazione(mezzoId) {
    return '<form data-kind="assegnazione" class="form hidden" id="form-assegnazione">' +
      '<input type="hidden" name="mezzoId" value="' + esc(mezzoId) + '">' +
      '<h4>Aggiungi assegnazione</h4>' +
      '<label class="field"><span>A nome di *</span><input name="nome" required placeholder="Mario Rossi"></label>' +
      '<div class="grid2">' +
      '<label class="field"><span>Dal</span><input type="date" name="dal"></label>' +
      '<label class="field"><span>Al</span><input type="date" name="al"></label>' +
      '</div>' +
      '<label class="field"><span>Note</span><input name="note"></label>' +
      '<button class="btn btn-primary" type="submit">Salva assegnazione</button></form>';
  }

  async function viewImpostazioni() {
    const theme = localStorage.getItem('cargest-theme') || 'light';
    let html = '<header class="page-header"><h1>Impostazioni</h1></header>';
    html += '<section class="card"><h3>Aspetto</h3><div class="row gap">' +
      '<button class="btn' + (theme === 'dark' ? ' btn-primary' : '') + '" data-action="theme" data-theme="dark">Scuro</button>' +
      '<button class="btn' + (theme === 'light' ? ' btn-primary' : '') + '" data-action="theme" data-theme="light">Chiaro</button>' +
      '</div></section>';
    html += '<section class="card"><h3>Backup e dati</h3><div class="col gap">' +
      '<button class="btn" data-action="export-json">' + icon('download') + ' Esporta backup JSON</button>' +
      '<button class="btn" data-action="import-json">' + icon('upload') + ' Importa backup JSON</button>' +
      '<input type="file" id="import-file" accept="application/json" class="hidden">' +
      '<button class="btn" data-action="export-csv">' + icon('download') + ' Esporta spese CSV</button>' +
      '<button class="btn btn-danger" data-action="clear-data">' + icon('trash') + ' Cancella tutti i dati</button>' +
      '</div></section>';
    html += '<section class="card"><h3>Installazione su iPhone</h3><ol class="muted">' +
      '<li>Apri il sito in <strong>Safari</strong></li>' +
      '<li>Tocca <strong>Condividi</strong></li>' +
      '<li><strong>Aggiungi a Home</strong></li></ol>' +
      '<p class="muted small">L\'app funzionerà anche offline: i dati restano solo sul tuo dispositivo.</p></section>';
    return html;
  }

  async function handleSubmit(kind, form) {
    const fd = new FormData(form);
    const val = function (k) { return String(fd.get(k) || '').trim(); };
    const num = function (k) {
      if (fd.get(k) === '' || fd.get(k) == null) return null;
      const n = Number(fd.get(k));
      return isFinite(n) ? n : null;
    };

    if (kind === 'mezzo') {
      const existingId = val('id');
      const existing = existingId ? await DB.get('mezzi', existingId) : null;
      const id = existingId || U.uid();
      await DB.put('mezzi', {
        id: id,
        targa: val('targa'),
        marca: val('marca'),
        modello: val('modello'),
        anno: num('anno'),
        alimentazione: val('alimentazione'),
        km: num('km'),
        note: val('note'),
        createdAt: existing ? existing.createdAt : new Date().toISOString(),
      });
      go('#/mezzo/' + id);
      return;
    }

    if (kind === 'manutenzione') {
      const existingId = val('id');
      const existing = existingId ? await DB.get('manutenzioni', existingId) : null;
      const kmIntervento = num('kmIntervento');
      if (kmIntervento != null) {
        const mezzo = await DB.get('mezzi', val('mezzoId'));
        if (mezzo && (mezzo.km == null || Number(mezzo.km) <= 0 || kmIntervento > Number(mezzo.km))) {
          mezzo.km = kmIntervento;
          await DB.put('mezzi', mezzo);
        }
      }
      await DB.put('manutenzioni', {
        id: existingId || U.uid(),
        mezzoId: val('mezzoId'),
        categoria: val('categoria'),
        tipo: val('tipo'),
        dataIntervento: val('dataIntervento'),
        kmIntervento: kmIntervento,
        prossimaData: val('prossimaData'),
        prossimoKm: num('prossimoKm'),
        importo: num('importo'),
        note: val('note'),
        createdAt: existing ? existing.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      render();
      return;
    }

    if (kind === 'km') {
      const mezzo = await DB.get('mezzi', val('id'));
      if (mezzo) {
        mezzo.km = num('km');
        await DB.put('mezzi', mezzo);
      }
      render();
      return;
    }

    const mezzoId = val('mezzoId');
    if (kind === 'rifornimento') {
      await DB.put('rifornimenti', { id: U.uid(), mezzoId: mezzoId, data: val('data'), km: num('km'), litri: num('litri'), importo: num('importo'), note: val('note') });
    } else if (kind === 'spesa') {
      await DB.put('spese', { id: U.uid(), mezzoId: mezzoId, data: val('data'), categoria: val('categoria'), importo: num('importo'), note: val('note') });
    } else if (kind === 'assegnazione') {
      await DB.put('assegnazioni', { id: U.uid(), mezzoId: mezzoId, nome: val('nome'), dal: val('dal'), al: val('al'), note: val('note') });
    }
    render();
  }

  function download(filename, content, type) {
    const blob = new Blob([content], { type: type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  async function exportJSON() {
    const data = await DB.exportAll();
    download('cargest-backup-' + U.todayISO() + '.json', JSON.stringify(data, null, 2), 'application/json');
    localStorage.setItem('cargest-last-export', U.todayISO());
    render();
  }

  async function exportCSV() {
    const results = await Promise.all([DB.getAll('spese'), DB.getAll('mezzi')]);
    const spese = results[0].sort(byDataAsc);
    const targa = {};
    results[1].forEach(function (m) { targa[m.id] = m.targa; });
    const rows = [['Data', 'Targa', 'Categoria', 'Importo (EUR)', 'Note']];
    spese.forEach(function (s) {
      rows.push([
        U.formatData(s.data),
        targa[s.mezzoId] || '',
        s.categoria || '',
        s.importo != null ? String(s.importo).replace('.', ',') : '',
        s.note || '',
      ]);
    });
    const csv = rows.map(function (r) { return r.map(U.csvEscape).join(';'); }).join('\r\n');
    download('cargest-spese-' + U.todayISO() + '.csv', '\uFEFF' + csv, 'text/csv;charset=utf-8');
  }

  async function handleDelete(btn) {
    const store = btn.dataset.store;
    const id = btn.dataset.id;
    const message = store === 'mezzi'
      ? 'Eliminare il mezzo e tutti i suoi dati (manutenzioni, rifornimenti, spese, assegnazioni)?'
      : 'Eliminare questo record?';
    if (!confirm(message)) return;
    if (store === 'mezzi') {
      const related = ['manutenzioni', 'rifornimenti', 'spese', 'assegnazioni'];
      for (const s of related) {
        const rows = await DB.byIndex(s, 'mezzoId', id);
        for (const r of rows) await DB.del(s, r.id);
      }
    }
    await DB.del(store, id);
    if (store === 'mezzi') go('#/mezzi');
    else render();
  }

  const actions = {
    'toggle-form': function (btn) {
      const el = document.getElementById(btn.dataset.target);
      if (!el) return;
      if (el.classList.contains('hidden') && el.id === 'form-manutenzione') resetFormManutenzione();
      el.classList.toggle('hidden');
    },
    'edit-manutenzione': function (btn) {
      const m = pageData.manutenzioni.find(function (x) { return x.id === btn.dataset.id; });
      const form = document.getElementById('form-manutenzione');
      if (!m || !form) return;
      form.querySelector('[name=id]').value = m.id;
      form.querySelector('[name=categoria]').value = m.categoria;
      popolaTipi(m.categoria, m.tipo);
      form.querySelector('[name=dataIntervento]').value = m.dataIntervento || '';
      form.querySelector('[name=kmIntervento]').value = m.kmIntervento != null ? m.kmIntervento : '';
      form.querySelector('[name=prossimaData]').value = m.prossimaData || '';
      form.querySelector('[name=prossimoKm]').value = m.prossimoKm != null ? m.prossimoKm : '';
      form.querySelector('[name=importo]').value = m.importo != null ? m.importo : '';
      form.querySelector('[name=note]').value = m.note || '';
      form.querySelector('h4').textContent = 'Modifica manutenzione';
      form.classList.remove('hidden');
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    'del': handleDelete,
    'theme': function (btn) {
      localStorage.setItem('cargest-theme', btn.dataset.theme);
      applyTheme();
      render();
    },
    'export-json': exportJSON,
    'export-csv': exportCSV,
    'import-json': function () {
      const input = $('#import-file');
      if (input) input.click();
    },
    'clear-data': async function () {
      if (!confirm('Eliminare TUTTI i dati di Cargest? Questa operazione non può essere annullata.')) return;
      await DB.clearAll();
      go('#/home');
    },
  };

  document.addEventListener('click', function (ev) {
    const btn = ev.target.closest('[data-action]');
    if (!btn) return;
    ev.preventDefault();
    const fn = actions[btn.dataset.action];
    if (fn) Promise.resolve(fn(btn)).catch(function (e) { alert('Errore: ' + e.message); });
  });

  document.addEventListener('submit', function (ev) {
    const form = ev.target;
    if (!form.dataset.kind) return;
    ev.preventDefault();
    handleSubmit(form.dataset.kind, form).catch(function (e) { alert('Errore: ' + e.message); });
  });

  document.addEventListener('change', function (ev) {
    if (ev.target.id === 'import-file') {
      const file = ev.target.files[0];
      if (!file) return;
      file.text().then(function (text) {
        const data = JSON.parse(text);
        if (!confirm('Importare il backup sovrascrive tutti i dati attuali. Continuare?')) return null;
        return DB.importAll(data).then(render);
      }).catch(function (e) { alert('Import fallito: ' + e.message); });
      return;
    }
    if (ev.target.matches('#form-manutenzione select[name=categoria]')) {
      popolaTipi(ev.target.value, null);
    }
  });

  async function render() {
    applyTheme();
    pageData.manutenzioni = [];
    const hash = location.hash || '#/home';
    const parts = hash.replace(/^#\/?/, '').split('/');
    const page = parts[0] || 'home';
    const app = $('#app');
    try {
      if (page === 'mezzo' && parts[1]) app.innerHTML = await viewMezzo(parts[1]);
      else if (page === 'mezzi') app.innerHTML = await viewMezzi();
      else if (page === 'impostazioni') app.innerHTML = await viewImpostazioni();
      else app.innerHTML = await viewHome();
    } catch (e) {
      app.innerHTML = '<p class="badge badge-danger">Errore: ' + esc(e.message) + '</p>';
    }
    document.querySelectorAll('#tabbar a').forEach(function (a) {
      const tab = a.dataset.tab;
      a.classList.toggle('active', tab === page || (page === 'mezzo' && tab === 'mezzi'));
    });
  }

  window.addEventListener('hashchange', render);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js');
    });
  }

  render();
})();
