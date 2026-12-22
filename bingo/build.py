import re
rank_tab = '<button data-tab="rank">4. Rànquing</button>'
h = open('index.html').read()
if 'data-tab="rank"' not in h:
    h = h.replace('<button data-tab="play">3. Jugar</button>', '<button data-tab="play">3. Jugar</button>\n    ' + rank_tab)
    h = h.replace('</main>', '''<section id="rank" class="noprint">
  <div class="box">
    <h2>Apunta els jugadors</h2>
    <label>Nom <input id="player-name" maxlength="30" autocomplete="off"></label>
    <button id="add-player" class="primary">Apuntar</button>
  </div>
  <div class="box">
    <h2>Rànquing</h2>
    <p class="hint">Es calcula sol amb les cançons ja revelades, suposant que tothom marca bé el seu cartró.</p>
    <ol id="ranking"></ol>
  </div>
</section>
</main>''')
    h = h.replace('<script src="app.js"></script>', '<script src="spotify-web.js"></script>\n<script src="app.js"></script>')
    open('index.html', 'w').write(h)

# artefacte.html: la mateixa pàgina, amb Spotify a través del connector de Claude.
a = h.index('  <div class="box">\n    <h2>Des de Spotify'); b = h.index('  <div class="box">\n    <h2>O enganxa la llista')
art = h[:a] + '''  <div class="box">
    <h2>Des de Spotify</h2>
    <p id="conn">Connectant amb el teu Spotify…</p>
    <div id="spotify" hidden>
      <label>Les meves playlists <select id="playlists"></select></label>
      <label>O enganxa l'enllaç d'una playlist <input id="link" placeholder="https://open.spotify.com/playlist/…"></label>
      <button id="load" class="primary">Carregar cançons</button>
    </div>
  </div>
''' + h[b:]
art = re.sub(r'  <!--mobils-->.*?<!--/mobils-->\n', '', art, flags=re.S)
art = re.sub(r'<script src="(qr|supabase|online)\.js"></script>\n', '', art)
art = art.replace('>Imprimir / PDF<', ' hidden>Baixar per imprimir<')
art = art.replace('<label class="inline"><input type="checkbox" id="random-start"> Començar a mitja cançó</label>', '<p class="hint">Si no sona, obre Spotify, posa qualsevol cançó, pausa-la i torna aquí. Spotify mostra el títol: que no vegin la teva pantalla.</p>')
art = art.replace('<title>Bingo musical</title>', '<title>Bingo musical</title>\n<meta name="claude:search" content="Bingo musical amb playlists de Spotify: cartrons amb cançons, reproducció a l\'atzar, jugadors amb nom i rànquing. Music bingo game in Catalan.">')
art = art.replace('spotify-web.js', 'spotify-claude.js')
open('artefacte.html', 'w').write(art)
