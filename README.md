# Arcadia

[Open Arcadia](https://arcadia-eta-eight.vercel.app) · [Game architecture](ARCHITECTURE.md) · [Design notes](DESIGN.md)

Arcadia is a mobile-first game library for friends. Its first game, **Prism Trail**, is an individual spectrum guessing game for 3–12 players. Bring a phone or a browser for each player. No account is needed.

<img src="public/prism.png" alt="A crystal splitting light above a pixel forest" width="512">

## Play a match

1. Choose **Host lobby**, set a name and avatar, then share the invitation link or six-character code. Friends can use **Join lobby**.
2. Open **Edit** to pick genres, set the number of rotations, change the timers or add your own pairs. You can mix 17 genres and 204 original topics. A game needs at least one distinct topic per round.
3. The first clue giver is chosen at random. Only that player sees the hidden target. For a spectrum from “Pocket sized” to “Room sized”, a clue might be “a folding bike”. Avoid giving the actual number.
4. Everyone else moves a marker independently using touch, mouse, arrow keys or the plus and minus controls. Select **Lock in guess** when ready. Guesses stay private until the guessing phase closes.
5. After the reveal, the host advances from the standings. Each player gives one clue per rotation. The highest score wins. Lower average distance breaks ties, and players still tied share the win.

| Points | Classic distance | Relaxed | Expert |
| --- | --- | --- | --- |
| 4 | ≤3% | ≤5% | ≤1% |
| 3 | ≤7% | ≤10% | ≤4% |
| 2 | ≤12% | ≤16% | ≤8% |
| 1 | ≤18% | ≤24% | ≤12% |
| 0 | >18% | >24% | >12% |

Distance is measured on the entire 0–100 track. A perfect guess hits the exact target. A missed guess earns zero points and counts as a distance of 100. The clue giver sits out scoring that round. Missing clues or missing targets trigger a replacement turn.

## Connectivity and privacy

Use a recent browser over HTTPS or localhost. Play with people you trust. Anyone with the code can join an open room. PeerJS Cloud handles signaling. WebRTC data channels carry game updates. External ICE services may help connect peers, and participants may learn one another's IP addresses. There is no app backend or database. A modified browser could cheat.

Keep the game in the foreground. The host browser coordinates play. Reloading the same tab attempts to reclaim your seat using session storage. After a disconnect, the room holds your seat for 45 seconds. A remaining browser attempts to take over if the host leaves. Host migration is best effort. If fewer than three players remain during a match, the game returns to the lobby. If all tabs close, there is no persistent server to keep the room alive.

If a connection fails, check the host is online and try another network. Some corporate, school or cellular networks block peer connections. Names, avatars and favorites use local storage. Room snapshots and your private turn value use session storage.

## Development

Use Node.js 24 and npm.

```sh
git clone https://github.com/NotSanti/Arcadia.git
cd Arcadia
npm ci
npm test
npm run dev
```

Run the following from a second terminal with the dev server on port 5173. Browser checks expect Chromium at `/usr/bin/chromium`.

| Command | Coverage |
| --- | --- |
| `APP_URL=http://localhost:5173 node ui-test.mjs` | Library, responsive layouts, profile, favorites and entry dialogs |
| `SIMULATE_PEERS=1 node check.mjs` | Three browser tabs, test-only transport, reload, a complete match and host migration |
| `node check.mjs` | Same flow with real PeerJS signaling and WebRTC, requires a compatible network |

The simulated transport uses Playwright request interception only on the Vite dev server. Production always uses PeerJS. Run `npm run build` for the Vercel static output in `dist/`.

The library and game views live in `src.js`. Change game logic in `rules.js`, connectivity in `room.js`, and genre packs in `topics.js`. The pixel art is checked into `public/`. To regenerate it, install Pillow and run `python artwork.py`.
