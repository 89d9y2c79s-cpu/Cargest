(function () {
  'use strict';

  const U = window.CargestUtils;
  const DB = window.CargestDB;

  const TIPI_SCADENZA = ['Tagliando', 'Bollo', 'Assicurazione', 'Revisione', 'Gomme', 'Altro'];
  const CATEGORIE_SPESA = ['Manutenzione', 'Gomme/pneumatici', 'Pedaggi', 'Assicurazione', 'Bollo/tasse', 'Altro'];
  const ALIMENTAZIONI = ['Benzina', 'Diesel', 'GPL', 'Metano', 'Elettrico', 'Ibrido', 'Altro'];

  function esc(s) { return U.escapeHtml(s); }
  function $(sel) { return document.querySelector(sel); }

  function formatNumber(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', localStorage.getItem('cargest-theme') || 'dark');
  }

  function options(list, selected) {
    return list.map(function (o) {
      return '<option value="' + esc(o) + '"' + (o === selected ? ' selected' : '') + '>' + esc(o) + '</option>';
    }).join('');
  }

  function byDataAsc(a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; }
  function byDataDesc(a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; }

  function go(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  function badgeScadenza(scadenza, oggi) {
    const st = U.statoScadenza(scadenza.data, oggi);
    if (st.stato === 'scaduta') {
      return '<span class="badge badge-danger">Scaduta da ' + Math.abs(st.giorni) + ' gg</span>';
    }
    if (st.stato === 'scadente') {
      return '<span class="badge badge-warn">' + (st.giorni === 0 ? 'Scade oggi' : 'Tra ' + st.giorni + ' gg') + '</span>';
    }
    return '<span class="badge badge-ok">OK</span>';
  }

  function delButton(store, id, mezzoId) {
    return '<button class="btn btn-icon btn-danger" data-action="del" data-store="' + store +
      '" data-id="' + esc(id) + '" data-mezzo="' + esc(mezzoId || '') + '" aria-label="Elimina">🗑</button>';
  }

  function statCard(value, label) {
    return '<div class="stat"><div class="stat-value">' + esc(value) + '</div>' +
      '<div class="stat-label">' + esc(label) + '</div></div>';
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
      '<label class="field"><span>Chilometri attuale</span><input name="km" type="number" min="0" step="1" value="' + esc(m.km || '') + '"></label>' +
      '<label class="field"><span>Note</span><textarea name="note" rows="2">' + esc(m.note || '') + '</textarea></label>' +
      '<button class="btn btn-primary" type="submit">Salva mezzo</button>' +
      '</form>';
  }

  function formScadenza(mezzoId) {
    return '<form data-kind="scadenza" class="form hidden" id="form-scadenza">' +
      '<input type="hidden" name="mezzoId" value="' + esc(mezzoId) + '">' +
      '<h4>Aggiungi scadenza</h4>' +
      '<div class="grid2">' +
      '<label class="field"><span>Tipo *</span><select name="tipo">' + options(TIPI_SCADENZA) + '</select></label>' +
      '<label class="field"><span>Data *</span><input type="date" name="data" required></label>' +
      '</div>' +
      '<label class="field"><span>Km (opzionale)</span><input type="number" name="km" min="0" step="1"></label>' +
      '<label class="field"><span>Note</span><input name="note"></label>' +
      '<button class="btn btn-primary" type="submit">Salva scadenza</button></form>';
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

  async function viewHome() {
    const results = await Promise.all([DB.getAll('mezzi'), DB.getAll('scadenze'), DB.getAll('spese')]);
    const mezzi = results[0];
    const scadenze = results[1];
    const spese = results[2];
    const oggi = U.todayISO();
    const targaDi = function (id) {
      const m = mezzi.find(function (x) { return x.id === id; });
      return m ? m.targa : '?';
    };
    const inScadenza = U.scadenzeInScadenza(scadenze, oggi, 30);
    const mese = oggi.slice(0, 7);
    const speseMese = spese.filter(function (s) { return (s.data || '').slice(0, 7) === mese; })
      .reduce(function (a, s) { return a + Number(s.importo || 0); }, 0);
    const lastExport = localStorage.getItem('cargest-last-export');
    const giorniDaExport = lastExport ? U.giorniAllaData(oggi, lastExport) : 9999;

    let html = '<header class="page-header"><h1>🚗 Cargest</h1>' +
      '<p class="muted">Il tuo gestionale veicoli, offline e privato.</p></header>';
    if (giorniDaExport > 7) {
      html += '<div class="banner">💾 Ricorda di fare un <a href="#/impostazioni">backup JSON</a>: ' +
        "passano più di 7 giorni dall'ultimo export.</div>";
    }
    html += '<section class="stats">' +
      statCard(mezzi.length, 'Mezzi') +
      statCard(inScadenza.length, 'Scadenze ≤ 30 gg') +
      statCard(U.formatEuro(speseMese), 'Spese del mese') +
      '</section>';
    html += '<h2>Scadenze in arrivo</h2>';
    if (!inScadenza.length) {
      html += '<p class="muted">Nessuna scadenza nei prossimi 30 giorni. ✅</p>';
    } else {
      html += '<div class="list">' + inScadenza.map(function (s) {
        return '<div class="row"><div><strong>' + esc(s.tipo) + '</strong> · ' + esc(targaDi(s.mezzoId)) +
          '<div class="muted small">' + U.formatData(s.data) + '</div></div>' +
          badgeScadenza(s, oggi) + '</div>';
      }).join('') + '</div>';
    }
    html += '<p><a class="btn" href="#/mezzi">Vai ai mezzi →</a></p>';
    return html;
  }

  async function viewMezzi() {
    const mezzi = await DB.getAll('mezzi');
    mezzi.sort(function (a, b) { return (a.targa || '') < (b.targa || '') ? -1 : 1; });
    let html = '<header class="page-header"><h1>Mezzi</h1></header>';
    html += '<button class="btn btn-primary" data-action="toggle-form" data-target="form-mezzo">＋ Aggiungi mezzo</button>';
    html += formMezzo(null);
    if (!mezzi.length) {
      html += '<p class="muted">Nessun mezzo ancora. Aggiungi il tuo primo veicolo.</p>';
      return html;
    }
    const scadenze = await DB.getAll('scadenze');
    const oggi = U.todayISO();
    html += '<div class="cards">';
    mezzi.forEach(function (m) {
      const prox = scadenze.filter(function (s) { return s.mezzoId === m.id; }).sort(byDataAsc)[0];
      html += '<a class="card mezzo-card" href="#/mezzo/' + esc(m.id) + '">' +
        '<div class="row"><strong class="targa">' + esc(m.targa) + '</strong>' +
        (prox ? badgeScadenza(prox, oggi) : '') + '</div>' +
        '<div class="muted">' + esc([m.marca, m.modello].filter(Boolean).join(' ')) +
        (m.anno ? ' · ' + esc(m.anno) : '') + '</div>' +
        (m.km ? '<div class="muted small">' + formatNumber(m.km) + ' km</div>' : '') +
        (prox ? '<div class="small">Prossima: ' + esc(prox.tipo) + ' · ' + U.formatData(prox.data) + '</div>' : '') +
        '</a>';
    });
    html += '</div>';
    return html;
  }

  function scadenzeList(scadenze, oggi, mezzoId) {
    if (!scadenze.length) return '<p class="muted">Nessuna scadenza registrata.</p>';
    return '<div class="list">' + scadenze.map(function (s) {
      return '<div class="row"><div><strong>' + esc(s.tipo) + '</strong> · ' + U.formatData(s.data) +
        (s.km ? '<div class="muted small">a ' + formatNumber(s.km) + ' km</div>' : '') +
        (s.note ? '<div class="muted small">📝 ' + esc(s.note) + '</div>' : '') +
        '</div><div class="row gap">' + badgeScadenza(s, oggi) + delButton('scadenze', s.id, mezzoId) + '</div></div>';
    }).join('') + '</div>';
  }

  async function viewMezzo(id) {
    const mezzo = await DB.get('mezzi', id);
    if (!mezzo) return '<p>Mezzo non trovato. <a href="#/mezzi">Torna ai mezzi</a></p>';
    const results = await Promise.all([
      DB.byIndex('scadenze', 'mezzoId', id),
      DB.byIndex('rifornimenti', 'mezzoId', id),
      DB.byIndex('spese', 'mezzoId', id),
      DB.byIndex('assegnazioni', 'mezzoId', id),
    ]);
    const scadenze = results[0].sort(byDataAsc);
    const rifornimenti = results[1].sort(byDataDesc);
    const spese = results[2].sort(byDataDesc);
    const assegnazioni = results[3].sort(byDataDesc);
    const oggi = U.todayISO();

    let html = '<a href="#/mezzi" class="back">← Mezzi</a>';
    html += '<header class="page-header"><h1>' + esc(mezzo.targa) + '</h1><p class="muted">' +
      esc([mezzo.marca, mezzo.modello].filter(Boolean).join(' ')) +
      (mezzo.anno ? ' · ' + esc(mezzo.anno) : '') +
      (mezzo.alimentazione ? ' · ' + esc(mezzo.alimentazione) : '') + '</p></header>';
    html += '<div class="row gap">' +
      '<button class="btn" data-action="toggle-form" data-target="form-mezzo">Modifica</button>' +
      '<button class="btn btn-danger" data-action="del" data-store="mezzi" data-id="' + esc(mezzo.id) + '">Elimina mezzo</button></div>';
    html += formMezzo(mezzo);
    if (mezzo.km) html += '<p class="muted">Chilometri attuali: ' + formatNumber(mezzo.km) + ' km</p>';
    if (mezzo.note) html += '<p class="note">📝 ' + esc(mezzo.note) + '</p>';

    const hasAlerts = scadenze.some(function (s) { return U.statoScadenza(s.data, oggi).stato !== 'ok'; });
    html += '<details class="card"' + (hasAlerts ? ' open' : '') + '><summary>⚠️ Scadenze (' + scadenze.length + ')</summary>' +
      '<button class="btn" data-action="toggle-form" data-target="form-scadenza">＋ Aggiungi scadenza</button>' +
      scadenzeList(scadenze, oggi, id) + formScadenza(id) + '</details>';

    const asc = rifornimenti.slice().sort(byDataAsc);
    const consumoPerId = {};
    for (let i = 1; i < asc.length; i++) {
      const c = U.consumoMedio(asc[i].litri, asc[i - 1].km, asc[i].km);
      if (c != null) consumoPerId[asc[i].id] = c;
    }
    const media = U.mediaConsumi(rifornimenti);
    html += '<details class="card"><summary>⛽ Rifornimenti (' + rifornimenti.length + ')</summary>' +
      '<button class="btn" data-action="toggle-form" data-target="form-rifornimento">＋ Aggiungi rifornimento</button>' +
      (media != null ? '<p><strong>Consumo medio: ' + media.toFixed(1) + ' l/100 km</strong></p>' : '') +
      (rifornimenti.length ? '<div class="list">' + rifornimenti.map(function (r) {
        const pl = U.costoAlLitro(r.importo, r.litri);
        return '<div class="row"><div><strong>' + U.formatData(r.data) + '</strong> · ' +
          esc(r.litri) + ' l · ' + U.formatEuro(r.importo) +
          '<div class="muted small">' + formatNumber(r.km) + ' km' +
          (consumoPerId[r.id] != null ? ' · ⛽ ' + consumoPerId[r.id].toFixed(1) + ' l/100 km' : '') +
          (pl != null ? ' · ' + U.formatEuro(pl) + '/l' : '') + '</div>' +
          (r.note ? '<div class="muted small">📝 ' + esc(r.note) + '</div>' : '') +
          '</div>' + delButton('rifornimenti', r.id, id) + '</div>';
      }).join('') + '</div>' : '<p class="muted">Nessun rifornimento registrato.</p>') +
      formRifornimento(id) + '</details>';

    const totaleSpese = spese.reduce(function (a, s) { return a + Number(s.importo || 0); }, 0);
    html += '<details class="card"><summary>💶 Spese (' + spese.length + ')</summary>' +
      '<button class="btn" data-action="toggle-form" data-target="form-spesa">＋ Aggiungi spesa</button>' +
      (spese.length ? '<p><strong>Totale: ' + U.formatEuro(totaleSpese) + '</strong></p>' : '') +
      (spese.length ? '<div class="list">' + spese.map(function (s) {
        return '<div class="row"><div><strong>' + U.formatData(s.data) + '</strong> · ' + esc(s.categoria || 'Altro') +
          '<div class="muted small">' + U.formatEuro(s.importo) + '</div>' +
          (s.note ? '<div class="muted small">📝 ' + esc(s.note) + '</div>' : '') +
          '</div>' + delButton('spese', s.id, id) + '</div>';
      }).join('') + '</div>' : '<p class="muted">Nessuna spesa registrata.</p>') +
      formSpesa(id) + '</details>';

    html += '<details class="card"><summary>👤 Assegnazioni (' + assegnazioni.length + ')</summary>' +
      '<button class="btn" data-action="toggle-form" data-target="form-assegnazione">＋ Aggiungi assegnazione</button>' +
      (assegnazioni.length ? '<div class="list">' + assegnazioni.map(function (a) {
        return '<div class="row"><div><strong>' + esc(a.nome) + '</strong>' +
          '<div class="muted small">' +
          (a.dal ? U.formatData(a.dal) : '?') + ' → ' + (a.al ? U.formatData(a.al) : 'oggi') + '</div>' +
          (a.note ? '<div class="muted small">📝 ' + esc(a.note) + '</div>' : '') +
          '</div></div>' + delButton('assegnazioni', a.id, id) + '</div>';
      }).join('') + '</div>' : '<p class="muted">Nessuna assegnazione registrata.</p>') +
      formAssegnazione(id) + '</details>';

    return html;
  }

  async function viewImpostazioni() {
    const theme = localStorage.getItem('cargest-theme') || 'dark';
    let html = '<header class="page-header"><h1>Impostazioni</h1></header>';
    html += '<section class="card"><h3>Aspetto</h3><div class="row gap">' +
      '<button class="btn' + (theme === 'dark' ? ' btn-primary' : '') + '" data-action="theme" data-theme="dark">🌙 Scuro</button>' +
      '<button class="btn' + (theme === 'light' ? ' btn-primary' : '') + '" data-action="theme" data-theme="light">☀️ Chiaro</button>' +
      '</div></section>';
    html += '<section class="card"><h3>Backup e dati</h3><div class="col gap">' +
      '<button class="btn" data-action="export-json">⬇ Esporta backup JSON</button>' +
      '<button class="btn" data-action="import-json">⬆ Importa backup JSON</button>' +
      '<input type="file" id="import-file" accept="application/json" class="hidden">' +
      '<button class="btn" data-action="export-csv">⬇ Esporta spese CSV</button>' +
      '<button class="btn btn-danger" data-action="clear-data">🗑 Cancella tutti i dati</button>' +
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

    const mezzoId = val('mezzoId');
    if (kind === 'scadenza') {
      await DB.put('scadenze', { id: U.uid(), mezzoId: mezzoId, tipo: val('tipo'), data: val('data'), km: num('km'), note: val('note') });
    } else if (kind === 'rifornimento') {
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
      ? 'Eliminare il mezzo e tutti i suoi dati (scadenze, rifornimenti, spese, assegnazioni)?'
      : 'Eliminare questo record?';
    if (!confirm(message)) return;
    if (store === 'mezzi') {
      const related = ['scadenze', 'rifornimenti', 'spese', 'assegnazioni'];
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
      if (el) el.classList.toggle('hidden');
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
    if (ev.target.id !== 'import-file') return;
    const file = ev.target.files[0];
    if (!file) return;
    file.text().then(function (text) {
      const data = JSON.parse(text);
      if (!confirm('Importare il backup sovrascrive tutti i dati attuali. Continuare?')) return null;
      return DB.importAll(data).then(render);
    }).catch(function (e) { alert('Import fallito: ' + e.message); });
  });

  async function render() {
    applyTheme();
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
