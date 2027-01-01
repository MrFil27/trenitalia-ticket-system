# Scegli il posto

Prototipo 3D, non ufficiale, per scegliere il posto su un treno ad alta velocità ispirato al Frecciarossa 1000. Non è un prodotto Trenitalia e non vende biglietti. Posti e occupazione sono inventati.

## Avvio

```bash
npm install
npm run dev
```

`npm run build:single` crea `dist/index.html`, un file unico che si apre con un doppio clic.

## Comandi

| Azione | Effetto |
| --- | --- |
| Rotellina, frecce della tastiera o pulsanti in basso | Cambia carrozza |
| Clic su una baia da 4 | La camera si avvicina alla baia |
| Clic su un posto libero | Il posto viene selezionato e si passa alla vista passeggero |
| Trascinamento nella vista passeggero | Ci si guarda intorno |
| Indietro o Esc | Torna alla vista dall'alto |

Di base c'è una sola carrozza. Per provare lo scorrimento tra più carrozze si aggiunge `?carrozze=3` all'indirizzo (massimo 4).

## Struttura

| File | Contenuto |
| --- | --- |
| `src/config.ts` | Colori, misure, numero di carrozze |
| `src/model.ts` | Carrozze, baie, posti. Qui si collega un'eventuale API |
| `src/carriage.ts`, `src/seat.ts` | Geometria della carrozza e dei sedili |
| `src/ends.ts` | Motrici di testa e coda |
| `src/scenery.ts` | Paesaggio in movimento e cielo |
| `src/camera.ts` | Inquadrature e transizioni |
| `src/main.ts` | Luci, interazioni e interfaccia |

## Limiti noti

La pianta è plausibile ma non è quella reale. Riprende solo le file 2+2, la numerazione Standard dalla carrozza 5 e le finiture arancio dei sedili, informazioni ricavate da una ricerca sul web. Il numero di file e la posizione di bagagliere e bagni non sono verificati.
