const $ = id => document.getElementById(id);
const REDIRECT = location.origin + location.pathname;
const SCOPES = 'playlist-read-private playlist-read-collaborative user-read-playback-state user-modify-playback-state';
const KEY = 'bingo-musical';

let state = { songs: [], cards: [], size: 4, title: 'Bingo musical', order: [], pos: 0 };
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
const save = () => localStorage.setItem(KEY, JSON.stringify(state));
let revealed = false;

const say = text => { $('msg').textContent = text || ''; };
const el = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
const label = s => s.artist ? `${s.artist} - ${s.title}` : s.title;
const run = fn => async () => { say(); try { await fn(); } catch (e) { say(e.message); } };

/* ---------- Spotify (Authorization Code amb PKCE, sense servidor) ---------- */
const tokens = () => JSON.parse(localStorage.getItem(KEY + '-token') || 'null');
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function login() {
  const id = $('client-id').value.trim();
  if (!id) throw new Error('Posa el Client ID de la teva app de Spotify.');
  if (!crypto.subtle) throw new Error("Obre la pàgina amb https:// o bé http://127.0.0.1 (no localhost ni fitxer local).");
  localStorage.setItem(KEY + '-client', id);
  const verifier = b64(crypto.getRandomValues(new Uint8Array(64)));
  const stateParam = b64(crypto.getRandomValues(new Uint8Array(16)));
  sessionStorage.setItem('pkce', JSON.stringify({ verifier, state: stateParam }));
  const challenge = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  location.href = 'https://accounts.spotify.com/authorize?' + new URLSearchParams({
    client_id: id, response_type: 'code', redirect_uri: REDIRECT, scope: SCOPES,
    state: stateParam, code_challenge_method: 'S256', code_challenge: challenge,
  });
}

async function getToken(params) {
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: localStorage.getItem(KEY + '-client'), ...params }),
  });
  if (!res.ok) {
    localStorage.removeItem(KEY + '-token');
    showLogin();
    throw new Error("La sessió de Spotify ha fallat. Torna a connectar.");
  }
  const t = await res.json();
  localStorage.setItem(KEY + '-token', JSON.stringify({
    access: t.access_token,
    refresh: t.refresh_token || params.refresh_token,
    expires: Date.now() + (t.expires_in - 60) * 1000,
  }));
}

