import { bands } from "./rules";
const angle = (n) => n * 1.8 - 90;
function xy(n, r) {
  const a = (angle(n) * Math.PI) / 180;
  return [180 + r * Math.sin(a), 180 - r * Math.cos(a)];
}
function wedge(lo, hi, color) {
  const a = xy(Math.max(0, lo), 165),
    b = xy(Math.min(100, hi), 165);
  return `<path fill="${color}" d="M180 180 L${a} A165 165 0 0 1 ${b}Z"/>`;
}
const ticks = Array.from(
  { length: 101 },
  (_, i) =>
    `<path transform="rotate(${angle(i)} 180 180)" d="M180 18v${i % 10 ? (i % 5 ? 4 : 8) : 13}" stroke-width="${i % 5 ? 1 : 2}"/>`,
).join("");
const colors = ["#40bbb5", "#f68065", "#ffae63", "#ffda85"];
function fan(target, level) {
  return `<g class="target">${bands[level]
    .map((w, i) => wedge(target - w - 0.5, target + w + 0.5, colors[i]))
    .reverse()
    .join("")}
 <path transform="rotate(${angle(target)} 180 180)" d="M180 15V180" stroke="#12535c" stroke-dasharray="3 3" stroke-width="2"/>
 <circle cx="${xy(target, 132)[0]}" cy="${xy(target, 132)[1]}" r="5" fill="#f9ffff" stroke="#15505a" stroke-width="2"/></g>`;
}
export function dial({
  target,
  level,
  results = [],
  value,
  interactive = false,
  speed = 1,
}) {
  const markers = results.filter((x) => x.value != null);
  const radius = markers.length > 6 ? 5 : 8;
  const positions = [];
  for (const marker of markers) {
    let r = 148;
    let pos = xy(marker.value, r);
    while (
      r > 50 &&
      positions.some(
        ([x, y]) => Math.hypot(x - pos[0], y - pos[1]) < radius * 2 + 2,
      )
    ) {
      r -= radius * 2 + 2;
      pos = xy(marker.value, r);
    }
    positions.push(pos);
  }
  return `<div class="instrument" style="--speed:${speed}" ${interactive ? 'id="slider" role="slider" aria-label="Guess position" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + value + '" tabindex="0"' : ""}>
 <svg viewBox="0 0 360 229" aria-hidden="true">
 <defs>
 <linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fffae6"/><stop offset="1" stop-color="#eaddc4"/></linearGradient>
 <linearGradient id="knob" x2=".25" y2="1"><stop stop-color="#ff8576"/><stop offset=".6" stop-color="#e94f54"/><stop offset="1" stop-color="#c0344c"/></linearGradient>
 </defs>
 <path d="M6 180a174 174 0 0 1 348 0v6H6Z" fill="#30405a" stroke="#51607b"/>
 ${wedge(0, 100, "url(#paper)")}
 ${target == null ? "" : fan(target, level)}
 <g stroke="#423840" opacity=".53">${ticks}</g>
 ${markers
   .map((m, i) => {
     const [x, y] = positions[i];
     return `<g class="pinmark" style="--n:${i}"><path d="M180 180L${x} ${y}" stroke="#122139" stroke-width="5"/><path d="M180 180L${x} ${y}" stroke="${m.color}" stroke-width="3"/></g>`;
   })
   .join("")}
 ${markers
   .map((m, i) => {
     const [x, y] = positions[i];
     return `<g class="pinmark" style="--n:${i}"><circle cx="${x}" cy="${y}" r="${radius}" fill="${m.color}" stroke="#122139" stroke-width="2"/><text x="${x}" y="${y + radius * 0.45}" fill="#122139" font-size="${radius + 2}" font-weight="800" text-anchor="middle">${i + 1}</text></g>`;
   })
   .join("")}
 ${value == null ? "" : `<g id="needle" transform="rotate(${angle(value)} 180 180)"><path d="M173 180L177 32Q180 23 183 32L187 180Z" fill="#e4444e" stroke="#9e263a" stroke-width="1.5"/><path d="M180 38V143" stroke="#ff9c8e" stroke-width="2"/></g>`}
 <circle cx="180" cy="184" r="40" fill="#8b2338"/>
 <circle cx="180" cy="180" r="40" fill="url(#knob)" stroke="#ff9a82" stroke-width="1.4"/>
 <circle cx="180" cy="180" r="31" fill="none" stroke="#a62c40" opacity=".5"/>
 ${value == null ? "" : `<path id="notch" transform="rotate(${angle(value)} 180 180)" d="M180 149v12" stroke="#fff3dd" stroke-width="5" stroke-linecap="round"/>`}
 </svg></div>`;
}
let ctx,
  last = -Infinity;
