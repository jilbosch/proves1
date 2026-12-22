// Funcions pures del joc (sense DOM), per poder-les provar.
function parseSongs(text) {
  return text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
    const i = l.indexOf(' - ');
    return i < 0 ? { title: l, artist: '' } : { artist: l.slice(0, i).trim(), title: l.slice(i + 3).trim() };
  });
}

function uniqueSongs(songs) {
  const seen = new Set();
  return songs.filter(s => {
    const k = (s.artist + '|' + s.title).toLowerCase();
    return !seen.has(k) && seen.add(k);
  });
}

function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Cada cartró és una llista d'índexs de cançó; -1 és la casella lliure. No n'hi ha dos amb les mateixes cançons.
function makeCards(total, count, size) {
  const free = size === 5;
  const need = size * size - (free ? 1 : 0);
  if (total < need) throw new Error(`Calen almenys ${need} cançons per a cartrons de ${size}×${size}; en tens ${total}.`);
  const all = [...Array(total).keys()];
  const seen = new Set();
  const cards = [];
  for (let tries = 0; cards.length < count && tries < count * 100; tries++) {
    const card = shuffle(all).slice(0, need);
    const key = card.slice().sort((a, b) => a - b).join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    if (free) card.splice(12, 0, -1);
    cards.push(card);
  }
  if (cards.length < count) throw new Error('No hi ha prou cançons per fer tants cartrons diferents.');
  return cards;
}

function checkCard(card, played, size) {
  const hit = card.map(i => i === -1 || played.has(i));
  const idx = [...Array(size).keys()];
  const lines = [
    ...idx.map(r => idx.map(c => r * size + c)),
    ...idx.map(c => idx.map(r => r * size + c)),
    idx.map(i => i * size + i),
    idx.map(i => i * size + size - 1 - i),
  ];
  return { hit, line: lines.some(l => l.every(p => hit[p])), bingo: hit.every(Boolean) };
}

// Qui ha fet bingo primer, després qui ha fet línia primer, després més encerts.
function ranking(players, cards, order, size) {
  return players.filter(p => cards[p.card]).map(p => {
    const played = new Set();
    let line = 0, bingo = 0;
    order.forEach((song, i) => {
      played.add(song);
      const r = checkCard(cards[p.card], played, size);
      if (r.line && !line) line = i + 1;
      if (r.bingo && !bingo) bingo = i + 1;
    });
    return { ...p, line, bingo, hits: cards[p.card].filter(s => played.has(s)).length };
  }).sort((a, b) => (a.bingo || Infinity) - (b.bingo || Infinity) || (a.line || Infinity) - (b.line || Infinity) || b.hits - a.hits || 0);
}

if (typeof module !== 'undefined') module.exports = { parseSongs, uniqueSongs, shuffle, makeCards, checkCard, ranking };
