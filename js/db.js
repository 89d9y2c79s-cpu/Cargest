(function (root) {
  'use strict';

  const DB_NAME = 'cargest';
  const DB_VERSION = 2;
  const STORES = ['mezzi', 'manutenzioni', 'rifornimenti', 'spese', 'assegnazioni'];
  const INDEXES = {
    mezzi: ['targa'],
    manutenzioni: ['mezzoId', 'prossimaData'],
    rifornimenti: ['mezzoId', 'data'],
    spese: ['mezzoId', 'data'],
    assegnazioni: ['mezzoId'],
  };
  const MAP_TIPI = { Gomme: 'Pneumatici' };
  let dbPromise = null;

  function categoriaPerTipo(tipo) {
    return tipo === 'Bollo' || tipo === 'Assicurazione' || tipo === 'Revisione' ? 'Adempimenti' : 'Ordinaria';
  }

  function convertiScadenza(s) {
    return {
      id: s.id,
      mezzoId: s.mezzoId,
      categoria: categoriaPerTipo(s.tipo),
      tipo: MAP_TIPI[s.tipo] || s.tipo || 'Altro',
      dataIntervento: '',
      kmIntervento: null,
      prossimaData: s.data || '',
      prossimoKm: s.km != null ? s.km : null,
      importo: null,
      note: s.note || '',
      createdAt: s.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function (event) {
        const db = event.target.result;
        const transaction = event.target.transaction;
        Object.keys(INDEXES).forEach(function (name) {
          if (!db.objectStoreNames.contains(name)) {
            const st = db.createObjectStore(name, { keyPath: 'id' });
            INDEXES[name].forEach(function (idx) {
              st.createIndex(idx, idx, { unique: false });
            });
          }
        });
        if (event.oldVersion < 2 && db.objectStoreNames.contains('scadenze')) {
          const getReq = transaction.objectStore('scadenze').getAll();
          getReq.onsuccess = function () {
            const target = transaction.objectStore('manutenzioni');
            getReq.result.forEach(function (s) {
              target.put(convertiScadenza(s));
            });
            db.deleteObjectStore('scadenze');
          };
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return dbPromise;
  }

  function tx(store, mode, fn) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        const t = db.transaction(store, mode);
        const req = fn(t.objectStore(store));
        t.oncomplete = function () { resolve(req ? req.result : undefined); };
        t.onerror = function () { reject(t.error); };
        t.onabort = function () { reject(t.error); };
      });
    });
  }

  const DB = {
    getAll: function (store) {
      return tx(store, 'readonly', function (st) { return st.getAll(); });
    },
    get: function (store, id) {
      return tx(store, 'readonly', function (st) { return st.get(id); });
    },
    put: function (store, obj) {
      return tx(store, 'readwrite', function (st) { return st.put(obj); }).then(function () { return obj; });
    },
    del: function (store, id) {
      return tx(store, 'readwrite', function (st) { return st.delete(id); });
    },
    byIndex: function (store, index, value) {
      return tx(store, 'readonly', function (st) { return st.index(index).getAll(value); });
    },
    clearAll: function () {
      return STORES.reduce(function (p, store) {
        return p.then(function () {
          return tx(store, 'readwrite', function (st) { return st.clear(); });
        });
      }, Promise.resolve());
    },
    exportAll: function () {
      const data = { app: 'cargest', version: 2, exportedAt: new Date().toISOString(), stores: {} };
      return STORES.reduce(function (p, store) {
        return p.then(function () {
          return DB.getAll(store).then(function (rows) { data.stores[store] = rows; });
        });
      }, Promise.resolve()).then(function () { return data; });
    },
    importAll: function (data) {
      if (!data || typeof data !== 'object' || !data.stores) {
        return Promise.reject(new Error('File di backup non valido'));
      }
      return DB.clearAll().then(function () {
        let p = Promise.resolve();
        STORES.forEach(function (store) {
          const rows = Array.isArray(data.stores[store]) ? data.stores[store] : [];
          rows.forEach(function (row) {
            if (row && row.id) {
              p = p.then(function () { return DB.put(store, row); });
            }
          });
        });
        const legacy = Array.isArray(data.stores.scadenze) ? data.stores.scadenze : [];
        legacy.forEach(function (s) {
          if (s && s.id) {
            p = p.then(function () { return DB.put('manutenzioni', convertiScadenza(s)); });
          }
        });
        return p;
      });
    },
  };

  root.CargestDB = DB;
})(typeof self !== 'undefined' ? self : globalThis);
