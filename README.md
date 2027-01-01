# Kierki

The Polish card game Kierki for one person against three computer players, in the browser.
Every kind of round has its own animated world, card design and capture effect.

## Play it

There is nothing to install or build. Serve the folder with any web server and open `index.html`:

```bash
python3 -m http.server 8000
```

It also runs as it is on a static host such as GitHub Pages.

## Rules

Based on the four-player variant in the [Polish Wikipedia article](https://pl.wikipedia.org/wiki/Kierki), with these house rules:

- In rounds 1-7 a heart may be led only when hearts are all you have left.
- Round 6 counts the 3rd, 7th and last trick, 50 points each.
- Loteryjka always starts with the 8 of hearts, and only eights start a row.

In the trump rounds the dealer names the trump from their first five cards and the player on the dealer's left leads.
A full game adds up to zero across the four players.

## Files

| File | What it does |
|---|---|
| `engine.js` | The rules. Plain JSON state, no browser code, so a server can run it too |
| `ai.js` | Computer players. They see only what their seat may see |
| `app.js` | The table, menus and game flow |
| `art.js` | Card faces and portraits |
| `world.js` | Animated backgrounds (WebGL shader) |
| `fx.js` | Particles and capture effects |
| `sound.js` | Synthesised sound |

## Test

```bash
node test/engine.test.js
```
