import Peer from "peerjs";
import { activeTask, act, lobby, tick, drop, giver, clean } from "./rules";
const colors = [
  "#70f7cd",
  "#ff9bb5",
  "#ffd479",
  "#a1bcff",
  "#deacff",
  "#ff9e73",
  "#7be5ff",
  "#daf479",
  "#ef8aff",
  "#71b3ff",
  "#febae8",
  "#fff7c7",
];
export const animals = Array.from("🐱🦊🐼🐸🐙🐥🐨🦁🐧🐳🐯🐰");
export const randomCode = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(6)),
    (x) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[x % 32],
  ).join("");
async function identify(token) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
export function room({ code, name, avatar, create, resume }, render, status) {
  const saved = resume ? JSON.parse(sessionStorage.trailV3 || "null") : null;
  const token = saved?.token || crypto.randomUUID();
  let state = saved?.state,
    me,
    peer,
    upstream,
    stopped = false,
    leader = false,
    attempt = 0,
    disclosures = {},
    secret = saved?.secret,
    clock = 0,
    lastContact = Date.now(),
    pending;
  const links = new Map();
  const address = "arcadia-prism-v3-" + code;
  const person = (id, name, avatar) => ({
    id,
    name,
    avatar,
    color: colors.find((c) => !state?.players.some((p) => p.color === c)),
    online: true,
  });
  const send = (c, m) => {
    if (c?.open) c.send(m);
  };
  const save = () =>
    (sessionStorage.trailV3 = JSON.stringify({ token, state, secret }));
  function paint() {
    if (!state || stopped) return;

    if (!secret || secret.match !== state.match) {
      secret = {
        match: state.match,
        targets: Array.from({ length: 2 }, () =>
          Math.floor(Math.random() * 101),
        ),
        drafts: ["", ""],
      };
    }
    const job = state.phase === "prepare" ? activeTask(state, me) : null;
    if (job?.refreshed && !secret.rerolled?.[job.slot]) {
      secret.rerolled ??= [];
      secret.rerolled[job.slot] = true;
      secret.targets[job.slot] = Math.floor(Math.random() * 101);
      secret.drafts[job.slot] = "";
    }
    if (
      pending?.phase === "prepare" &&
      (job?.slot !== pending.slot || !!job.refreshed !== pending.refreshed)
    )
      pending = null;
    if (secret.turn !== state.turn) {
      secret.turn = state.turn;
      delete secret.value;
      if (state.phase !== "prepare" && giver(state) === me && state.jobs.length)
        secret.value = secret.targets[state.jobs[0].slot];
    }
    if (
      pending &&
      (state.turn !== pending.turn ||
        state.phase !== pending.phase ||
        state.locked.includes(me))
    )
      pending = null;
    save();
    render(state, me, secret, leader, clock);
    if (state.phase === "collect") disclose();
  }
  function disclose() {
    if (
      secret?.turn === state.turn &&
      secret.value != null &&
      (giver(state) === me || state.locked.includes(me))
    )
      queueMicrotask(() => {
        if (!stopped && state.phase === "collect")
          command("open", secret.value);
      });
  }
  function publish() {
    if (!leader || stopped) return;
    if (state.phase !== "collect") disclosures = {};
    for (const c of links.values()) send(c, { state, now: Date.now() });
    paint();
  }
  function command(type, value) {
    if (!state || stopped) return;
    if (type === "lock") {
      if (state.locked.includes(me) || pending?.type === "lock") return;
      secret.value = value;
      value = undefined;
      save();
    }
    const m = { type, value, phase: state.phase, turn: state.turn };
    if (state.phase === "prepare") {
      const job = activeTask(state, me);
      if (!job || pending) return;
      m.slot = job.slot;
      m.refreshed = !!job.refreshed;
    }
    if (leader) {
      if (act(state, me, m, disclosures)) publish();
    } else {
      if (type === "lock" || type === "clue" || type === "refresh") pending = m;
      send(upstream, m);
    }
  }
  function offline(id, c) {
    if (links.get(id) !== c || stopped) return;
    links.delete(id);
    const p = state.players.find((p) => p.id === id);
    if (p) {
      p.online = false;
      p.until = Date.now() + 45000;
      publish();
    }
  }
  function accept(c) {
    const { key, player, icon } = c.metadata || {};
    if (typeof key !== "string" || key.length !== 36) return c.close();
    const opened = async () => {
      const id = await identify(key);
      if (!leader || !c.open || stopped) return;
      const refuse = (error) => {
        send(c, { error });
        setTimeout(() => c.close(), 600);
      };
      let p = state.players.find((p) => p.id === id);
      if (id === me) return refuse("This player is already hosting.");
      if (!p) {
        if (state.phase !== "lobby")
          return refuse("This match has started. Join after it ends.");
        if (state.players.length >= 12) return refuse("This room is full.");
        const base = clean(player, 20) || "Guest";
        let label = base,
          n = 2;
        while (
          state.players.some(
            (p) => p.name.toLowerCase() === label.toLowerCase(),
          )
        )
          label = base.slice(0, 16) + " " + n++;
        p = person(
          id,
          label,
          Number.isInteger(icon) && animals[icon] ? icon : 0,
        );
        state.players.push(p);
      }
      p.online = true;
      delete p.until;
      const old = links.get(id);
      links.set(id, c);
      old?.close();
      let count = 0,
        start = Date.now();
      c.last = Date.now();
      c.on("data", (m) => {
        if (links.get(id) !== c || !leader || stopped) return;
        const now = Date.now();
        if (now - start > 1000) {
          start = now;
          count = 0;
        }
        if (++count > 12) return;
        c.last = now;
        if (m?.type === "ping") return send(c, { pong: now });
        if (m?.type === "leave") {
          links.delete(id);
          drop(state, id);
          publish();
          c.close();
          return;
        }
        if (act(state, id, m, disclosures)) publish();
      });
      c.on("close", () => offline(id, c));
      c.on("error", () => offline(id, c));
      publish();
    };
    c.on("open", opened);
  }
  function stop(clear = true) {
    stopped = true;
    clearInterval(loop);
    clearTimeout(retry);
    peer?.destroy();
    if (clear) sessionStorage.removeItem("trailV3");
  }
  function fail(msg) {
    stop();
    status(msg, true);
  }
  let retry,
    connecting = false;
  function restart() {
    if (stopped || connecting) return;
    connecting = true;
    leader = false;
    upstream = null;
    clearTimeout(retry);
    const old = peer;
    peer = null;
    links.clear();
    old?.destroy();
    if (++attempt >= (state ? 8 : 2))
      return fail(
        "Could not reach the lobby. Check the code and your connection.",
      );
    status(state ? "Reconnecting to your room…" : "Trying again…");
    const idx =
      state?.players
        .filter((p) => p.id !== state.host)
        .findIndex((p) => p.id === me) ?? 0;
    retry = setTimeout(
      () => {
        connecting = false;
        connect(!!state || create);
      },
      state ? 1200 + Math.max(idx, 0) * 550 : 900,
    );
  }
  function connect(claim) {
    if (stopped) return;
    const client = (peer = new Peer(claim ? address : crypto.randomUUID()));
    const active = () => !stopped && client === peer;
    clearTimeout(retry);
    retry = setTimeout(() => {
      if (active()) restart();
    }, 14500);
    client.on("error", (e) => {
      if (!active()) return;
      if (e.type === "unavailable-id" && claim) {
        if (!state) return fail("Code already in use. Try hosting again.");
        peer = null;
        client.destroy();
        connect(false);
        return;
      }
      if (leader && e.type === "webrtc") return;
      restart();
    });
    client.on("disconnected", () => {
      if (active() && leader) {
        try {
          client.reconnect();
        } catch {
          restart();
        }
      }
    });
    client.on("connection", (c) =>
      active() && leader ? accept(c) : c.close(),
    );
    client.on("open", () => {
      if (!active()) return;
      if (claim) {
        clearTimeout(retry);
        attempt = 0;
        leader = true;
        clock = 0;
        links.clear();
        disclosures = {};
        if (!state) state = lobby(code, person(me, name, avatar));
        state.host = me;
        for (const p of state.players) {
          p.online = p.id === me;
          if (!p.online) p.until = Date.now() + 45000;
        }
        publish();
        return;
      }
      const c = (upstream = client.connect(address, {
        reliable: true,
        metadata: { key: token, player: name, icon: avatar },
      }));
      c.on("data", (m) => {
        if (!active() || !m) return;
        if (m.error) return fail(m.error);
        if (m.retire === state?.host && state && m.retire) {
          drop(state, m.retire);
          save();
          restart();
          return;
        }
        lastContact = Date.now();
        if (m.pong) return;
        if (m.state?.code !== code || !m.state.players.some((p) => p.id === me))
          return;
        clearTimeout(retry);
        attempt = 0;
        state = m.state;
        clock = m.now - Date.now();
        paint();
      });
      c.on("close", () => {
        if (active()) restart();
      });
      c.on("error", () => {
        if (active()) restart();
      });
    });
  }
  let pulse = 0;
  const loop = setInterval(() => {
    if (stopped || !state || connecting) return;
    const now = Date.now();
    if (leader) {
      let changed = false;
      for (const p of [...state.players]) {
        const c = links.get(p.id);
        if (c && now - c.last > 14000) {
          offline(p.id, c);
          c.close();
        }
        if (!p.online && now >= p.until) {
          drop(state, p.id);
          changed = true;
        }
      }
      if (tick(state, disclosures, now) || changed) publish();
    } else if (upstream?.open && now - pulse > 1800) {
      pulse = now;
      send(upstream, { type: "ping" });
      if (pending) send(upstream, pending);
      if (state.phase === "collect") disclose();
      if (now - lastContact > 18000) restart();
    }
  }, 250);
  identify(token).then((id) => {
    me = id;
    connect(create || saved?.state.host === id);
  });
  return {
    draft(index, text) {
      secret.drafts[index] = text;
      save();
    },
    command,
    settings(cfg) {
      if (leader && state.phase === "lobby") {
        state.cfg = cfg;
        publish();
      }
    },
    leave() {
      if (leader) for (const c of links.values()) send(c, { retire: me });
      send(upstream, { type: "leave" });
      stop();
    },
    suspend() {
      stop(false);
    },
  };
}
