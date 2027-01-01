# Scegli il posto

Prototipo 3D, non ufficiale, per scegliere il posto su un treno ad alta velocità ispirato al Frecciarossa 1000. Non è un prodotto Trenitalia e non vende biglietti. Posti e occupazione sono inventati. Il treno ha 8 carrozze con interni diversi per classe (Executive con sala riunioni, Business, Business con bar, Premium, Standard).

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

## Limiti noti

Colori e arredi seguono le foto del treno. La disposizione dei posti è plausibile ma non è quella reale, perché non è ancora stata confrontata con una piantina. Non ci sono bagagliere né bagni, e non c'è la foto degli interni Premium.
