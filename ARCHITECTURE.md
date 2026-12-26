# Prism Trail

## Interaction plan

Replace the six sample entries with a single playable cartridge. Keep Arcadia's existing Vite shell, profile, mint primary actions, glass sheets, pixel-art dusk scenes, invitation codes and Vercel domain. Use a stepped semicircular SVG dial with pointer capture, keyboard slider semantics and a synthesized mechanical click. Trigger vibration when the browser supports it. Respect reduced motion.

## State and fairness

Lobby → parallel clue writing → guessing → collection → reveal → standings → next guess or final results. Freeze the roster and settings at start. Rotate from a random first seat, once per seat per rotation. Draw a genre uniformly among nonempty packs and remove the drawn pair. Reject games longer than the unique pool. Resolve deadlines before accepting input. Exclude the giver from scoring, charge a missing guess 100 distance and zero points, break ties on cumulative distance over equal opportunities, and keep joint winners. Players work in parallel, each progressing through two individual four-minute writing windows. The host validates the slot and refresh status before accepting a command. A refresh preserves the deadline and excludes previously assigned pairs. Expired slots advance without awarding points. The two private targets and drafts persist locally across reloads. Each guess phase ends after four minutes or all eligible locks. Score a round once and derive standings from immutable results.

## Trust boundary

A server deployment would keep rooms, room_players, games, game_rounds, round_secrets, round_guesses, player_scores, genres, topics and room_genres separate. Scope reads to authenticated members, deny direct client writes and all secret reads, return the target only to the active giver via authenticated RPC. Lock the room row before transition, use unique game/round/seat keys and publish only projected state. A browser-only installation must explicitly disclose the different trust model. Never put the pre-reveal target into shared room state.

## Selected browser-only implementation

One PeerJS endpoint per room owns the public state machine. Each seat has a private reconnect token in session storage and a public digest. Bind commands to a connection, phase and turn. The giver retains the random target locally. Guessers announce locks without values. A short collection phase requests disclosures after locking closes. The coordinator checks ranges and derives history. Peers checkpoint public snapshots for recovery. A surviving player can reclaim the room address and resume from the latest received snapshot. This is best effort, without distributed consensus. A modified browser could lie about its own disclosure or a malicious coordinator could manipulate scores. Play with trusted friends.

If a player leaves permanently, remove their pending turns and retain earned points. Return to the lobby if fewer than two remain. A temporary loss gets a grace period. The lobby is ephemeral. Never run a backend or require accounts.
