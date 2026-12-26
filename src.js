import "@fontsource-variable/inter";
import "./style.css";
import { sky, art, logo } from "./art";
import {
  createIcons,
  Heart,
  Users,
  Plus,
  Hash,
  ChevronDown,
  Search,
  X,
  Copy,
  Check,
  ArrowRight,
  LayoutGrid,
} from "lucide";
const icons = () =>
  createIcons({
    icons: {
      Heart,
      Users,
      Plus,
      Hash,
      ChevronDown,
      Search,
      X,
      Copy,
      Check,
      ArrowRight,
      LayoutGrid,
    },
  });
const $ = (q) => document.querySelector(q),
  dialog = $("dialog");
import { room, randomCode, animals } from "./room";
import { genres } from "./topics";
import {
  roundCount,
  poolSize,
  bands,
  giver,
  rankings,
  round,
  guessers,
} from "./rules";
import "./trail.css";
const icon = (name) => '<i data-lucide="' + name + '"></i>';
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
let player = localStorage.player || "Guest",
  avatar = Number(localStorage.trailAvatar) || 0;
let session,
  screen,
  offset = 0,
  selected = 50,
  viewKey = "",
  timer,
  roomState;
const favorite = () => localStorage.prismFavorite === "true";
function modal(title, html) {
  dialog.setAttribute("aria-label", title);
  dialog.innerHTML = `<button id="close" aria-label="Close">${icon("x")}</button><h2>${title}</h2>${html}`;
  $("#close").onclick = () => dialog.close();
  if (!dialog.open) dialog.showModal();
  icons();
}
function library() {
  $("main").className = "";
  $("main").innerHTML =
    `<header><strong>${logo}Arcadia</strong><button id="profile"><span>${animals[avatar]}</span><em>${esc(player)}</em>${icon("chevron-down")}</button></header>
 <section>${sky}<div><h1>Play together</h1><p>Host a lobby or join friends with a code.</p>
 <nav><button class="primary" id="host">${icon("plus")}Host lobby</button><button id="join">${icon("hash")}Join lobby</button></nav></div></section>
 <aside><h2>Game library</h2><nav id="tabs" aria-label="Game filters"><button class="active" aria-pressed="true">${icon("layout-grid")}All games</button><button aria-pressed="false">${icon("heart")}Favorites</button></nav><button aria-expanded="false" aria-label="Search games" id="search">${icon("search")}</button></aside>
 <input type="search" aria-label="Game title" placeholder="Search games" hidden>
 <article></article>`;
  const search = $("input");
  let favorites = false;
  function render() {
    $("article").innerHTML =
      favorites && !favorite()
        ? "<p>Tap the heart on a game to save it here.</p>"
        : !"prism trail".includes(search.value.trim().toLowerCase())
          ? "<p>No matching games.</p>"
          : `<div class="card"><button class="game"><div class="cover">${art()}</div><div class="blurb"><small>${icon("users")}3–12 players</small><h3>Prism Trail</h3><p>Give a clue. Find the hidden point on a spectrum. Get closer than your friends.</p><b>View game ${icon("arrow-right")}</b></div></button><button data-heart aria-pressed="${favorite()}" aria-label="Favorite Prism Trail">${icon("heart")}</button></div>`;
    icons();
    if ($(".game")) {
      $(".game").onclick = details;
      $("[data-heart]").onclick = () => {
        localStorage.prismFavorite = !favorite();
        render();
        ($("[data-heart]") || $("#tabs .active")).focus({
          preventScroll: true,
        });
      };
    }
  }
  render();
  $("#search").onclick = () => {
    search.hidden = !search.hidden;
    $("#search").setAttribute("aria-expanded", !search.hidden);
    search.value = "";
    render();
    if (!search.hidden) search.focus();
  };
  search.oninput = render;
  $("#tabs")
    .querySelectorAll("button")
    .forEach(
      (b, i) =>
        (b.onclick = () => {
          favorites = !!i;
          $("#tabs .active").setAttribute("aria-pressed", false);
          b.setAttribute("aria-pressed", true);
          $("#tabs .active").classList.remove("active");
          b.className = "active";
          render();
        }),
    );
  $("#profile").onclick = () => identity("profile");
  $("#host").onclick = () => identity("host");
  $("#join").onclick = () => identity("join");
}
function details() {
  modal(
    "Prism Trail",
    `<div class="cover">${art()}</div><p>3–12 players · Individual scores</p><ol><li>Take turns giving a clue for a secret point between two ideas.</li><li>Everyone else places a marker in private. Lock it in before time runs out.</li><li>Earn up to four points for closeness. Highest total after full rotations wins. Average distance breaks ties.</li></ol><button class="primary" id="start">Host lobby</button><button id="enter">Join with code</button>`,
  );
  $("#start").onclick = () => identity("host");
  $("#enter").onclick = () => identity("join");
}
function identity(mode, code = "") {
  const join = mode === "join",
    profile = mode === "profile";
  modal(
    profile ? "Player profile" : join ? "Join lobby" : "Host Prism Trail",
    `<form>
 ${join ? `<label>Lobby code<input class="pin" required placeholder="ABC123" pattern="[a-zA-Z0-9]{6}" maxlength="6" autocomplete="off" name="code" value="${esc(code)}"></label>` : ""}
 <label>Display name<input name="player" required pattern=".*\\S.*" maxlength="20" autocomplete="nickname" value="${esc(player)}"></label>
 <fieldset><legend>Avatar</legend><div class="avatars">${animals.map((a, i) => `<label><input type="radio" name="avatar" value="${i}" ${i === avatar ? "checked" : ""}><span>${a}</span></label>`).join("")}</div></fieldset>
 ${profile ? "" : "<p>Play with friends you trust. One player’s browser manages the room and scores.</p>"}
 <button class="primary">${profile ? "Save profile" : join ? "Join lobby" : "Create lobby"}</button></form>`,
  );
  $("form").onsubmit = (e) => {
    e.preventDefault();
    const fields = new FormData(e.target);
    player = localStorage.player = fields.get("player").trim();
    avatar = +fields.get("avatar");
    localStorage.trailAvatar = avatar;
    dialog.close();
    library();
    if (!profile)
      openRoom(join ? fields.get("code").toUpperCase() : randomCode(), !join);
  };
}
function exit() {
  session?.leave();
  session = null;
  viewKey = "";
  roomState = null;
  clearInterval(timer);
  dialog.close();
  history.replaceState(null, "", location.pathname);
  library();
}
function openRoom(code, create, resume = false) {
  $("main").className = "trail";
  function status(msg, error = false) {
    if (error) {
      exit();
      modal(
        "Connection lost",
        `<p>${esc(msg)}</p><button id="retry" class="primary">Try again</button>`,
      );
      $("#retry").onclick = () => identity(create ? "host" : "join", code);
      return;
    }
    $("main").innerHTML =
      `<div class="connecting"><strong>${logo}Prism Trail</strong><p>${msg}</p><button id="cancel">Back to library</button></div>`;
    $("#cancel").onclick = exit;
  }
  status(
    resume
      ? "Restoring your seat…"
      : create
        ? "Creating your room…"
        : "Joining your friends…",
  );
  history.replaceState(null, "", location.pathname + "?room=" + code);
  session = room(
    { code, create, resume, name: player, avatar },
    renderRoom,
    status,
  );
  timer = setInterval(clock, 200);
}
function clock() {
  const el = $("#clock");
  if (el)
    el.textContent =
      Math.max(
        0,
        Math.ceil((roomState.deadline - Date.now() - offset) / 1000),
      ) + "s";
}
function pill(p) {
  return `<span class="face" style="--who:${p.color}">${animals[p.avatar]}</span>`;
}
function invite(s) {
  return `<div class="invite"><div><small>Lobby code</small><button id="code">${s.code}${icon("copy")}</button></div><button id="share">Invite ${icon("arrow-right")}</button></div><small role="status" id="copied"></small>`;
}
function roster(s, me, playing = false) {
  const ranked = rankings(s);
  return `<ul class="people">${ranked
    .map((p, i) => {
      const giving = giver(s) === p.id;
      const label = !p.online
        ? "Reconnecting"
        : playing
          ? giving
            ? "Clue giver"
            : s.locked.includes(p.id)
              ? "Locked"
              : s.phase === "guess"
                ? "Guessing"
                : "Ready"
          : s.host === p.id
            ? "Host"
            : "Online";
      return `<li>${pill(p)}<div>${esc(p.name)}${me === p.id ? " (you)" : ""}<small class="${p.online ? "live" : ""}">${label}</small></div>${playing ? `<b>${p.total} pts</b>` : ""}</li>`;
    })
    .join("")}</ul>`;
}
const summary = (cfg) =>
  cfg.genres.length +
  (cfg.genres.length === 1 ? " genre" : " genres") +
  (cfg.custom && cfg.pairs.length ? " + custom" : "") +
  " · " +
  cfg.level;
