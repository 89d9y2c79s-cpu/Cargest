# Cargest

Gestionale per **veicoli aziendali** (auto, furgoni, camion, moto), come Progressive Web App installabile sul proprio iPhone.

- **100% offline e privato**: i dati sono salvati solo sul dispositivo (IndexedDB). Nessun server, nessun account, nessun tracciamento.
- **Anagrafica mezzi**: scheda di ogni veicolo con targa, modello, anno, chilometri e note.
- **Manutenzioni e scadenze**: tagliandi, bollo, assicurazione, revisione, con promemoria in home alla scadenza.
- **Rifornimenti e consumi**: registro pieni con litri, costo al litro e consumo medio calcolato automaticamente.
- **Costi e spese**: registro delle spese per mezzo (gomme, riparazioni, pedaggi, pneumatici...).
- **Assegnazioni**: chi usa quale mezzo e quando.
- **Backup**: export/import dei dati in JSON ed export CSV dalle Impostazioni.

## Installazione su iPhone

1. Apri l'URL del sito in **Safari**.
2. Tocca **Condividi** → **Aggiungi a Home**.
3. L'icona Cargest apparirà sulla Home e l'app funzionerà anche offline.

## Sviluppo

Nessuna dipendenza, nessun build step: è HTML/CSS/JavaScript puro.

Per provarla in locale:

```bash
python3 -m http.server 8000
# apri http://localhost:8000
```

Test della logica di base:

```bash
node tests/utils.test.js
```