async function api(path, method = 'GET', body) {
  let t = tokens();
  if (!t) throw new Error('Primer connecta amb Spotify.');
  if (Date.now() > t.expires) {
    await getToken({ grant_type: 'refresh_token', refresh_token: t.refresh });
    t = tokens();
  }
  const res = await fetch('https://api.spotify.com/v1' + path, {
    method,
    headers: { Authorization: 'Bearer ' + t.access, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
  });
  if (res.status === 404 && path.startsWith('/me/player'))
    throw new Error("No hi ha cap dispositiu actiu. Obre Spotify al mòbil o l'ordinador i tria'l a \"Dispositiu\".");
  if (res.status === 403)
    throw new Error("Spotify ho ha rebutjat (403). Comprova que tens Premium, que la playlist és teva i que el teu compte està a \"User Management\" de l'app.");
  if (!res.ok) throw new Error(`Error de Spotify (${res.status}).`);
  const text = await res.text();
  try { return JSON.parse(text); } catch { return null; }
}

async function pages(path) {
  const out = [];
  for (let offset = 0; ; offset += 50) {
    const page = await api(`${path}?limit=50&offset=${offset}`);
    out.push(...page.items);
    if (!page.next) return out;
  }
}

function showLogin() {
  const on = !!tokens();
  $('logged-in').hidden = !on;
  $('logged-out').hidden = on;
}

async function loadPlaylists() {
  const me = await api('/me');
  const mine = (await pages('/me/playlists')).filter(p => p && (p.owner.id === me.id || p.collaborative));
  $('playlists').replaceChildren(...mine.map(p => new Option(p.name, p.id)));
  if (!mine.length) say("No tens cap playlist pròpia. Crea'n una a Spotify.");
}

async function loadSongs() {
  const id = $('playlists').value;
  if (!id) throw new Error('Tria una playlist.');
  const items = await pages(`/playlists/${id}/items`);
  setSongs(items.map(i => i.item || i.track)
    .filter(t => t && t.type === 'track' && !t.is_local)
    .map(t => ({ title: t.name, artist: t.artists.map(a => a.name).join(', '), uri: t.uri, ms: t.duration_ms })));
}

async function loadDevices() {
  if (!tokens()) return;
  const { devices } = await api('/me/player/devices');
  const current = $('device').value;
  $('device').replaceChildren(new Option('El que estigui actiu', ''), ...devices.map(d => new Option(d.name, d.id)));
  if (devices.some(d => d.id === current)) $('device').value = current;
}

const deviceQuery = () => $('device').value ? '?device_id=' + encodeURIComponent($('device').value) : '';

/* ---------- Cançons i cartrons ---------- */
function setSongs(songs) {
  songs = uniqueSongs(songs);
  if (state.cards.length && !confirm('Canviar les cançons esborra els cartrons i la partida actual. Continuar?')) return;
  Object.assign(state, { songs, cards: [], order: [], pos: 0 });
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
  if (state.pos && !confirm('Hi ha una partida començada. Generar cartrons nous la reinicia. Continuar?')) return;
  state.cards = makeCards(state.songs.length, count, size);
  Object.assign(state, { size, title: $('title').value.trim() || 'Bingo musical', order: [], pos: 0 });
  revealed = false;
  save();
  render();
}

/* ---------- Partida ---------- */
const played = () => new Set(state.order.slice(0, state.pos));

async function next() {
  if (!state.songs.length) throw new Error('Primer carrega cançons.');
  if (!state.order.length) state.order = shuffle([...state.songs.keys()]);
  if (state.pos >= state.order.length) throw new Error('Ja han sonat totes les cançons.');
  const song = state.songs[state.order[state.pos]];
  // Si Spotify falla, la cançó no compta com a sonada.
  if (song.uri && tokens()) {
    const start = $('random-start').checked ? Math.floor((song.ms || 0) * (0.2 + Math.random() * 0.3)) : 0;
    await api('/me/player/play' + deviceQuery(), 'PUT', { uris: [song.uri], position_ms: start });
  }
  state.pos++;
  revealed = false;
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
}

/* ---------- Pantalla ---------- */
function render() {
  $('count').textContent = state.songs.length;
  $('song-list').replaceChildren(...state.songs.map(s => el('li', label(s))));

  $('sheet').replaceChildren(...state.cards.map((card, n) => {
    const box = el('article', '', 'card');
    const h = el('h3');
    h.append(el('span', state.title), el('span', 'Cartró ' + (n + 1)));
    box.append(h, cardGrid(card, state.size));
    return box;
  }));

  const current = state.pos ? state.songs[state.order[state.pos - 1]] : null;
  $('progress').textContent = `${state.pos} de ${state.songs.length} cançons`;
  const now = $('now');
  if (!current) now.textContent = 'Prem "Següent cançó" per començar';
  else if (!revealed) now.textContent = '🎵 Quina cançó és?';
  else now.replaceChildren(el('span', current.title), el('small', current.artist));

  // La cançó que sona no surt a la llista fins que es revela.
  const shown = state.order.slice(0, revealed ? state.pos : Math.max(0, state.pos - 1));
  $('history').replaceChildren(...shown.map(i => el('li', label(state.songs[i]))));
  $('check-grid').replaceChildren();
  $('verdict').textContent = '';
}

function tab(name) {
  say();
  for (const s of document.querySelectorAll('section')) s.style.display = s.id === name ? '' : 'none';
  for (const b of document.querySelectorAll('nav button')) b.classList.toggle('on', b.dataset.tab === name);
  if (name === 'play') run(loadDevices)();
}

document.querySelectorAll('nav button').forEach(b => b.onclick = () => tab(b.dataset.tab));
$('login').onclick = run(login);
$('logout').onclick = () => { localStorage.removeItem(KEY + '-token'); showLogin(); };
$('load').onclick = run(loadSongs);
$('use-paste').onclick = run(() => {
  const songs = parseSongs($('paste').value);
  if (!songs.length) throw new Error('La llista està buida.');
  setSongs(songs);
});
$('make').onclick = run(makeSheet);
$('print').onclick = run(() => {
  if (!state.cards.length) throw new Error('Primer genera els cartrons.');
  print();
});
$('next').onclick = run(next);
$('reveal').onclick = () => { if (state.pos) { revealed = true; render(); } };
$('pause').onclick = run(() => api('/me/player/pause' + deviceQuery(), 'PUT'));
$('check').onclick = run(check);
$('device').onfocus = run(loadDevices);
$('reset').onclick = () => {
  if (!confirm('Començar una partida nova?')) return;
  Object.assign(state, { order: [], pos: 0 });
  revealed = false;
  save();
  render();
};

$('redirect').textContent = REDIRECT;
$('client-id').value = localStorage.getItem(KEY + '-client') || '';
$('title').value = state.title;
$('size').value = state.size;
if (state.cards.length) $('n').value = state.cards.length;
render();
tab('songs');

run(async () => {
  const q = new URLSearchParams(location.search);
  if (q.has('code') || q.has('error')) {
    const pkce = JSON.parse(sessionStorage.getItem('pkce') || 'null');
    history.replaceState(null, '', location.pathname);
    if (q.has('error') || !pkce || q.get('state') !== pkce.state) throw new Error("No s'ha pogut connectar amb Spotify.");
    await getToken({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: REDIRECT, code_verifier: pkce.verifier });
  }
  showLogin();
  if (tokens()) await loadPlaylists();
})();
