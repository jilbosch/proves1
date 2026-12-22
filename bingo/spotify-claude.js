/* ---------- Spotify (connector de Claude) ---------- */
let mcp = null, downloads = null;
const playUris = new Map(); // només en memòria: Spotify demana no desar-los

async function spotify(tool, input = {}) {
  if (!mcp) throw new Error('Spotify no està disponible en aquesta vista.');
  let res;
  try { res = await mcp.callTool('Spotify', tool, input); }
  catch (e) {
    if (/NO_ACTIVE_DEVICE/.test(e.message)) throw new Error('No hi ha cap dispositiu actiu. Obre Spotify, posa i pausa una cançó, i torna-ho a provar.');
    throw new Error('Spotify: ' + e.message);
  }
  const data = typeof res.payload === 'string' ? JSON.parse(res.payload) : res.payload;
  if (data && data.error) {
    const code = data.error.code || data.error.message || data.error;
    throw new Error(code === 'NO_ACTIVE_DEVICE' ? 'No hi ha cap dispositiu actiu. Obre Spotify, posa i pausa una cançó, i torna-ho a provar.' : 'Spotify: ' + code);
  }
  return data;
}

async function loadPlaylists() {
  const data = await spotify('search', { prompt: 'my playlists', language: 'ca', limit: 20 });
  const lists = (data.entities || []).filter(e => e.uri.startsWith('spotify:playlist:'));
  $('playlists').replaceChildren(...lists.map(p => new Option(p.name, p.uri)));
}

async function loadSongs() {
  const link = $('link').value.trim();
  const m = link.match(/playlist[/:]([A-Za-z0-9]{22})/);
  if (link && !m) throw new Error("Aquest enllaç no sembla d'una playlist de Spotify.");
  const uri = m ? 'spotify:playlist:' + m[1] : $('playlists').value;
  if (!uri) throw new Error('Tria una playlist o enganxa un enllaç.');
  const songs = [];
  let cursor;
  say('Carregant…');
  do {
    const data = await spotify('get_collection_items', { uri, page_size: 60, ...(cursor && { cursor }) });
    if (data.status !== 'READY') throw new Error('Spotify encara no té la playlist a punt. Torna-ho a provar.');
    for (const t of data.entities) {
      if (!t.uri.startsWith('spotify:track:')) continue;
      if (t.playback && t.playback.play_uri) playUris.set(t.uri, t.playback.play_uri);
      songs.push({ title: t.name, artist: (t.creators || []).map(c => c.name).join(', '), uri: t.uri });
    }
    cursor = data.pagination && data.pagination.next_cursor;
  } while (cursor);
  say();
  if (!songs.length) throw new Error('No he trobat cançons en aquesta playlist.');
  setSongs(songs);
}

async function play(song) {
  let uri = playUris.get(song.uri);
  if (!uri) {
    const data = await spotify('get_entity', { uris: [song.uri], language: 'ca' });
    uri = data.entities[0] && data.entities[0].playback && data.entities[0].playback.play_uri;
    if (!uri) throw new Error('Aquesta cançó no es pot reproduir.');
    playUris.set(song.uri, uri);
  }
  const device = $('device').value;
  await spotify('start_playback', { play_uri: uri, ...(device && { target_device_id: device }) });
}

async function loadDevices() {
  if (!mcp) return;
  const data = await spotify('get_devices');
  const current = $('device').value;
  const devices = data.devices || [];
  $('device').replaceChildren(new Option('El que estigui actiu', ''), ...devices.map(d => new Option(d.name, d.id)));
  if (devices.some(d => d.id === current)) $('device').value = current;
}

async function printCards() {
  if (!state.cards.length) throw new Error('Primer genera els cartrons.');
  const css = await (await fetch('estil.css')).text();
  const data = `<!doctype html><html lang="ca"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Cartrons</title><style>${css}</style></head><body><section id="cards"><div id="sheet">${$('sheet').innerHTML}</div></section></body></html>`;
  await downloads.save({ filename: 'cartrons-bingo.html', data });
}

const pause = () => spotify('pause_playback');

async function initSpotify() {
  $('load').onclick = run(loadSongs);
  const use = name => window.claude ? window.claude.use(name) : Promise.resolve(null);
  use('downloads').then(d => { downloads = d; $('print').hidden = !d; });
  mcp = await use('mcp');
  if (!mcp) { $('conn').textContent = 'Spotify no està disponible en aquesta vista. Pots enganxar la llista a sota.'; return; }
  $('spotify').hidden = false;
  await loadPlaylists();
  $('conn').hidden = true;
}
