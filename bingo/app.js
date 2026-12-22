const $ = id => document.getElementById(id);
const KEY = 'bingo-musical';

let state = { songs: [], cards: [], size: 4, title: 'Bingo musical', order: [], pos: 0, players: [] };
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
let revealed = false;
let paused = false;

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

const say = text => { $('msg').textContent = text || ''; };
const el = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
const label = s => s.artist ? `${s.artist} - ${s.title}` : s.title;
const run = fn => async () => { say(); try { await fn(); } catch (e) { say(e.message); } };

// Sense confirm(), que els artefactes no permeten: cal prémer el botó dues vegades.
let armed = '';
function sure(key, text) {
  if (armed === key) { armed = ''; say(); return true; }
  armed = key;
  say(text + ' Torna a tocar el botó per confirmar.');
  return false;
}

/* ---------- Cançons i cartrons ---------- */
function setSongs(songs) {
  songs = uniqueSongs(songs);
  if (state.cards.length && !sure('songs', 'Canviar les cançons esborra els cartrons i la partida.')) return;
  Object.assign(state, { songs, cards: [], order: [], pos: 0, marks: [] });
  closeGame();
  revealed = false;
  save();
  render();
}

function cardGrid(card, size, hit) {
  const grid = el('div', '', 'grid');
  grid.style.gridTemplateColumns = `repeat(${size}, minmax(0, 1fr))`;
  card.forEach((i, p) => {
    const cell = el('div', '', 'cell' + (hit && hit[p] ? ' hit' : ''));
    if (i === -1) { cell.classList.add('free'); cell.textContent = '★'; }
    else {
      cell.append(el('b', state.songs[i].title));
      if (state.songs[i].artist) cell.append(el('span', state.songs[i].artist));
    }
    grid.append(cell);
  });
  return grid;
}

function makeSheet() {
  const count = Math.min(200, Math.max(1, parseInt($('n').value, 10) || 1));
  const size = Number($('size').value);
  if (state.pos && !sure('make', 'Hi ha una partida començada i es reiniciarà.')) return;
  state.cards = makeCards(state.songs.length, count, size);
  state.marks = [];
  Object.assign(state, { size, title: $('title').value.trim() || 'Bingo musical', order: [], pos: 0 });
  closeGame();
  revealed = false;
  save();
  render();
}

// Cançons o cartrons nous: la partida oberta als mòbils ja no val.
function closeGame() {
  if (!state.game) return;
  delete state.game;
  state.players = [];
  if (typeof showInvite === 'function') showInvite();
}

/* ---------- Partida ---------- */
const played = () => new Set(state.order.slice(0, state.pos));
// La cançó que sona no compta per al rànquing ni surt a la llista fins que es revela.
const shownSongs = () => state.order.slice(0, revealed ? state.pos : Math.max(0, state.pos - 1));

async function next() {
  if (!state.songs.length) throw new Error('Primer carrega cançons.');
  if (!state.order.length) state.order = shuffle([...state.songs.keys()]);
  if (state.pos >= state.order.length) throw new Error('Ja han sonat totes les cançons.');
  const song = state.songs[state.order[state.pos]];
  // Si Spotify falla, la cançó no compta com a sonada.
  if (song.uri) await play(song);
  state.pos++;
  revealed = false;
  paused = false;
  save();
  render();
}

function check() {
  const n = parseInt($('check-n').value, 10);
  const card = state.cards[n - 1];
  if (!card) throw new Error('No existeix aquest número de cartró.');
  const r = checkCard(card, played(), state.size);
  $('verdict').textContent = r.bingo ? '🎉 BINGO!' : r.line ? 'Té línia.' : 'Encara no té línia.';
  $('check-grid').replaceChildren(cardGrid(card, state.size, r.hit));
  if (r.bingo || r.line) confetti();
}

/* ---------- Pantalla ---------- */
function render() {
  $('count').textContent = state.songs.length;
  $('song-list').replaceChildren(...state.songs.map(s => el('li', label(s))));

  $('sheet').replaceChildren(...state.cards.map((card, n) => {
    const box = el('article', '', 'card');
    const h = el('h3');
    const player = state.players.find(p => p.card === n);
    h.append(el('span', state.title), el('span', (player ? player.name + ' · ' : '') + 'Cartró ' + (n + 1)));
    box.append(h, cardGrid(card, state.size));
    return box;
  }));

  const current = state.pos ? state.songs[state.order[state.pos - 1]] : null;
  $('progress').textContent = `${state.pos} de ${state.songs.length} cançons`;
  const now = $('now');
  for (const id of ['disc', 'eq']) $(id).classList.toggle('on', !!current && !paused);
  if (!current) now.textContent = 'Prem "Següent cançó" per començar';
  else if (!revealed) now.textContent = '🎵 Quina cançó és?';
  else now.replaceChildren(el('span', current.title), el('small', current.artist));

  const shown = shownSongs();
  if (typeof syncPlayed === 'function') syncPlayed(shown);
  $('history').replaceChildren(...shown.map(i => el('li', label(state.songs[i]))));
  $('check-grid').replaceChildren();
  $('verdict').textContent = '';
  renderRanking(shown);
  renderMine();
}

