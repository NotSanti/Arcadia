import { genres, deck } from "./topics";
export const MIN_PLAYERS = 2;
export const defaults = {
  genres: [...genres],
  custom: false,
  pairs: [],
  level: "Classic",
  speed: 1,
};
export const bands = {
  Relaxed: [5, 10, 16, 24],
  Classic: [3, 7, 12, 18],
  Expert: [1, 4, 8, 12],
};
export const points = (distance, level = "Classic") =>
  [4, 3, 2, 1][bands[level].findIndex((n) => distance <= n)] || 0;
export const valid = (x) => Number.isInteger(x) && x >= 0 && x <= 100;
export const clean = (s, n) =>
  typeof s === "string"
    ? s
        .replace(/[\x00-\x1f\u202a-\u202e]/g, " ")
        .trim()
        .slice(0, n)
    : "";
export const poolSize = (cfg) =>
  deck(cfg).reduce((n, [, a]) => n + a.length, 0);
export const roundCount = (s) => 2 * s.players.length;
export const giver = (s) => s.order?.[0];
export const guessers = (s) => s.players.filter((p) => p.id !== giver(s));
export const round = (s) => s.history.length + 1;
export function lobby(code, player) {
  return {
    code,
    players: [player],
    host: player.id,
    phase: "lobby",
    jobs: [],
    cfg: structuredClone(defaults),
    history: [],
    turn: 0,
    deadline: 0,
    locked: [],
    order: [],
  };
}
export function rankings(s) {
  return s.players
    .map((p) => {
      const rows = s.history.flatMap((r) =>
        r.results.filter((x) => x.id === p.id),
      );
      const sum = (f) => rows.reduce((v, r) => v + f(r), 0);
      return {
        ...p,
        total: sum((x) => x.pts),
        avg: rows.length ? sum((x) => x.dist) / rows.length : 0,
        perfect: rows.filter((x) => x.dist === 0).length,
        best: Math.min(
          101,
          ...rows.filter((x) => x.value != null).map((x) => x.dist),
        ),
      };
    })
    .sort((a, b) => b.total - a.total || a.avg - b.avg);
}
const pick = (a) => Math.floor(Math.random() * a.length);
function phase(s, name, seconds = 0, now = Date.now()) {
  s.phase = name;
  s.deadline = seconds ? now + seconds * 1000 : 0;
  return true;
}

export function assignments(s, id) {
  return s.jobs.filter((j) => j.id === id);
}

const WRITE_MS = 240_000;
export function activeTask(s, id) {
  return s.jobs.find((j) => j.id === id && !j.clue && !j.expired);
}
export function ready(s, id) {
  return !activeTask(s, id);
}
const pairKey = (a, b) =>
  JSON.stringify([a.toLowerCase(), b.toLowerCase()].sort());
