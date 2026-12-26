# Arcadia

[Open Arcadia](https://arcadia-eta-eight.vercel.app) · [Game architecture](ARCHITECTURE.md) · [Design notes](DESIGN.md)

Arcadia is a mobile-first game library for friends. Its first game, **Prism Trail**, is an individual spectrum guessing game for 2–12 players. Bring a phone or a browser for each player. No account is needed.

<img src="public/prism.png" alt="A crystal splitting light above a pixel forest" width="512">

## Play a match

1. Choose **Host lobby**, set a name and avatar, then share the invitation link or six-character code. Friends can use **Join lobby**.
2. Open **Edit** to choose from 17 genres and 204 topics, add your own pairs, or change the scoring difficulty and reveal speed. Pick enough topics for two rounds per player.
3. Each player writes two clues, one at a time. You have four minutes per clue. Submit the first to see the second. You can refresh each spectrum once for a new genre and target. The timer keeps running and your draft is cleared. If no other selected genre has an unused pair, refresh draws from the other built-in genres. Only you see your targets. Aim for the teal center. For example, between “Pocket sized” and “Room sized”, you might write “a folding bike”. After everyone finishes, two rotations begin. If time runs out on a clue, its round is skipped without scoring or sharing the draft.
4. For each friend's clue, tap or drag the half-circle dial, or use the arrow keys. The needle clicks at each step. Toggle sound and vibration separately on supported devices. Select **Lock in guess** when ready. The round closes when everyone guessing has locked in or four minutes have passed.
5. Check the colored markers and points at reveal. The host advances from the standings. Each clue appears once, so a two-player match has four rounds. Highest total wins. Lower average distance breaks ties, and players still tied share the win.

| Points | Classic distance | Relaxed | Expert |
| --- | --- | --- | --- |
| 4 | ≤3% | ≤5% | ≤1% |
| 3 | ≤7% | ≤10% | ≤4% |
| 2 | ≤12% | ≤16% | ≤8% |
| 1 | ≤18% | ≤24% | ≤12% |
| 0 | >18% | >24% | >12% |

Distance is measured on the entire 0–100 track. A perfect guess hits the exact target. A missed guess earns zero points and counts as a distance of 100. The clue giver sits out scoring that round. The room waits for a disconnected clue giver to rejoin during the recovery window.

## Connectivity and privacy

Use a recent browser over HTTPS or localhost. Play with people you trust. Anyone with the code can join an open room. PeerJS Cloud handles signaling. WebRTC data channels carry game updates. External ICE services may help connect peers, and participants may learn one another's IP addresses. There is no app backend or database. A modified browser could cheat.

Keep the game in the foreground. The host browser coordinates play. Reloading the same tab attempts to reclaim your seat using session storage. After a disconnect, the room holds your seat for 45 seconds. A remaining browser attempts to take over if the host leaves. Host migration is best effort. If fewer than two players remain during a match, the game returns to the lobby. If all tabs close, there is no persistent server to keep the room alive.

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
| `PLAYERS=2 SIMULATE_PEERS=1 node check.mjs` | Two players, four rounds, simulated transport |
| `SIMULATE_PEERS=1 node check.mjs` | Three browser tabs, test-only transport, reload, a complete match and host migration |
| `node check.mjs` | Same flow with real PeerJS signaling and WebRTC, requires a compatible network |

The simulated transport uses Playwright request interception only on the Vite dev server. Production always uses PeerJS. Run `npm run build` for the Vercel static output in `dist/`.

The library and game views live in `src.js`. Change game logic in `rules.js`, connectivity in `room.js`, and genre packs in `topics.js`. The pixel art is checked into `public/`. To regenerate it, install Pillow and run `python artwork.py`.