function unlock() {
  if (localStorage.clicks === "off") return;
  try {
    ctx ??= new AudioContext({ latencyHint: "interactive" });
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  } catch {}
}
// Short mechanical transients, with a deeper detent at every tenth step.
function tick(n) {
  const now = performance.now();
  if (now - last < 24) return;
  last = now;
  const heavy = n % 10 === 0;
  if (localStorage.pulses !== "off") navigator.vibrate?.(heavy ? 14 : 7);
  if (!ctx || localStorage.clicks === "off") return;
  const t = ctx.currentTime;
  for (const [hz, amp] of [
    [heavy ? 510 : 790, 0.23],
    [2410, 0.075],
  ]) {
    const voice = ctx.createOscillator(),
      volume = ctx.createGain();
    voice.frequency.setValueAtTime(hz, t);
    voice.frequency.exponentialRampToValueAtTime(hz * 0.45, t + 0.014);
    volume.gain.setValueAtTime(0.0001, t);
    volume.gain.exponentialRampToValueAtTime(amp, t + 0.001);
    volume.gain.exponentialRampToValueAtTime(0.0001, t + 0.028);
    voice.connect(volume).connect(ctx.destination);
    voice.start(t);
    voice.stop(t + 0.03);
  }
}
export function bindDial(el, update) {
  let current = +el.getAttribute("aria-valuenow");
  const move = (n) => {
    n = Math.round(Math.max(0, Math.min(100, n)));
    if (n === current) return;
    current = n;
    update(n);
    el.setAttribute("aria-valuenow", n);
    for (const part of el.querySelectorAll("#needle,#notch"))
      part.setAttribute("transform", `rotate(${angle(n)} 180 180)`);
    tick(n);
  };
  let grip;
  function drag(e) {
    const box = el.getBoundingClientRect();
    const dx = e.clientX - box.left - box.width / 2,
      dy = box.top + box.width / 2 - e.clientY;
    if (e.type === "pointerdown")
      grip =
        Math.hypot(dx, dy) < box.width * 0.12
          ? { x: e.clientX, start: current }
          : null;
    if (grip) {
      move(grip.start + (100 * (e.clientX - grip.x)) / box.width);
      return;
    }
    if (Math.hypot(dx, dy) < box.width * 0.045) return;
    move(50 + (Math.atan2(dx, Math.max(0, dy)) * 100) / Math.PI);
  }
  el.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    unlock();
    el.focus({ preventScroll: true });
    el.setPointerCapture(e.pointerId);
    drag(e);
  };
  el.onpointermove = (e) => {
    if (el.hasPointerCapture(e.pointerId)) drag(e);
  };
  el.onkeydown = (e) => {
    const keys = {
      ArrowLeft: current - 1,
      ArrowDown: current - 1,
      ArrowRight: current + 1,
      ArrowUp: current + 1,
      Home: 0,
      End: 100,
      PageUp: current + 10,
      PageDown: current - 10,
    };
    if (Object.hasOwn(keys, e.key)) {
      e.preventDefault();
      unlock();
      move(keys[e.key]);
    }
  };
  for (const id of ["clicks", "pulses"]) {
    const b = document.getElementById(id);
    if (!b) continue;
    b.onclick = () => {
      const on = localStorage[id] === "off";
      localStorage[id] = on ? "on" : "off";
      b.setAttribute("aria-pressed", on);
      if (on) {
        unlock();
        tick(current);
      }
    };
  }
}
