import { it, expect } from "vitest";
import {
  points,
  lobby,
  act,
  tick,
  start,
  giver,
  rankings,
  drop,
  poolSize,
  defaults,
} from "./rules";
function setup() {
  const players = ["a", "b", "c"].map((id) => ({ id, name: id, online: true }));
  const s = lobby("AAAAAA", players[0]);
  s.players = players;
  return s;
}
const send = (s, id, type, value, data = {}, now = 4000) =>
  act(s, id, { phase: s.phase, turn: s.turn, type, value }, data, now);
it("includes all boundaries and independent difficulty levels", () => {
  expect([0, 3, 4, 7, 8, 12, 13, 18, 19, 100].map((n) => points(n))).toEqual([
    4, 4, 3, 3, 2, 2, 1, 1, 0, 0,
  ]);
  expect(points(3, "Expert")).toBe(3);
  expect(poolSize(defaults)).toBe(204);
});
it("rejects empty and exhausted packs", () => {
  const s = setup();
  s.cfg.genres = [];
  expect(start(s)).toBe(false);
  s.cfg.custom = true;
  s.cfg.pairs = [
    ["a", "b"],
    ["b", "a"],
    ["1", "2"],
  ];
  expect(start(s)).toBe(false);
});
function prepare(s) {
  start(s, 0);
  for (const p of s.players)
    send(s, p.id, "clues", [p.id + " first", p.id + " second"], {}, 0);
}
it("waits for exactly two clues per person and rejects duplicates", () => {
  const s = setup();
  start(s, 0);
  expect(s.jobs.length).toBe(6);
  expect(send(s, "b", "clues", ["a", " "])).toBe(false);
  expect(send(s, "a", "clues", ["a", "b"])).toBe(true);
  expect(send(s, "a", "clues", ["c", "d"])).toBe(false);
  send(s, "b", "clues", ["c", "d"]);
  expect(s.phase).toBe("prepare");
  expect(s.deadline).toBe(0);
  send(s, "c", "clues", ["e", "f"]);
  expect(s.phase).toBe("guess");
  expect(s.deadline).toBe(244000);
});
it("keeps secrets out of public snapshots and resolves one time per turn", () => {
  const s = setup();

  prepare(s);
  const turns = [];
  for (let i = 0; i < 6; i++) {
    const g = giver(s),
      [a, b] = s.players.map((p) => p.id).filter((id) => id !== g),
      data = {};
    turns.push(g);
    expect(s.clue).toBe(g + (i < 3 ? " first" : " second"));
    expect(s.deadline).toBe(240000);
    expect(send(s, g, "lock")).toBe(false);
    send(s, a, "lock");
    expect(send(s, a, "lock")).toBe(false);
    send(s, b, "lock");
    send(s, g, "open", 70, data);
    send(s, a, "open", 68, data);
    send(s, a, "open", 80, data);
    expect(s.target).toBeUndefined();
    expect(data[a]).toBe(68);
    send(s, b, "open", 102, data);
    expect(s.phase).toBe("collect");
    send(s, b, "open", 70, data);
    expect(s.phase).toBe("reveal");
    expect(send(s, b, "open", 70, data)).toBe(false);
    tick(s, data, 10000);
    expect(send(s, "a", "next", null, {}, 0)).toBe(true);
  }
  expect(s.phase).toBe("final");
  expect(new Set(turns.slice(0, 3)).size).toBe(3);
  expect(turns.slice(0, 3)).toEqual(turns.slice(3));
  expect(new Set(s.history.map((r) => r.left)).size).toBe(6);
  expect(rankings(s).map((p) => p.total)).toEqual([16, 16, 16]);
});
it("times out absent guesses and stops below minimum", () => {
  const s = setup();
  prepare(s);
  const g = giver(s);
  expect(tick(s, {}, 239999)).toBe(false);
  tick(s, {}, 240000);
  send(s, g, "open", 0, {}, 240001);
  expect(s.history[0].results.every((x) => x.pts === 0)).toBe(true);
  drop(s, g);
  expect(s.phase).toBe("reveal");
  drop(s, s.players[0].id);
  expect(s.phase).toBe("lobby");
});
it("ranks equal totals by average distance and keeps exact ties", () => {
  const s = setup();
  s.history = [
    {
      results: s.players.map(({ id }, i) => ({
        id,
        pts: 4,
        dist: i === 0 ? 3 : 1,
        value: 50,
      })),
    },
  ];
  expect(rankings(s).map((x) => [x.id, x.avg])).toEqual([
    ["b", 1],
    ["c", 1],
    ["a", 3],
  ]);
});
it("voids a dropped giver turn without losing other seats", () => {
  const s = setup();
  s.players.push({ id: "d", name: "D", online: true });
  prepare(s);
  const g = giver(s),
    next = s.order[1];
  drop(s, g, 1000);
  expect(s.history).toHaveLength(0);
  expect(giver(s)).toBe(next);
  expect(s.order).toHaveLength(6);
  expect(s.turn).toBe(3);
});

it("rejects stale rounds, late locks and a non-host start", () => {
  const s = setup();
  expect(send(s, "b", "start")).toBe(false);
  prepare(s);
  const other = s.players.find((p) => p.id !== giver(s)).id;
  expect(
    act(s, other, { type: "lock", turn: 1, phase: "guess" }, {}, 1000),
  ).toBe(false);
  send(s, other, "lock", null, {}, 240000);
  expect(s.locked).toEqual([]);
  expect(s.phase).toBe("collect");
});

it("requires two players and closes a duel when a player leaves", () => {
  const s = setup();
  s.players.pop();
  prepare(s);
  expect(s.phase).toBe("guess");
  expect(s.order).toHaveLength(4);
  drop(s, "b");
  expect(s.phase).toBe("lobby");
  expect(start(s)).toBe(false);
});