// Cartró del presentador, per jugar des del mateix mòbil.
function renderMine() {
  const n = Math.min(Math.max(state.mine || 1, 1), state.cards.length || 1) - 1;
  const card = state.cards[n];
  $('my-n').value = n + 1;
  if (!card) {
    $('my-card').replaceChildren(el('p', 'Primer genera els cartrons.'));
    $('my-verdict').textContent = '';
    return;
  }
  const marks = new Set(state.marks || []);
  const grid = el('div', '', 'grid');
  grid.style.gridTemplateColumns = `repeat(${state.size}, minmax(0, 1fr))`;
  card.forEach((i, p) => {
    const cell = el('button', '', 'cell' + (i === -1 ? ' free hit' : marks.has(p) ? ' hit' : ''));
    cell.type = 'button';
    if (i === -1) cell.textContent = '★';
    else {
      cell.append(el('b', state.songs[i].title));
      if (state.songs[i].artist) cell.append(el('span', state.songs[i].artist));
      cell.setAttribute('aria-pressed', marks.has(p));
      cell.onclick = () => {
        if (!marks.delete(p)) marks.add(p);
        state.marks = [...marks];
        save();
        const before = $('my-verdict').textContent;
        renderMine();
        if ($('my-verdict').textContent && $('my-verdict').textContent !== before) confetti();
      };
    }
    grid.append(cell);
  });
  $('my-card').replaceChildren(grid);
  // Només compten les caselles marcades de cançons que han sonat.
  const sounded = played();
  const good = new Set([...marks].map(p => card[p]).filter(i => sounded.has(i)));
  const r = checkCard(card, good, state.size);
  $('my-verdict').textContent = r.bingo ? '🎉 BINGO!' : r.line ? '🎉 LÍNIA!' : '';
}

function renderRanking(shown) {
  const rows = ranking(state.players, state.cards, shown, state.size).map(r => {
    const li = el('li');
    const status = r.bingo ? `🎉 BINGO (cançó ${r.bingo})` : r.line ? `Línia (cançó ${r.line})` : `${r.hits} encerts`;
    const del = el('button', '✕', 'small');
    del.setAttribute('aria-label', 'Treure ' + r.name);
    del.onclick = run(async () => {
      if (!sure('del' + r.name, `Treure ${r.name}?`)) return;
      if (state.game) await rpc('bingo_host_remove', { ...gameArgs(), p_name: r.name });
      state.players = state.players.filter(p => p.name !== r.name);
      save();
      render();
    });
    li.append(el('b', r.name), el('span', ` · cartró ${r.card + 1} · ${status} `), del);
    return li;
  });
  $('ranking').replaceChildren(...rows);
}

async function addPlayer() {
  const name = $('player-name').value.trim();
  if (!name) throw new Error('Escriu un nom.');
  if (!state.cards.length) throw new Error('Primer genera els cartrons.');
  if (state.players.some(p => p.name.toLowerCase() === name.toLowerCase())) throw new Error('Aquest nom ja està apuntat.');
  const used = new Set(state.players.map(p => p.card));
  const card = state.cards.findIndex((_, i) => !used.has(i));
  if (card < 0 && !state.game) throw new Error('No queden cartrons lliures: genera\'n més.');
  // Amb la partida oberta, el cartró l'assigna el servidor.
  const given = state.game ? (await rpc('bingo_join', { p_code: state.game.code, p_name: name })).card : card;
  state.players.push({ name, card: given });
  $('player-name').value = '';
  save();
  render();
  say(`${name} juga amb el cartró ${given + 1}.`);
}

function tab(name) {
  say();
  armed = '';
  for (const s of document.querySelectorAll('section')) s.style.display = s.id === name ? '' : 'none';
  for (const b of document.querySelectorAll('nav button')) b.classList.toggle('on', b.dataset.tab === name);
  if (name === 'play') run(loadDevices)();
}

document.querySelectorAll('nav button').forEach(b => b.onclick = () => tab(b.dataset.tab));
$('use-hits').onclick = run(() => {
  setSongs(HITS);
  if (state.songs.length === HITS.length && !state.cards.length) say('51 cançons carregades. Ara genera els cartrons.');
});
$('use-paste').onclick = run(() => {
  const songs = parseSongs($('paste').value);
  if (!songs.length) throw new Error('La llista està buida.');
  setSongs(songs);
});
$('make').onclick = run(makeSheet);
$('print').onclick = run(async () => {
  if (!state.cards.length) throw new Error('Primer genera els cartrons.');
  await printCards();
});
// Evita saltar-se una cançó amb dos tocs seguits.
$('next').onclick = async () => {
  $('next').disabled = true;
  await run(next)();
  $('next').disabled = false;
};
$('reveal').onclick = () => { if (state.pos) { revealed = true; render(); } };
$('pause').onclick = run(async () => {
  await pause();
  paused = true;
  render();
});
$('check').onclick = run(check);
$('my-n').onchange = () => {
  state.mine = parseInt($('my-n').value, 10) || 1;
  state.marks = [];
  save();
  renderMine();
};
$('add-player').onclick = run(addPlayer);
$('player-name').onkeydown = e => { if (e.key === 'Enter') $('add-player').click(); };
$('device').onfocus = run(loadDevices);
$('reset').onclick = () => {
  if (!sure('reset', 'Es començarà una partida nova.')) return;
  Object.assign(state, { order: [], pos: 0, marks: [] });
  revealed = false;
  save();
  render();
};

$('title').value = state.title;
$('size').value = state.size;
if (state.cards.length) $('n').value = state.cards.length;
render();
tab('songs');
run(initSpotify)();