function setup(s, me, host) {
  const n = roundCount(s),
    cfg = s.cfg,
    size = poolSize(cfg),
    time = Math.ceil((n * ((cfg.timed ? cfg.clue + cfg.guess : 75) + 12)) / 60);
  const issue = !size
    ? "Select a genre or add custom topics."
    : size < n
      ? "Choose more topics or fewer rotations."
      : s.players.length < 3
        ? "Waiting for " +
          (3 - s.players.length) +
          " more " +
          (s.players.length === 2 ? "player" : "players") +
          "."
        : s.players.some((p) => !p.online)
          ? "Waiting for players to reconnect."
          : "";
  return `${invite(s)}<div class="split"><h2>Players · ${s.players.length}/12</h2></div>${roster(s, me)}
 <div class="settings"><div class="split"><h2>Match settings</h2>${host ? '<button id="edit">Edit</button>' : ""}</div><p>${summary(cfg)}</p>
 <p>${cfg.cycles} rotation${cfg.cycles === 1 ? "" : "s"} · ${n} round${n === 1 ? "" : "s"} · ~${time} min</p><small>${cfg.timed ? cfg.clue + "s clue · " + cfg.guess + "s guess" : "Timers off"} · ${size} topics</small></div>
 <p role="status">${issue || (!host ? "Waiting for the host to start." : "")}</p>
 ${host ? `<button id="begin" class="primary wide" ${issue ? "disabled" : ""}>Start game</button>` : ""}`;
}
function edit(s) {
  const cfg = structuredClone(s.cfg);
  const select = (name, title, opts) =>
    `<label>${title}<select name="${name}">${opts.map(([k, label]) => `<option value="${k}" ${cfg[name] === k ? "selected" : ""}>${label}</option>`).join("")}</select></label>`;
  const seconds = [15, 30, 45, 60, 90, 120].map((n) => [n, n + "s"]);
  modal(
    "Match settings",
    `<form id="settings">
 ${select(
   "cycles",
   "Full rotations",
   [1, 2, 3, 4, 5].map((n) => [n, n]),
 )}
 <fieldset><legend>Genres</legend><nav>${["All", "None", "Random"].map((t) => `<button type="button" data-pick="${t}">${t}</button>`).join("")}</nav><div class="packs">${genres.map((g) => `<label><input type="checkbox" name="genres" value="${g}" ${cfg.genres.includes(g) ? "checked" : ""}>${g}</label>`).join("")}</div></fieldset>
 <label><input type="checkbox" name="custom" ${cfg.custom ? "checked" : ""}>Include custom topics</label>
 <label>One pair per line, separated by /<textarea name="pairs" rows="3" maxlength="3000" placeholder="Quick walk / Epic journey">${esc(cfg.pairs.map((a) => a.join(" / ")).join("\n"))}</textarea></label>
 <label><input type="checkbox" name="timed" ${cfg.timed ? "checked" : ""}>Use timers</label>
 <div class="split">${select("clue", "Clue time", seconds)}${select("guess", "Guess time", seconds)}</div>
 ${select(
   "level",
   "Scoring · distance bands",
   Object.entries(bands).map(([k, v]) => [k, k + " · " + v.join(" / ") + "%"]),
 )}
 ${select("speed", "Reveal speed", [
   [0.6, "Fast"],
   [1, "Normal"],
   [1.6, "Slow"],
 ])}
 <p role="alert"></p><button class="primary">Save settings</button></form>`,
  );
  const f = $("#settings");
  f.querySelectorAll("[data-pick]").forEach(
    (b) =>
      (b.onclick = () => {
        const pick = b.dataset.pick;
        const random = genres
          .map((g) => [g, Math.random()])
          .sort((a, b) => a[1] - b[1])
          .slice(0, 3)
          .map((a) => a[0]);
        for (const box of f.elements.genres)
          box.checked =
            pick === "All" || (pick === "Random" && random.includes(box.value));
      }),
  );
  f.onsubmit = (e) => {
    e.preventDefault();
    const data = new FormData(f);
    for (const field of ["cycles", "clue", "guess", "speed"])
      cfg[field] = +data.get(field);
    cfg.level = data.get("level");
    cfg.timed = data.has("timed");
    cfg.custom = data.has("custom");
    cfg.genres = data.getAll("genres");
    cfg.pairs = data
      .get("pairs")
      .split("\n")
      .filter((row) => row.trim())
      .map((row) => row.split("/").map((t) => t.trim()));
    const warn = (msg) => (f.querySelector("p").textContent = msg);
    if (
      cfg.pairs.some(
        (a) =>
          a.length !== 2 ||
          a.some((v) => !v || v.length > 40) ||
          a[0].toLowerCase() === a[1].toLowerCase(),
      )
    )
      return warn(
        "Use two different labels of up to 40 characters with one / between them.",
      );
    if (!poolSize(cfg))
      return warn("Select at least one genre or enable a custom pair.");
    dialog.close();
    session.settings(cfg);
  };
}
function spectrum(s, target, results = [], interactive = false) {
  const zones = bands[s.cfg.level];
  const marks = results.filter((x) => x.value != null);
  return `<div class="spectrum" style="--speed:${s.cfg.speed};--target:${target ?? 50}%">
 <div class="ends"><b>${esc(s.left)}</b><b>${esc(s.right)}</b></div>
 <div class="scale" style="--lift:${marks.length * 15}px">
 ${
   target != null
     ? `<div class="zones">${[...zones]
         .reverse()
         .map((n) => `<div style="width:${n * 2}%"></div>`)
         .join("")}</div><div class="target"><b>${target}</b></div>`
     : ""
 }
 ${interactive ? `<input id="slider" aria-label="Guess position" type="range" min="0" max="100" value="${selected}">` : ""}
 ${marks.map((x, i) => `<i class="mark" title="${esc(x.name)}" style="--who:${x.color};left:${x.value}%;--n:${i}">${i + 1}</i>`).join("")}
 </div><div class="ends ticks"><small>0</small><small>50</small><small>100</small></div>
 ${interactive ? `<div class="adjust"><button id="less" aria-label="Move left">−</button><output for="slider">${selected}</output><button id="more" aria-label="Move right">+</button></div>` : ""}
 </div>`;
}
function resultRows(r) {
  let index = 0;
  return `<ul class="people">${r.results.map((x) => `<li><span class="key" style="--who:${x.color}">${x.value == null ? "–" : ++index}</span><div>${esc(x.name)}<small>${x.value == null ? "No guess" : x.value + " · " + (x.dist === 0 ? "Perfect!" : x.dist + "% away" + (x.pts === 4 ? " · So close!" : ""))}</small></div><b>+${x.pts}</b></li>`).join("")}</ul>`;
}
function scoreboard(s, me, host, final) {
  const list = rankings(s),
    first = list[0],
    wins = list.filter((x) => x.total === first.total && x.avg === first.avg);
  const last = s.history.at(-1);
  return `<div class="headline"><small>${final ? "Final results" : "Round " + s.history.length + " of " + (s.history.length + s.order.length - 1)}</small><h1>${final ? wins.map((x) => esc(x.name)).join(" & ") + (wins.length === 1 ? " wins!" : " tie!") : "Standings"}</h1></div>
 <ol class="people scores">${list
   .map((p, i) => {
     const pts = last.results.find((x) => x.id === p.id)?.pts;
     return `<li style="--n:${i}"><strong>${list.findIndex((x) => x.total === p.total && x.avg === p.avg) + 1}</strong>${pill(p)}<div>${esc(p.name)}${p.id === me ? " (you)" : ""}<small>${(100 - p.avg).toFixed(1)}% accuracy · ${p.perfect} perfect</small>${final ? `<small>Best guess · ${p.best === 101 ? "None" : p.best + "% away"}</small>` : ""}</div><b>${!final && pts != null ? `<small>+${pts}</small>` : ""}${p.total} pts</b></li>`;
   })
   .join("")}</ol>
 ${host ? (final ? `<button class="primary wide" id="begin" ${s.players.some((p) => !p.online) || s.players.length < 3 ? "disabled" : ""}>Play again</button><button class="wide" id="back">Return to lobby</button>` : `<button class="primary wide" id="next">${s.order.length > 1 ? "Next round" : "See final results"}</button>`) : "<p>Waiting for the host…</p>"}
 ${final ? `<h2>Round history</h2>${s.history.map((r, i) => `<details><summary>${i + 1}. ${esc(r.clue)} · ${r.target}</summary><p>${esc(r.giver)} · ${esc(r.left)} → ${esc(r.right)}</p>${resultRows(r)}</details>`).join("")}` : ""}`;
}
function play(s, me, secret) {
  const giving = giver(s) === me,
    name = esc(s.players.find((p) => p.id === giver(s)).name);
  const locked = s.locked.includes(me),
    guess = s.phase === "guess" && !giving && !locked,
    reveal = s.phase === "reveal";
  const r = s.history.at(-1);
  const heading = s.clue
    ? esc(s.clue)
    : giving
      ? "Give a clue"
      : name + " is thinking…";
  return `<div class="split meta"><small>Round ${reveal ? s.history.length : round(s)} / ${s.history.length + s.order.length - (reveal ? 1 : 0)}</small>${s.deadline ? '<b id="clock"></b>' : ""}</div>
 <div class="headline"><small>${esc(s.genre)} · ${giving ? "Your clue" : name + "’s clue"}</small><h1>${heading}</h1></div>
 ${spectrum(s, reveal ? r.target : giving ? secret : null, reveal ? r.results : [], guess)}
 ${
   reveal
     ? `<h2>Target · ${r.target}</h2><p>${bands[s.cfg.level].map((n, i) => "±" + n + "% → " + (4 - i)).join(" &nbsp; ")}</p>${resultRows(r)}`
     : `${s.phase === "intro" ? "<p>Get ready…</p>" : s.phase === "collect" ? "<p>Revealing the trail…</p>" : s.phase === "clue" && giving ? `<form id="clue"><label>Only you see the target. Give a hint without using its number.<input name="hint" required maxlength="80" pattern=".*\\S.*" autocomplete="off" placeholder="Your clue"></label><button class="primary wide">Send clue</button></form>` : guess ? '<button class="primary wide" id="lock">Lock in guess</button>' : s.phase === "clue" ? "<p>Wait for the clue, then place your marker.</p>" : `<p>${locked ? "Locked at " + secret + ". " : ""}${s.locked.length} of ${guessers(s).length} guesses locked</p>`}
 ${roster(s, me, true)}`
 }`;
}
function on(id, fn) {
  const b = $(id);
  if (b) b.onclick = fn;
}
function renderRoom(s, me, secret, host, skew) {
  roomState = s;
  offset = skew;
  const key = s.phase + s.turn;
  const same = key === viewKey;
  const hint = same ? $("#clue input")?.value : null;
  const focused = document.activeElement?.id;
  const typing = document.activeElement?.name === "hint";
  if (!same) {
    if ($("#settings")) dialog.close();
    selected = 50;
    window.scrollTo(0, 0);
    viewKey = key;
  }
  const final = s.phase === "final";
  $("main").innerHTML =
    `<header><strong>${logo}Prism Trail</strong><button id="leave">Leave</button></header>
 <div class="panel">${s.notice ? `<p>${esc(s.notice)}</p>` : ""}
 ${s.phase === "lobby" ? setup(s, me, host) : ["final", "scores"].includes(s.phase) ? scoreboard(s, me, host, final) : play(s, me, secret)}</div>`;
  icons();
  clock();
  if (hint != null && $("#clue input")) $("#clue input").value = hint;
  if (typing && same) $("#clue input")?.focus({ preventScroll: true });
  if (same && focused)
    document.getElementById(focused)?.focus({ preventScroll: true });
  on("#leave", () => {
    modal(
      "Leave this room?",
      `<p>${host ? "Another connected player will take over as host. " : ""}Your seat may be lost.</p><button id="confirm">Leave room</button>`,
    );
    on("#confirm", exit);
  });
  const copy = async (link) => {
    const text = link ? location.href : s.code;
    try {
      if (link && navigator.share)
        return await navigator.share({ title: "Play Prism Trail", url: text });
      await navigator.clipboard.writeText(text);
      $("#copied").textContent = link ? "Invite link copied" : "Code copied";
    } catch (e) {
      if (e.name !== "AbortError" && $("#copied"))
        $("#copied").textContent = text;
    }
  };
  on("#code", () => copy(false));
  on("#share", () => copy(true));
  on("#edit", () => edit(s));
  on("#begin", () => session.command("start"));
  on("#next", () => session.command("next"));
  on("#back", () => session.command("lobby"));
  if ($("#clue"))
    $("#clue").onsubmit = (e) => {
      e.preventDefault();
      session.command("clue", $("#clue input").value);
    };
  if ($("#slider")) {
    const track = $("#slider");
    track.oninput = () => {
      selected = +track.value;
      $("output").textContent = selected;
    };
    on("#less", () => {
      track.stepDown();
      track.oninput();
    });
    on("#more", () => {
      track.stepUp();
      track.oninput();
    });
    on("#lock", () => {
      session.command("lock", selected);
      if ($("#lock")) $("#lock").disabled = true;
    });
  }
}
window.addEventListener("pagehide", () => session?.suspend());
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
library();
const code = new URLSearchParams(location.search).get("room")?.toUpperCase();
if (code && /^[A-Z0-9]{6}$/.test(code)) {
  if (JSON.parse(sessionStorage.trail || "null")?.state?.code === code)
    openRoom(code, false, true);
  else identity("join", code);
}
