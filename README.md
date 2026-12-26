# Playroom

Mobile-first static game catalog with six illustrated lobby placeholders. No gameplay yet.

Run `npm ci` then `npm run dev`. Run `npm run build` and publish `dist` over HTTPS on Vercel. With the dev server running on localhost port 5173, `node check.mjs` exercises two Chromium contexts using /usr/bin/chromium and live PeerJS signaling.

Display name and favorites use localStorage. The current room snapshot uses sessionStorage. The host tab owns the roster. Keep it open and foregrounded. Reloading ends the connection. Codes are invitations and anyone with a code can join.

PeerJS Cloud handles discovery and signaling. WebRTC uses external ICE services for connectivity. There is no application server or database. Network filtering, service outages, and mobile sleep can interrupt connections. Participants may learn one another’s IP addresses.
