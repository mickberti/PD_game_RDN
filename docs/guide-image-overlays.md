# Regolare manualmente frecce e indici della guida

Le annotazioni della guida sono sovrapposte alle immagini: si modificano in `src/app/pages/game-guide/game-guide.page.ts`, senza ritoccare i JPEG in `src/assets/tutorial/`.

La guida e il wizard mostrano un ritaglio della plancia: HUD e barra azioni restano fuori dall'inquadratura, salvo nella sezione che spiega le azioni. Gli SVG e gli indici continuano a usare le coordinate dell'immagine originale. Il ritaglio è definito dalle classi `media-crop` nella guida e `image-crop` nel componente `src/app/shared/components/game-tutorial-wizard.component.ts`.

## Trovare l'annotazione giusta

- `core-gameplay.jpg`: primo blocco `annotated-media`, nella sezione `id="gioco"`. `gear-arrow` mostra la rotazione; `impulse-arrow` indica il pulsante centrale; `active-arrow` segue il flusso verde; `next-arrow` segue quello giallo. Gli indici 1–6 sono subito sotto l'SVG.
- L'indice 6 e la freccia `queue-arrow` indicano le code sul lato destro dell'ingranaggio. L'indice 1 e la freccia `ring-arrow` indicano la gemma esterna. Sono presenti anche nel wizard: se li riposizioni, aggiorna entrambe le viste.
- `link-flow.jpg`: blocco `annotated-media` nella sezione `id="link"`. Le frecce `active-arrow` seguono il flusso verde e `next-arrow` quello giallo. Gli indici 1–3 sono sotto l'SVG.

Ogni blocco contiene un'immagine, un `<svg class="media-arrows">` per le frecce, degli `<span class="media-marker">` per gli indici e una legenda. Se sposti un indice, verifica che continui a indicare l'elemento descritto dalla legenda.

## Spostare un indice

In una riga come `<span class="media-marker" style="--x: 78%; --y: 68%">1</span>`, `--x` è la distanza dal bordo sinistro e `--y` dal bordo superiore dell'immagine. Aumenta `--x` per andare a destra, aumenta `--y` per andare in basso. Per esempio, da `--x: 78%; --y: 68%` a `--x: 74%; --y: 65%` sposta il centro dell'indice a sinistra e in alto. Cambia solo i due numeri; mantieni l'indice dentro l'immagine (circa 3–97%).

## Spostare una freccia

Le coordinate delle frecce sono nelle dimensioni originali dell'immagine: `viewBox="0 0 669 1389"` per il gioco e `viewBox="0 0 666 1354"` per LINK. Il punto `(0, 0)` è in alto a sinistra. Aumentare `x` sposta a destra, aumentare `y` sposta in basso.

Esempio: `d="M 457 688 C 430 686 406 685 388 684"`.

- `M 457 688` è l'inizio della freccia.
- `C 430 686 406 685 388 684` definisce una curva: i primi due punti ne controllano la piega, l'ultimo (`388 684`) è la punta.
- `marker-end="url(#impulse-arrow)"` disegna la punta sull'ultimo punto. Tieni la punta poco prima dell'oggetto, per non coprirlo.
- `S` nelle frecce più lunghe prosegue la curva: l'ultima coppia di numeri è sempre la nuova punta.

Sposta prima inizio e punta, poi regola i punti di controllo per seguire il percorso. Per traslare l'intera freccia, somma lo stesso valore a **tutte** le coordinate `x` o `y` della riga. Mantieni i nomi delle classi e gli ID dei `marker`, altrimenti la freccia può perdere colore o punta. Dimensione, colore e aspetto degli indici sono nel blocco CSS dello stesso file (`.media-arrows > path`, `.gear-arrow`, `.impulse-arrow`, `.active-arrow`, `.next-arrow`, `.media-marker`).

## Vedere il risultato

Dal repository, genera la pagina di anteprima con `node scripts/render-guide-overlay-preview.mjs`, poi apri `docs/mockups/guide-overlay-preview.html` nel browser e aggiorna la scheda dopo ogni modifica. La pagina mostra i due screenshot annotati. Controlla anche la guida nell'app alla larghezza di un telefono: frecce e indici si ridimensionano con l'immagine.

Le modifiche vanno fatte nel componente della guida: il file HTML di anteprima viene rigenerato e non è la sorgente.
