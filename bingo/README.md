# Bingo musical

Web estàtica: carregues una playlist de Spotify (o enganxes una llista), generes cartrons per imprimir i fas sonar les cançons a l'atzar.

## Obrir-la

    cd bingo
    python3 -m http.server 8000

Obre http://127.0.0.1:8000/ (no `localhost`: Spotify no l'accepta). També es pot penjar a qualsevol hosting amb HTTPS.

## Connectar Spotify (un sol cop)

1. A https://developer.spotify.com/dashboard crea una app i marca **Web API**.
2. A *Redirect URIs* posa exactament l'adreça que mostra la web (per exemple `http://127.0.0.1:8000/`).
3. Copia el **Client ID** a la web. El *Client Secret* no cal.

Límits de Spotify per a apps en mode desenvolupament: el propietari necessita Premium, hi poden entrar com a molt 5 comptes (els has d'afegir a *User Management*) i només es poden llegir playlists pròpies o col·laboratives. Per jugar només s'ha de connectar qui fa de presentador.

## Jugadors i rànquing

A la pestanya *Rànquing* el presentador apunta els noms; cadascú rep un número de cartró i la classificació es calcula sola.

## Jugar amb els mòbils

A *Rànquing* → *Obrir inscripcions* surt un QR. Cada jugador hi posa el nom a `jugador.html`, rep el cartró al mòbil i marca les cançons; no cal imprimir. La web ha d'estar en un lloc públic amb HTTPS.

Les dades són al projecte de Supabase `bingo-musical` (`supabase.sql`). Les partides de més de 30 dies s'esborren quan se'n crea una de nova.

## Versió artefacte de Claude

`artefacte.html` + `spotify-claude.js` fan servir el connector de Spotify de Claude (no cal Client ID). `artefacte.html` es genera amb `python3 build.py` a partir d'`index.html`.

## Proves

    node --test
