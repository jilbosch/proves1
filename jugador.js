const $ = id => document.getElementById(id);
const say = text => { $('msg').textContent = text || ''; };
const el = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
const code = (new URLSearchParams(location.search).get('p') || '').trim().toUpperCase();
const KEY = 'bingo-jugador-' + code;
let me = null, marks = new Set(), won = '';
try { const s = JSON.parse(localStorage.getItem(KEY)); me = s.me; marks = new Set(s.marks); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ me, marks: [...marks] })); } catch {} };

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#ff4d8d', '#ffd23f', '#3ee6c1', '#5aa9ff', '#b388ff'];
  for (let i = 0; i < 90; i++) {
    const c = el('i', '', 'confetti');
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = colors[i % colors.length];
    c.style.animationDelay = Math.random() * 0.6 + 's';
    c.style.animationDuration = 2 + Math.random() * 1.5 + 's';
    c.onanimationend = () => c.remove();
    document.body.append(c);
  }
}

function drawCard(songs, size) {
  if ($('grid').childElementCount) return;
  $('grid').style.gridTemplateColumns = `repeat(${size}, minmax(0, 1fr))`;
  songs.forEach((s, p) => {
    const cell = el('button', '', 'cell' + (s ? '' : ' free hit'));
    cell.type = 'button';
    if (!s) cell.textContent = '★';
    else {
      cell.append(el('b', s.title));
      if (s.artist) cell.append(el('span', s.artist));
      const paint = () => { cell.classList.toggle('hit', marks.has(p)); cell.setAttribute('aria-pressed', marks.has(p)); };
      cell.onclick = () => { if (!marks.delete(p)) marks.add(p); save(); paint(); };
      paint();
    }
    $('grid').append(cell);
  });
}

function draw(data) {
  $('join').hidden = true;
  $('game').hidden = false;
  $('title').textContent = data.title;
  $('who').textContent = `${data.me.name} · Cartró ${data.me.card + 1}`;
  drawCard(data.me.songs, data.size);
  const rows = ranking(data.players, data.cards, data.played, data.size);
  $('ranking').replaceChildren(...rows.map(r => {
    const li = el('li');
    const status = r.bingo ? '🎉 BINGO' : r.line ? 'Línia' : `${r.hits} encerts`;
    li.append(el('b', r.name), el('span', ' · ' + status));
    return li;
  }));
  // Premi confirmat només amb cançons que el presentador ja ha revelat.
  const mine = rows.find(r => r.name === data.me.name);
  const prize = mine.bingo ? 'bingo' : mine.line ? 'linia' : '';
  $('verdict').textContent = prize === 'bingo' ? '🎉 Tens BINGO! Canta-ho!' : prize ? 'Tens LÍNIA! Canta-ho!' : '';
  if (prize && prize !== won) confetti();
  won = prize;
}

async function refresh() {
  if (!me) return;
  const data = await rpc('bingo_state', { p_code: code, p_token: me.token });
  if (!data.me) {
    me = null;
    marks.clear();
    save();
    showJoin();
    throw new Error("Ja no estàs apuntat a aquesta partida. Torna a entrar.");
  }
  say();
  draw(data);
}

function showJoin() {
  $('game').hidden = true;
  $('grid').replaceChildren();
  $('join').hidden = false;
  $('code').value = code;
}

$('join').onsubmit = async e => {
  e.preventDefault();
  say();
  const wanted = $('code').value.trim().toUpperCase();
  if (wanted !== code) { location.search = '?p=' + encodeURIComponent(wanted); return; }
  const button = $('join').querySelector('button');
  button.disabled = true;
  try {
    me = await rpc('bingo_join', { p_code: code, p_name: $('name').value });
    marks.clear();
    save();
    await refresh();
  } catch (err) { say(err.message); }
  button.disabled = false;
};

const tick = () => refresh().catch(e => say(e.message));
if (me && code) tick(); else showJoin();
setInterval(() => { if (!document.hidden) tick(); }, 4000);
