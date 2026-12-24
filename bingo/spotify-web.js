const REDIRECT = location.origin + location.pathname;
const SCOPES = 'playlist-read-private playlist-read-collaborative user-read-playback-state user-modify-playback-state';

/* ---------- Spotify (Authorization Code amb PKCE, sense servidor) ---------- */
const tokens = () => JSON.parse(localStorage.getItem(KEY + '-token') || 'null');
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function login() {
  const id = $('client-id').value.trim();
  if (!/^[0-9a-f]{32}$/i.test(id))
    throw new Error(`Això no és un Client ID: ha de tenir 32 caràcters (números i lletres de la a a la f) i en té ${id.length}. Copia'l des de Settings, a la teva app del Dashboard de Spotify.`);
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

async function play(song) {
  if (!tokens()) return;
  const start = $('random-start').checked ? Math.floor((song.ms || 0) * (0.2 + Math.random() * 0.3)) : 0;
  const body = { uris: [song.uri], position_ms: start };
  try {
    await api('/me/player/play' + deviceQuery(), 'PUT', body);
  } catch (e) {
    if (!e.message.includes('dispositiu actiu')) throw e;
    // Cap aparell actiu: en busquem un d'obert (millor el mòbil) i ho tornem a provar.
    const { devices } = await api('/me/player/devices');
    const d = devices.find(x => x.type === 'Smartphone') || devices[0];
    if (!d) throw e;
    await api('/me/player/play?device_id=' + encodeURIComponent(d.id), 'PUT', body);
    await loadDevices();
    $('device').value = d.id;
  }
}

const pause = () => api('/me/player/pause' + deviceQuery(), 'PUT');
const printCards = () => print();

async function initSpotify() {
  $('login').onclick = run(login);
  $('logout').onclick = () => { localStorage.removeItem(KEY + '-token'); showLogin(); };
  $('load').onclick = run(loadSongs);
  $('redirect').textContent = REDIRECT;
  $('client-id').value = localStorage.getItem(KEY + '-client') || '';
  const q = new URLSearchParams(location.search);
  if (q.has('code') || q.has('error')) {
    const pkce = JSON.parse(sessionStorage.getItem('pkce') || 'null');
    history.replaceState(null, '', location.pathname);
    if (q.has('error') || !pkce || q.get('state') !== pkce.state) throw new Error("No s'ha pogut connectar amb Spotify.");
    await getToken({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: REDIRECT, code_verifier: pkce.verifier });
  }
  showLogin();
  if (tokens()) await loadPlaylists();
}
