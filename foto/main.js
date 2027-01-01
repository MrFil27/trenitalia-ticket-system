import './style.css';

const W = 1500;
const H = 280;
const TOP = 860;
const COACH_WIDTH = 248;
// Distanza fra le due rotaie nell'immagine del binario, in pixel.
const RAILS = 196;

// Centri dei sedili misurati sulla foto, dal fondo verso la testa (destra).
const columns = [
  215, 272.3, 329, 402.7, 449.3, 558.3, 600, 670, 715,
  784.3, 834.3, 896, 941.7, 1050.7, 1096.7, 1171.7, 1227.3, 1285,
];
const rows = [
  { y: 930.7, letter: 'A', side: 0 },
  { y: 967, letter: 'B', side: 0 },
  { y: 1036.7, letter: 'C', side: 1 },
  { y: 1074, letter: 'D', side: 1 },
];
const groups = [[0, 1], [2, 3], [4], [5, 6], [7, 8], [9, 10], [11, 12], [13, 14], [15, 16, 17]];

const stage = document.getElementById('stage');
const back = document.getElementById('back');
let zoom = null;

let random = 4242;
const occupied = () => (random = (random * 16807) % 2147483647) / 2147483647 < 0.38;

function hot(className, x, y, width, height) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `hot ${className}`;
  el.style.left = `${x}px`;
  el.style.top = `${y - TOP}px`;
  if (width) Object.assign(el.style, { width: `${width}px`, height: `${height}px` });
  stage.append(el);
  return el;
}

const seats = [];
for (const members of groups) {
  for (const side of [0, 1]) {
    const pair = rows.filter((r) => r.side === side);
    const left = columns[members[0]] - 27;
    const right = columns[members[members.length - 1]] + 27;
    const box = { x: (left + right) / 2, y: (pair[0].y + pair[1].y) / 2, width: right - left };
    const group = hot('group', box.x, box.y, box.width, 78);
    const list = [];
    for (const col of members) {
      for (const row of pair) {
        const name = `${columns.length - col}${row.letter}`;
        const el = hot('seat', columns[col], row.y);
        const seat = { name, el, state: occupied() ? 'taken' : 'free' };
        el.innerHTML = '<span></span>';
        el.onclick = () => {
          if (seat.state === 'taken') return;
          seat.state = seat.state === 'free' ? 'picked' : 'free';
          render();
        };
        seats.push(seat);
        list.push(seat);
      }
    }
    const free = list.filter((s) => s.state === 'free').length;
    group.setAttribute('aria-label', `Posti ${list.map((s) => s.name).join(', ')}, ${free} liberi`);
    group.onclick = () => {
      zoom = box;
      render();
    };
  }
}

function place() {
  const portrait = innerWidth < innerHeight;
  document.body.classList.toggle('portrait', portrait);
  const [along, across] = portrait ? [innerHeight, innerWidth] : [innerWidth, innerHeight];
  document.body.style.setProperty('--along', `${along}px`);
  document.body.style.setProperty('--across', `${across}px`);
  const full = Math.min((along * (portrait ? 0.74 : 0.96)) / W, (across * 0.86) / H);
  document.body.style.setProperty('--k', (full * COACH_WIDTH) / RAILS);
  const scale = zoom ? Math.min(along / (zoom.width + 90), across / 290, 5) : full;
  const x = zoom ? zoom.x : W / 2;
  const y = H / 2;
  const turn = portrait ? -90 : 0;
  // Il binario segue lo stesso ingrandimento della carrozza.
  document.getElementById('ground').style.transform = `scale(${scale / full}) translate(${full * (W / 2 - x)}px, 0)`;
  stage.style.setProperty('--label-turn', `${-turn}deg`);
  stage.style.transform = `translate(${innerWidth / 2}px, ${innerHeight / 2}px) rotate(${turn}deg) scale(${scale}) translate(${-x}px, ${-y}px)`;
}

function render() {
  for (const seat of seats) {
    seat.el.className = `hot seat ${seat.state}`;
    seat.el.firstChild.textContent = seat.state === 'taken' ? '✕' : seat.name;
    seat.el.tabIndex = zoom ? 0 : -1;
    seat.el.setAttribute('aria-label', `Posto ${seat.name}, ${{ free: 'libero', taken: 'occupato', picked: 'selezionato' }[seat.state]}`);
  }
  stage.classList.toggle('zoomed', !!zoom);
  back.hidden = !zoom;
  const free = seats.filter((s) => s.state === 'free').length;
  document.getElementById('subtitle').textContent = `Carrozza 5 · Standard · ${free} posti liberi`;
  const picked = seats.filter((s) => s.state === 'picked').map((s) => s.name);
  const summary = document.getElementById('summary');
  summary.textContent = picked.length ? `Posti selezionati ${picked.join(', ')}` : zoom ? 'Tocca un posto libero' : 'Tocca un gruppo di posti';
  place();
}

back.onclick = () => {
  zoom = null;
  render();
};
addEventListener('keydown', (e) => e.key === 'Escape' && back.click());
addEventListener('resize', place);
render();
