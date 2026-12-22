const test = require('node:test');
const assert = require('node:assert');
const { parseSongs, uniqueSongs, makeCards, checkCard } = require('./logica.js');

test('llegeix i treu duplicats', () => {
  const songs = uniqueSongs(parseSongs('Queen - Bohemian Rhapsody\n\nqueen - bohemian rhapsody\nImagine'));
  assert.equal(songs.length, 2);
  assert.deepEqual(songs[1], { title: 'Imagine', artist: '' });
});

test('cartrons diferents, sense repetits i amb centre lliure', () => {
  const cards = makeCards(40, 50, 5);
  assert.equal(new Set(cards.map(c => [...c].sort().join())).size, 50);
  for (const c of cards) {
    assert.equal(c.length, 25);
    assert.equal(c[12], -1);
    assert.equal(new Set(c).size, 25);
  }
});

test('avisa si no hi ha prou cançons', () => {
  assert.throws(() => makeCards(10, 1, 4), /almenys 16/);
  assert.throws(() => makeCards(9, 2, 3), /diferents/);
});

test('línia i bingo', () => {
  const card = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  assert.equal(checkCard(card, new Set([0, 1]), 3).line, false);
  assert.equal(checkCard(card, new Set([2, 4, 6]), 3).line, true);
  assert.equal(checkCard(card, new Set(card), 3).bingo, true);
});
