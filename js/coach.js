// Genomgången på riktiga tryck (grundregel 1c): resten av skärmen tonas ned, det utpekade lyser,
// och steget går vidare först när spelaren trycker på just det. Används i första omgången och på startskärmen.
import { ui, C, text, wrap, nine, button, lineH } from './ui.js';
import { t } from './i18n.js';

// tona ned hela skärmen utom hålen [x, y, w, h]
export function dim(c, holes, a = 0.55) {
  c.save();
  c.fillStyle = `rgba(26,18,22,${a})`;
  c.beginPath(); c.rect(0, 0, ui.W, ui.H);
  for (const [x, y, w, h] of holes) c.rect(x, y, w, h);
  c.fill('evenodd');
  c.restore();
}

// en guldram som blinkar runt det som ska tryckas på (platta pixlar, ingen utjämning)
export function ring(c, [x, y, w, h], time) {
  const on = Math.floor(time * 4) % 2, col = on ? C.gold2 : C.paper;
  c.fillStyle = col;
  c.fillRect(x - 2, y - 2, w + 4, 1); c.fillRect(x - 2, y + h + 1, w + 4, 1);
  c.fillRect(x - 2, y - 2, 1, h + 4); c.fillRect(x + w + 1, y - 2, 1, h + 4);
}

// pratbubbla ovanför eller under en ruta. Returnerar bubblans [x, y, w, h].
export function bubble(c, s, near, below = false) {
  const W = ui.W, bw = Math.min(W - 16, 200), lh = lineH('med'), lines = wrap(s, bw - 14, 'med'), bh = lines.length * lh + 10;
  const bx = Math.round((W - bw) / 2), by = below ? near[1] + near[3] + 8 : near[1] - bh - 8;
  nine(c, 'bubble', bx, by, bw, bh, (cc, X, Y, W2, H2) => { cc.fillStyle = C.paper; cc.fillRect(X, Y, W2, H2); });
  lines.forEach((l, k) => text(c, l, bx + 7, by + 6 + k * lh, { color: C.ink }));
  return [bx, by, bw, bh];
}

// ett helt steg: tona ned, ram, bubbla, och bara rutan `r` (och «Hoppa över») går att trycka på
export function step(c, time, r, s, onTap, onSkip, below = false) {
  dim(c, [r]);
  ring(c, r, time);
  const b = bubble(c, s, r, below);
  ui.block();
  ui.hit(r[0], r[1], r[2], r[3], onTap);
  if (onSkip) button(c, b[0] + b[2] - 62, below ? b[1] + b[3] + 4 : b[1] - 18, 62, 14, t('Hoppa över'), onSkip, { color: 'stone', font: 'small' });
}
