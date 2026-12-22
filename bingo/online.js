// Partida amb mòbils, costat del presentador.
let sent = null, syncing = Promise.resolve();
const gameArgs = () => ({ p_code: state.game.code, p_key: state.game.key });

function syncPlayed(shown) {
  if (!state.game) return;
  const json = JSON.stringify(shown);
  if (json === sent) return;
  sent = json;
  const args = { ...gameArgs(), p_played: shown };
  syncing = syncing.then(() => rpc('bingo_host_played', args)).catch(e => { sent = null; say(e.message); });
}

async function refreshPlayers() {
  if (!state.game) return;
  const code = state.game.code;
  const data = await rpc('bingo_state', { p_code: code });
  if (!state.game || state.game.code !== code) return;
  if (JSON.stringify(data.players) !== JSON.stringify(state.players)) {
    state.players = data.players;
    save();
    renderRanking(shownSongs());
  }
  syncPlayed(shownSongs());
}

function showInvite() {
  const on = !!state.game;
  $('open-game').hidden = on;
  $('invite').hidden = !on;
  if (!on) return;
  const url = new URL('jugador.html?p=' + state.game.code, location.href).href;
  $('invite-code').textContent = state.game.code;
  $('invite-link').href = url;
  $('invite-link').textContent = url;
  const qr = qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  $('qr').src = qr.createDataURL(6, 12);
}

async function openGame() {
  if (!state.cards.length) throw new Error('Primer genera els cartrons.');
  const g = await rpc('bingo_create', {
    p_title: state.title.slice(0, 80), p_size: state.size,
    p_songs: state.songs.map(s => ({ title: s.title, artist: s.artist })), p_cards: state.cards,
  });
  // Els jugadors que ja estaven apuntats passen a la partida.
  const before = state.players;
  state.game = { code: g.code, key: g.key };
  state.players = [];
  sent = null;
  save();
  for (const p of before) await rpc('bingo_join', { p_code: g.code, p_name: p.name });
  showInvite();
  await refreshPlayers();
  render();
}

$('open-game').onclick = run(openGame);
$('copy-link').onclick = run(async () => {
  await navigator.clipboard.writeText($('invite-link').href);
  say('Enllaç copiat.');
});
showInvite();
syncPlayed(shownSongs());
setInterval(() => { if (!document.hidden) refreshPlayers().catch(e => say(e.message)); }, 4000);
