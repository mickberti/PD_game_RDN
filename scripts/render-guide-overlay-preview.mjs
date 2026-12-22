import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const guide = fs.readFileSync(path.join(root, 'src/app/pages/game-guide/game-guide.page.ts'), 'utf8');
const figures = [...guide.matchAll(/<div class="annotated-media">[\s\S]*?<\/div>/g)].map(([block]) => block);
if (figures.length < 4) throw new Error('Expected the gameplay and LINK guide figures.');

function preview(block, crop) {
  return `<div class="media-crop media-crop--${crop}">${block
    .replaceAll('src="assets/tutorial/', 'src="../../src/assets/tutorial/')
    .replace(/\[alt\]="[^"]*"/g, 'alt=""')}</div>`;
}

const html = `<!doctype html><html lang="it"><meta charset="utf-8"><style>
  body { margin: 0; padding: 18px; background: #10191a; color: #f1ead9; font: 16px Arial, sans-serif; }
  main { display: flex; gap: 20px; }
  section { width: 390px; }
  h2 { font-size: 19px; margin: 0 0 10px; }
  .media-crop { position: relative; width: 390px; border: 1px solid #778b6f; border-radius: 12px; overflow: hidden; background: #0d1612; }
  .media-crop--board { aspect-ratio: 669 / 740; --crop-top: -40.54%; --source-ratio: 669 / 1389; }
  .media-crop--link { aspect-ratio: 666 / 730; --crop-top: -41.10%; --source-ratio: 666 / 1354; }
  .annotated-media { position: absolute; top: var(--crop-top); left: 0; width: 100%; aspect-ratio: var(--source-ratio); }
  .annotated-media img { display: block; width: 100%; height: auto; }
  .media-arrows { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  .media-arrows > path { fill: none; stroke-width: 7; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 1px 3px #000); }
  .gear-arrow { stroke: #66f5a1; stroke-dasharray: 14 9;} .impulse-arrow { stroke: #d7f0ff; }
  .ring-arrow, .queue-arrow { stroke: #f1cc6c; }
  .active-arrow { stroke: #104fc5; } .next-arrow { stroke: #ffe47a; }
  .media-marker { position: absolute; left: var(--x); top: var(--y); transform: translate(-50%, -50%); width: 30px; height: 30px; display: grid; place-items: center; border: 2px solid #f1cc6c; border-radius: 50%; background: #10251fe8; color: #fff3cd; font-size: 16px; font-weight: 800; box-shadow: 0 0 0 4px #10251f99, 0 0 14px #f1cc6c; }
  .next-flow-marker { border-color: #ffe47a; color: #ffe47a; }
</style><main><section><h2>Ingranaggio, impulso e flussi</h2>${preview(figures[0], 'board')}</section><section><h2>LINK e flussi</h2>${preview(figures[3], 'link')}</section></main></html>`;
const output = path.join(root, 'docs/mockups/guide-overlay-preview.html');
fs.writeFileSync(output, html);
console.log(output);
