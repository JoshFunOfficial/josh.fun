# josh.fun

Recess, a browser arcade of five original games, each drawn in its own art style.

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
- `covers/*.jpg`: card images

After changing any of them, rebuild the single-file site (needs Python 3 with Pillow):

```bash
python3 build.py
```

Progress and best scores are saved in each player's browser.
