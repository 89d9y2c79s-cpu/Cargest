# Cargest

Gestionale per **veicoli aziendali** (auto, furgoni, camion, moto), come Progressive Web App installabile sul proprio iPhone.

- **100% offline e privato**: i dati sono salvati solo sul dispositivo (IndexedDB). Nessun server, nessun account, nessun tracciamento.
- **Design chiaro e fresco**: header a gradiente blu/verde, card morbide con ombre, icone SVG; tema scuro ancora disponibile nelle Impostazioni.
- **Anagrafica mezzi**: scheda di ogni veicolo con targa, modello, anno, chilometri e note, con icona dedicata in home e nell'elenco mezzi. I chilometri attuali si aggiornano anche rapidement con il pulsante ✏️ nella scheda mezzo; il confronto "prossima manutenzione a X km" usa questi km attuali.
- **Home arricchita**: card dei mezzi con icona e stato manutenzioni, manutenzioni in scadenza (per data o chilometraggio), ultime spese e riepilogo del mese.
- **Grafici in home per lettura rapida**: spese degli ultimi 6 mesi (grafico a barre), ripartizione delle spese per mezzo (ciambella con legenda) e consumo medio per mezzo (barre orizzontali), generati in SVG senza dipendenze.
- **Manutenzioni e scadenze**: registro interventi diviso in macro-categorie — **Ordinaria** (tagliando, filtri, candele, pastiglie e dischi freno, cinghia di distribuzione, liquido freni, batteria, pneumatici...), **Straordinaria** (frizione, ammortizzatori, turbo, cambio, motore...) e **Adempimenti** (bollo, assicurazione, revisione). Ogni voce registra **data e km dell'intervento** e **prossima data/km di rifacimento**, con avvisi in home; le voci si possono **modificare** ed eliminare. I dati del vecchio registro scadenze vengono migrati automaticamente.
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
