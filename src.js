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
  RefreshCw,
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
      RefreshCw,
      LayoutGrid,
    },
  });
const $ = (q) => document.querySelector(q),
  dialog = $("dialog");
import { room, randomCode, animals } from "./room";
import { genres } from "./topics";
import {
  MIN_PLAYERS,
  roundCount,
  poolSize,
  activeTask,
  ready,
  giver,
  rankings,
  round,
  guessers,
} from "./rules";
import "./trail.css";
import { dial, bindDial } from "./dial";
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
          : `<div class="card"><button class="game"><div class="cover">${art()}</div><div class="blurb"><small>${icon("users")}${MIN_PLAYERS}–12 players</small><h3>Prism Trail</h3><p>Give a clue. Find the hidden point on a spectrum. Get closer than your friends.</p><b>View game ${icon("arrow-right")}</b></div></button><button data-heart aria-pressed="${favorite()}" aria-label="Favorite Prism Trail">${icon("heart")}</button></div>`;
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
    `<div class="cover">${art()}</div><p>${MIN_PLAYERS}–12 players · Individual scores</p><ol><li>Write two clues, one at a time. You have four minutes and one genre refresh per clue. Aim for the teal center of each private dial.</li><li>Turn the dial for each friend’s clue. You have four minutes or until everyone locks in.</li><li>Earn up to four points for closeness. Highest total after two rotations wins. Average distance breaks ties.</li></ol><button class="primary" id="start">Host lobby</button><button id="enter">Join with code</button>`,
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
  if (el) {
    const t = Math.max(
      0,
      Math.ceil(
        ((Number(el.dataset.until) || roomState.deadline) -
          Date.now() -
          offset) /
          1000,
      ),
    );
    el.classList.toggle("urgent", t <= 30);
    el.textContent = Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
  }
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
        : s.phase === "prepare"
          ? ready(s, p.id)
            ? "Ready"
            : "Writing clues"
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
    size = poolSize(cfg);
  const issue = !size
    ? "Select a genre or add custom topics."
    : size < n
      ? "Choose more topics for two clues per player."
      : s.players.length < MIN_PLAYERS
        ? "Waiting for one more player."
        : s.players.some((p) => !p.online)
          ? "Waiting for players to reconnect."
          : "";
  return `${invite(s)}<div class="split"><h2>Players · ${s.players.length}/12</h2></div>${roster(s, me)}
 <div class="settings"><div class="split"><h2>Match settings</h2>${host ? '<button id="edit">Edit</button>' : ""}</div><p>${summary(cfg)}</p>
 <p>2 clues each · ${n} rounds</p><small>4 min per clue and per guess · ${size} topics</small></div>
 <p role="status">${issue || (!host ? "Waiting for the host to start." : "")}</p>
 ${host ? `<button id="begin" class="primary wide" ${issue ? "disabled" : ""}>Start game</button>` : ""}`;
}
function edit(s) {
  const cfg = structuredClone(s.cfg);
  const select = (name, title, opts) =>
    `<label>${title}<select name="${name}">${opts.map(([k, label]) => `<option value="${k}" ${cfg[name] === k ? "selected" : ""}>${label}</option>`).join("")}</select></label>`;
  modal(
    "Match settings",
    `<form id="settings">
 <fieldset><legend>Genres</legend><nav>${["All", "None", "Random"].map((t) => `<button type="button" data-pick="${t}">${t}</button>`).join("")}</nav><div class="packs">${genres.map((g) => `<label><input type="checkbox" name="genres" value="${g}" ${cfg.genres.includes(g) ? "checked" : ""}>${g}</label>`).join("")}</div></fieldset>
 <label><input type="checkbox" name="custom" ${cfg.custom ? "checked" : ""}>Include custom topics</label>
 <label>One pair per line, separated by /<textarea name="pairs" rows="3" maxlength="3000" placeholder="Quick walk / Epic journey">${esc(cfg.pairs.map((a) => a.join(" / ")).join("\n"))}</textarea></label>
 ${select(
   "level",
   "Scoring difficulty",
   ["Relaxed", "Classic", "Expert"].map((k) => [k, k]),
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
    cfg.speed = +data.get("speed");
    cfg.level = data.get("level");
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

function instrument(topic, options) {
  return (
    dial(options) +
    `<div class="ends"><b>← ${esc(topic.left)}</b><b>${esc(topic.right)} →</b></div>`
  );
}
function prep(s, me, secret) {
  const count = s.players.filter((p) => ready(s, p.id)).length;
  const progress = `<small id="progress">${count} of ${s.players.length} ready</small>`;

  const j = activeTask(s, me);
  if (!j) {
    const written = s.jobs.filter((j) => j.id === me && j.clue).length;
    return `<div class="headline"><small>Prism Trail</small><h1>${written === 2 ? "Clues locked in" : "Time’s up"}</h1><p>${written < 2 ? "Unsubmitted clues will be skipped. " : ""}Waiting for the other players.</p>${progress}</div>${roster(s, me)}`;
  }
  const firstMissed =
    j.slot === 1 && s.jobs.some((t) => t.id === me && t.expired);
  return `<div class="split meta"><small>Clue ${j.slot + 1} of 2</small><b id="clock" role="timer" aria-label="Writing time left" data-until="${j.until}"></b></div>
  ${firstMissed ? "<p>Time ran out on your first clue.</p>" : ""}
  <form id="clue"><div class="task">
  <div class="split"><h2>${esc(j.genre)}</h2><button id="refresh" type="button" ${j.refreshed ? "disabled" : ""}>${icon("refresh-cw")}${j.refreshed ? "Refresh used" : "Refresh"}</button></div>
  ${instrument(j, { target: secret.targets[j.slot], level: s.cfg.level })}
  <label>Write a clue for the teal target
  <input aria-label="Clue ${j.slot + 1}" name="hint" required maxlength="80" autocomplete="off" pattern=".*\\S.*" placeholder="Your clue" value="${esc(secret.drafts[j.slot])}"></label>
  <button class="primary wide">${j.slot === 0 ? "Submit & continue" : "Submit & finish"}</button></div></form>
  <small class="refreshNote">${j.refreshed ? "Your new spectrum is set." : "Refresh once to switch genres. The timer keeps running."}</small>
  ${progress}`;
}
function resultRows(r) {
  let index = 0;
  return `<ul class="people">${r.results.map((x) => `<li><span class="key" style="--who:${x.color}">${x.value == null ? "–" : ++index}</span><div>${esc(x.name)}<small>${x.value == null ? "No guess" : ["Miss", "On the edge", "Close", "Very close", x.dist === 0 ? "Perfect!" : "Bullseye"][x.pts]}</small></div><b>+${x.pts}</b></li>`).join("")}</ul>`;
}
function scoreboard(s, me, host, final) {
  const list = rankings(s),
    first = list[0],
    wins = list.filter((x) => x.total === first.total && x.avg === first.avg);
  const last = s.history.at(-1);
  return `<div class="headline"><small>${final ? "Final results" : "Round " + s.history.length + " of " + (s.history.length + s.order.length - 1)}</small><h1>${final ? wins.map((x) => esc(x.name)).join(" & ") + (wins.length === 1 ? " wins!" : " tie!") : "Standings"}</h1></div>
 ${!final && last.expired ? "<p>No clue submitted. This round was skipped.</p>" : ""}<ol class="people scores">${list
   .map((p, i) => {
     const pts = last.results.find((x) => x.id === p.id)?.pts;
     return `<li style="--n:${i}"><strong>${list.findIndex((x) => x.total === p.total && x.avg === p.avg) + 1}</strong>${pill(p)}<div>${esc(p.name)}${p.id === me ? " (you)" : ""}<small>${p.perfect} perfect</small></div><b>${!final && pts != null ? `<small>+${pts}</small>` : ""}${p.total} pts</b></li>`;
   })
   .join("")}</ol>
 ${host ? (final ? `<button class="primary wide" id="begin" ${s.players.some((p) => !p.online) || s.players.length < MIN_PLAYERS ? "disabled" : ""}>Play again</button><button class="wide" id="back">Return to lobby</button>` : `<button class="primary wide" id="next">${s.order.length > 1 ? "Next round" : "See final results"}</button>`) : "<p>Waiting for the host…</p>"}
 ${final ? `<h2>Round history</h2>${s.history.map((r, i) => `<details><summary>${i + 1}. ${esc(r.clue)}</summary><p>${esc(r.giver)} · ${esc(r.left)} → ${esc(r.right)}</p>${resultRows(r)}</details>`).join("")}` : ""}`;
}
function play(s, me, secret) {
  const giving = giver(s) === me,
    name = esc(s.players.find((p) => p.id === giver(s)).name);
  const locked = s.locked.includes(me),
    guess = s.phase === "guess" && !giving && !locked,
    reveal = s.phase === "reveal";
  const r = s.history.at(-1);

  const options = { level: s.cfg.level, speed: s.cfg.speed };
  if (reveal) Object.assign(options, { target: r.target, results: r.results });
  else if (giving) options.target = secret.value;
  else if (guess || locked)
    Object.assign(options, {
      value: locked ? secret.value : selected,
      interactive: guess,
    });
  return `<div class="split meta"><small>Round ${reveal ? s.history.length : round(s)} of ${s.history.length + s.order.length - (reveal ? 1 : 0)}</small>${s.deadline ? '<b id="clock"></b>' : ""}</div>
 <div class="headline"><small>${esc(s.genre)} · ${giving ? "Your clue" : name + "’s clue"}</small><h1>${esc(s.clue)}</h1></div>
 ${instrument(s, options)}
 ${
   reveal
     ? resultRows(r)
     : `${s.phase === "collect" ? "<p>Revealing the dial…</p>" : guess ? `<div class="feedback"><button id="clicks" aria-pressed="${localStorage.clicks !== "off"}">Sound</button>${navigator.vibrate ? `<button id="pulses" aria-pressed="${localStorage.pulses !== "off"}">Haptics</button>` : ""}</div><button class="primary wide" id="lock">Lock in guess</button>` : `<p>${locked ? "Guess locked. " : ""}${s.locked.length} of ${guessers(s).length} guesses locked</p>`}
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
  const task = s.phase === "prepare" ? activeTask(s, me) : null;
  const key =
    s.phase + s.turn + (task ? ":" + task.slot + ":" + !!task.refreshed : "");
  const same = key === viewKey;

  if (same && $("#clue") && !ready(s, me)) {
    $("#progress").textContent =
      s.players.filter((p) => ready(s, p.id)).length +
      " of " +
      s.players.length +
      " ready";
    return;
  }
  if (same && $("#slider") && !s.locked.includes(me) && giver(s) !== me) {
    $(".people").outerHTML = roster(s, me, true);
    clock();
    return;
  }
  const focused = document.activeElement?.id;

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
 ${s.phase === "lobby" ? setup(s, me, host) : ["final", "scores"].includes(s.phase) ? scoreboard(s, me, host, final) : s.phase === "prepare" ? prep(s, me, secret) : play(s, me, secret)}</div>`;
  icons();
  clock();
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

  if ($("#clue")) {
    const input = $("#clue input");
    input.oninput = () => session.draft(task.slot, input.value);
    on("#refresh", () => session.command("refresh"));
    $("#clue").onsubmit = (e) => {
      e.preventDefault();
      session.command("clue", input.value);
    };
  }
  if ($("#slider")) {
    bindDial($("#slider"), (n) => (selected = n));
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
  if (JSON.parse(sessionStorage.trailV3 || "null")?.state?.code === code)
    openRoom(code, false, true);
  else identity("join", code);
}
