# Scegli il posto

Prototipo 3D, non ufficiale, per scegliere il posto su un treno ad alta velocità ispirato al Frecciarossa 1000. Non è un prodotto Trenitalia e non vende biglietti. Il treno ha 8 carrozze con interni diversi per classe (Executive con sala riunioni, Business, Business con bar, Premium, Standard).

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
| Clic su un gruppo di posti | La camera si avvicina al gruppo |
| Clic su un posto libero | Il posto viene selezionato e si passa alla vista passeggero |
| Trascinamento nella vista passeggero | Ci si guarda intorno |
| Vista esterna | Mostra la livrea e il muso del treno |
| Indietro o Esc | Torna alla vista dall'alto |

## Struttura

| File | Contenuto |
| --- | --- |
| `src/config.ts` | Composizione del treno, colori, misure |
| `src/model.ts` | Carrozze, baie, posti. Qui si collega un'eventuale API |
| `src/carriage.ts`, `src/seat.ts` | Geometria della carrozza e dei sedili |
| `src/interiors.ts` | Tavolini, bar, sala riunioni |
| `src/ends.ts` | Motrici di testa e coda |
| `src/scenery.ts` | Paesaggio in movimento e cielo |
| `src/camera.ts` | Inquadrature e transizioni |
| `src/main.ts` | Luci, interazioni e interfaccia |

## Finestrini

Ogni gruppo di posti ha il proprio finestrino, calcolato da `src/windows.ts` a partire dalla posizione dei sedili.

## Fonti e limiti

La numerazione, l'orientamento dei sedili, i tavoli e i posti non disponibili seguono la [piantina pubblicata su Seat61](https://www.seat61.com/reference/trainseatplans/Frecciarossa-1000-seat-plan.pdf), riportata a occhio nelle misure. Colori e arredi seguono alcune foto del treno. Bagagliere e bagni non sono modellati e degli interni Premium non c'era una foto. L'occupazione dei posti è inventata.

## Versione fotografica

In `foto/` c'è una seconda prova, senza 3D. La carrozza è un'immagine generata con l'AI e i posti sono pulsanti disposti sopra. `npm run dev:foto` la avvia, `npm run build:foto` crea il file unico `foto/dist/index.html`.
