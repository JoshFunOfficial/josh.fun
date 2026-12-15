# josh.fun

A browser arcade of five original games, each drawn in its own art style.

| Game | Genre | Style |
|---|---|---|
| Beat Block | Rhythm platformer | Bauhaus poster |
| Lantern Lane | Three-lane endless runner | Lantern-lit night market |
| Deepdown | Incremental mining | Pixel art |
| Koi Pond | Idle | Watercolour garden |
| Kapow City | Arena shooter | Comic book |

## Play

Open `index.html` in a browser. It holds the whole site, every game included, so it works on its own and on any static host.

## Edit

- `games/*.html`: one file per game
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