function refresh(s, j) {
  const used = new Set([
    ...s.discarded,
    ...s.jobs.map((t) => pairKey(t.left, t.right)),
  ]);
  function options(cfg) {
    return deck(cfg)
      .filter(([g]) => g !== j.genre)
      .map(([g, pairs]) => [
        g,
        pairs.filter(([l, r]) => !used.has(pairKey(l, r))),
      ])
      .filter(([, pairs]) => pairs.length);
  }
  let choices = options(s.cfg);
  if (!choices.length) choices = options(defaults);
  if (!choices.length) return false;
  const [genre, pairs] = choices[pick(choices)],
    [left, right] = pairs[pick(pairs)];
  s.discarded.push(pairKey(j.left, j.right));
  Object.assign(j, { genre, left, right, refreshed: true });
  return true;
}
function beginTurn(s, now) {
  if (!s.jobs.length) return phase(s, "final");
  const { genre, left, right, clue } = s.jobs[0];
  Object.assign(s, {
    turn: s.turn + 1,
    genre,
    left,
    right,
    clue,
    locked: [],
    notice: "",
  });
  if (s.jobs[0].expired) {
    s.history.push({
      genre,
      left,
      right,
      clue: "Time ran out",
      giver: s.players.find((p) => p.id === giver(s)).name,
      results: [],
      expired: true,
    });
    return phase(s, "scores");
  }
  return phase(s, "guess", 240, now);
}
function checkReady(s, now) {
  const active = s.players.map((p) => activeTask(s, p.id)).filter(Boolean);
  if (!active.length) return beginTurn(s, now);
  for (const job of active) job.until ??= now + WRITE_MS;
  s.deadline = Math.min(...active.map((j) => j.until));
  return true;
}
export function start(s, now = Date.now()) {
  if (
    !["lobby", "final"].includes(s.phase) ||
    s.players.length < MIN_PLAYERS ||
    s.players.some((p) => !p.online) ||
    poolSize(s.cfg) < roundCount(s)
  )
    return false;
  const ids = s.players.map((p) => p.id),
    i = pick(ids);
  s.order = Array.from(
    { length: roundCount(s) },
    (_, n) => ids[(n + i) % ids.length],
  );
  s.history = [];

  const pool = deck(s.cfg);
  s.jobs = s.order.map((id, n) => {
    const i = pick(pool),
      [genre, pairs] = pool[i];
    const [left, right] = pairs.splice(pick(pairs), 1)[0];
    if (!pairs.length) pool.splice(i, 1);
    return {
      id,
      genre,
      left,
      right,
      slot: Math.floor(n / ids.length),
      clue: "",
    };
  });
  s.locked = [];
  s.turn++;
  s.match = s.turn;
  s.notice = "";
  s.discarded = [];
  phase(s, "prepare");
  return checkReady(s, now);
}
export function reset(s) {
  Object.assign(s, {
    order: [],
    history: [],
    jobs: [],
    locked: [],
    turn: s.turn + 1,
    notice: "",
  });
  return phase(s, "lobby");
}
export function drop(s, id, now = Date.now()) {
  const current = giver(s) === id;
  s.players = s.players.filter((p) => p.id !== id);
  s.order = s.order.filter(
    (v, i) => v !== id || (i === 0 && ["reveal", "scores"].includes(s.phase)),
  );
  s.jobs = s.jobs.filter(
    (j, i) =>
      j.id !== id || (i === 0 && ["reveal", "scores"].includes(s.phase)),
  );
  s.locked = s.locked.filter((v) => v !== id);
  if (["final", "lobby"].includes(s.phase)) return true;
  if (s.players.length < MIN_PLAYERS) {
    reset(s);
    s.notice = "Match stopped. At least two players are needed.";
    return true;
  }
  if (s.phase === "prepare") return checkReady(s, now);
  if (current && !["reveal", "scores"].includes(s.phase))
    return beginTurn(s, now);
  if (s.phase === "guess" && guessers(s).every((p) => s.locked.includes(p.id)))
    return phase(s, "collect", 6, now);
  return true;
}
function resolve(s, privateData, now) {
  const target = privateData[giver(s)];
  if (!valid(target)) {
    s.notice = "Waiting for the clue giver to reconnect…";
    return phase(s, "collect", 6, now);
  }
  s.notice = "";
  const results = guessers(s).map(({ id, name, color }) => {
    const value = privateData[id] ?? null,
      dist = value == null ? 100 : Math.abs(value - target);
    return { id, name, color, value, dist, pts: points(dist, s.cfg.level) };
  });
  const { left, right, genre, clue } = s;
  s.history.push({
    left,
    right,
    genre,
    clue,
    target,
    results,
    giver: s.players.find((p) => p.id === giver(s)).name,
  });
  return phase(s, "reveal", Math.ceil(5 * s.cfg.speed), now);
}
export function tick(s, data, now = Date.now()) {
  if (!s.deadline || s.deadline > now) return false;
  switch (s.phase) {
    case "prepare":
      for (const p of s.players) {
        const j = activeTask(s, p.id);
        if (j && j.until <= now) j.expired = true;
      }
      return checkReady(s, now);
    case "guess":
      return phase(s, "collect", 6, now);
    case "collect":
      return resolve(s, data, now);
    case "reveal":
      return phase(s, "scores");
  }
  return false;
}
export function act(s, id, msg, data, now = Date.now()) {
  if (
    !msg ||
    msg.turn !== s.turn ||
    msg.phase !== s.phase ||
    !s.players.some((p) => p.id === id && p.online)
  )
    return false;
  if (s.phase === "prepare") {
    const j = activeTask(s, id);
    if (!j || j.slot !== msg.slot || !!j.refreshed !== msg.refreshed)
      return false;
    if (j.until <= now) return tick(s, data, now);
    if (msg.type === "refresh" && !j.refreshed) return refresh(s, j);
    if (msg.type !== "clue" || !clean(msg.value, 80)) return false;
    j.clue = clean(msg.value, 80);
    return checkReady(s, now);
  }
  if (s.deadline && s.deadline <= now) return tick(s, data, now);
  const { type, value } = msg,
    host = id === s.host;
  if (type === "start" && host) return start(s, now);
  if (type === "lobby" && host && s.phase === "final") return reset(s);

  if (
    type === "lock" &&
    s.phase === "guess" &&
    giver(s) !== id &&
    !s.locked.includes(id)
  ) {
    s.locked.push(id);
    if (s.locked.length === s.players.length - 1) phase(s, "collect", 6, now);
    return true;
  }
  if (
    type === "open" &&
    s.phase === "collect" &&
    valid(value) &&
    (id === giver(s) || s.locked.includes(id)) &&
    data[id] === undefined
  ) {
    data[id] = value;
    if ([giver(s), ...s.locked].every((k) => valid(data[k])))
      return resolve(s, data, now);
  }
  if (type === "next" && s.phase === "scores" && host) {
    s.order.shift();
    s.jobs.shift();
    return beginTurn(s, now);
  }
  return false;
}
