# Arcadia

[Open Arcadia](https://arcadia-eta-eight.vercel.app) · [Design notes](DESIGN.md)

Arcadia is a mobile-first library for games you can play with friends. This release lets you browse six illustrated game previews, save favorites, and create or join a peer-to-peer lobby. **The games themselves are still in development.**

![Pixel-art sunset over Arcadia’s lake](public/dusk.png)

## Try a lobby

1. Open Arcadia on two devices. Tap the profile in the top right to choose a display name on each device.
2. On the first device, select **Host lobby**, choose a game, and confirm. Tap the six-character code to copy it.
3. On the second device, select **Join lobby** and enter the code. Both devices should show the same roster.
4. Keep the host tab open and in the foreground. Refreshing or closing it ends the lobby.

Anyone with the code can join while space remains. Share it only with invited players. If joining times out, check the code and host tab, then try another network. Some networks block WebRTC connections.

## Run locally

Use Node.js 24 and npm. No API keys or application server are required.

```sh
git clone https://github.com/NotSanti/Arcadia.git
cd Arcadia
npm ci
npm run dev
```

Open the local URL printed by Vite. For a production build, run `npm run build`. Vercel serves the generated `dist/` directory over HTTPS.

## Test the interface and connections

The Playwright scripts expect Chromium at `/usr/bin/chromium`. Run each check in a separate terminal from its corresponding server.

| Check | Start the server | Run the check |
| --- | --- | --- |
| Layout, search, favorites and dialogs | `npm run build && npx vite preview --port 4173` | `node ui-test.mjs` |
| Host, join and leave with two browser contexts | `npm run dev -- --port 5173` | `node check.mjs` |

The second check needs internet access and a network that allows WebRTC.

## How it works

- **Lobby connections** use PeerJS Cloud for signaling and WebRTC data channels for player updates. The host browser manages the roster. External connectivity services help peers connect, and participants may learn each other’s IP addresses.
- **Browser storage** keeps the display name and favorites in `localStorage` and the current room snapshot in `sessionStorage`. The snapshot cannot restore a disconnected lobby.
- **Interface** and lobby logic live in `src.js`. Styles live in `style.css`. The artwork is checked into `public/`. To regenerate it, install Pillow and run `python artwork.py`.
