import { genres, deck } from "./topics";
export const defaults = {
  genres: [...genres],
  custom: false,
  pairs: [],
  cycles: 1,
  clue: 45,
  guess: 30,
  timed: true,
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
export const roundCount = (s) => s.cfg.cycles * s.players.length;
export const giver = (s) => s.order?.[0];
export const guessers = (s) => s.players.filter((p) => p.id !== giver(s));
export const round = (s) => s.history.length + 1;
export function lobby(code, player) {
  return {
    code,
    players: [player],
    host: player.id,
    phase: "lobby",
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
function draw(s, now) {
  if (!s.order.length) return phase(s, "final");
  if (!s.pool.length)
    s.pool = deck(s.cfg)
      .map(([g, ps]) => [
        g,
        ps.filter(
          ([a, b]) => !s.history.some((r) => r.left === a && r.right === b),
        ),
      ])
      .filter(([, ps]) => ps.length);
  const i = pick(s.pool),
    [genre, pairs] = s.pool[i],
    [left, right] = pairs.splice(pick(pairs), 1)[0];
  if (!pairs.length) s.pool.splice(i, 1);
  Object.assign(s, {
    turn: s.turn + 1,
    genre,
    left,
    right,
    clue: "",
    locked: [],
    notice: "",
  });
  return phase(s, "intro", 3, now);
}
export function start(s, now = Date.now()) {
  if (
    !["lobby", "final"].includes(s.phase) ||
    s.players.length < 3 ||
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
  s.pool = deck(s.cfg);
  return draw(s, now);
}
function retry(s, now) {
  draw(s, now);
  s.notice = "No target or clue received. Same giver, fresh turn.";
  return true;
}
export function reset(s) {
  Object.assign(s, {
    order: [],
    history: [],
    pool: [],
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
  s.locked = s.locked.filter((v) => v !== id);
  if (["final", "lobby"].includes(s.phase)) return true;
  if (s.players.length < 3) {
    reset(s);
    s.notice = "Match stopped. At least three players are needed.";
    return true;
  }
  if (current && !["reveal", "scores"].includes(s.phase)) return draw(s, now);
  if (s.phase === "guess" && guessers(s).every((p) => s.locked.includes(p.id)))
    return phase(s, "collect", 6, now);
  return true;
}
function resolve(s, privateData, now) {
  const target = privateData[giver(s)];
  if (!valid(target)) return retry(s, now);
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
    case "intro":
      return phase(s, "clue", s.cfg.timed ? s.cfg.clue : 0, now);
    case "clue":
      return retry(s, now);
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
  if (s.deadline && s.deadline <= now) return tick(s, data, now);
  const { type, value } = msg,
    host = id === s.host;
  if (type === "start" && host) return start(s, now);
  if (type === "lobby" && host && s.phase === "final") return reset(s);
  if (
    type === "clue" &&
    s.phase === "clue" &&
    giver(s) === id &&
    clean(value, 80)
  ) {
    s.clue = clean(value, 80);
    return phase(s, "guess", s.cfg.timed ? s.cfg.guess : 0, now);
  }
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
    return draw(s, now);
  }
  return false;
}
