# josh.fun

A browser arcade of six original games, each drawn in its own art style.

| Game | Genre | Style |
|---|---|---|
| Sodium | Tactical first-person shooter, bots and online lobbies | Realistic dusk depot (three.js) |
| Beat Block | Rhythm platformer | Bauhaus poster |
| Lantern Lane | Three-lane endless runner | Lantern-lit night market |
| Deepdown | Incremental mining | Pixel art |
| Koi Pond | Idle | Watercolour garden |
| Kapow City | Arena shooter | Comic book |

## Play

Open `index.html` in a browser. It holds the whole site, every game included, so it works on its own and on any static host.

## Edit

- `games/*.html`: one file per game
- `src/sodium/*.js` and `src/sodium/shell.html`: Sodium's source; `build.py` assembles them with `src/vendor/three.min.js` into `games/sodium.html`
- `src/hub.html`: the home page
- `src/social.js`: accounts, friends and leaderboards
- `covers/*.jpg`: card images

After changing any of them, rebuild the single-file site (needs Python 3 with Pillow):

```bash
python3 build.py
```

Progress and best scores are saved in each player's browser.

## Friends and leaderboards

Players can sign in with Google, pick a username, add friends and compare best scores. This runs on Firebase (Authentication and Firestore) and stays hidden until it is set up:

1. Create a project at console.firebase.google.com and add a Web app. Copy its config values into `src/firebase-config.json`, for example `{"apiKey": "...", "authDomain": "...", "projectId": "...", "appId": "..."}`. These values are public by design; the security rules protect the data.
2. In Authentication, turn on the Google sign-in provider, and under Settings > Authorized domains add the site's domain (for example `joshfunofficial.github.io`).
3. Create a Firestore database in production mode, then paste `firestore.rules` into its Rules tab and publish.
4. Run `python3 build.py` and push.

Sign-in only works on the live site, not from a file opened on your computer. Scores come from each player's own browser, so the rules limit them to sensible ranges but can't stop someone determined to fake one.

## Sodium online play

Sodium's online lobbies use the same Firebase project. Lobby codes and connection offers go through Firestore; the match itself runs peer to peer over WebRTC, with the lobby's host running the match. After updating `firestore.rules`, paste it into the Firebase console again and publish, since it now includes the lobby rules.

Bots and offline matches work without Firebase. Players on some strict networks (some school, office or mobile networks) may not be able to connect to each other, since there is no relay (TURN) server.
