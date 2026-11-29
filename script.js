"use strict";

const $ = (id) => document.getElementById(id);
const pad = (n, l = 2) => String(n).padStart(l, "0");

/* ---------- ট্যাব ---------- */
document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    $(btn.dataset.tab).classList.add("active");
  });
});

/* ---------- থিম ---------- */
try {
  if (localStorage.getItem("theme") === "light") document.body.classList.add("light");
} catch (e) {}
$("themeBtn").addEventListener("click", () => {
  document.body.classList.toggle("light");
  try {
    localStorage.setItem("theme", document.body.classList.contains("light") ? "light" : "dark");
  } catch (e) {}
});

/* ---------- বীপ শব্দ ---------- */
let audioCtx = null;
let beepTimer = null;
function beepOnce() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "square";
    osc.frequency.value = 880;
    gain.gain.value = 0.15;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.25);
  } catch (e) {}
}
function startRinging(title) {
  $("ringTitle").textContent = title;
  $("ringBox").classList.remove("hidden");
  beepOnce();
  clearInterval(beepTimer);
  beepTimer = setInterval(beepOnce, 600);
}
$("ringStop").addEventListener("click", () => {
  clearInterval(beepTimer);
  $("ringBox").classList.add("hidden");
});

/* ---------- অ্যানালগ ঘড়ির ডায়াল আঁকা ---------- */
const NS = "http://www.w3.org/2000/svg";
const analog = $("analog");
function el(name, attrs, parent) {
  const e = document.createElementNS(NS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  (parent || analog).appendChild(e);
  return e;
}
el("circle", { r: 100, class: "face" });
for (let i = 0; i < 60; i++) {
  const big = i % 5 === 0;
  el("line", {
    x1: 0, y1: big ? -84 : -90, x2: 0, y2: -96,
    class: "tick" + (big ? " big" : ""),
    transform: `rotate(${i * 6})`,
  });
}
const hHand = el("line", { x1: 0, y1: 8, x2: 0, y2: -50, class: "hand h" });
const mHand = el("line", { x1: 0, y1: 10, x2: 0, y2: -72, class: "hand m" });
const sHand = el("line", { x1: 0, y1: 14, x2: 0, y2: -82, class: "hand s" });
el("circle", { r: 4, fill: "#f87171" });

/* ---------- টাইমজোন ---------- */
const zones = [
  "local", "Asia/Dhaka", "Asia/Kolkata", "Asia/Dubai", "Asia/Tokyo",
  "Europe/London", "Europe/Paris", "America/New_York", "America/Los_Angeles", "Australia/Sydney",
];
zones.forEach((z) => {
  const o = document.createElement("option");
  o.value = z;
  o.textContent = z === "local" ? "আমার ডিভাইসের সময়" : z;
  $("tzSelect").appendChild(o);
});
let use24 = true;
$("fmtBtn").addEventListener("click", () => { use24 = !use24; });

function getTimeParts(date, zone) {
  if (zone === "local") {
    return { h: date.getHours(), m: date.getMinutes(), s: date.getSeconds(), ms: date.getMilliseconds() };
  }
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone, hour12: false, hour: "numeric", minute: "numeric", second: "numeric",
  }).formatToParts(date);
  const get = (t) => parseInt(parts.find((p) => p.type === t).value, 10) % (t === "hour" ? 24 : 60);
  return { h: get("hour"), m: get("minute"), s: get("second"), ms: date.getMilliseconds() };
}

function updateClock() {
  const now = new Date();
  const zone = $("tzSelect").value;
  const t = getTimeParts(now, zone);

  const sec = t.s + t.ms / 1000;
  const min = t.m + sec / 60;
  const hr = (t.h % 12) + min / 60;
  sHand.setAttribute("transform", `rotate(${sec * 6})`);
  mHand.setAttribute("transform", `rotate(${min * 6})`);
  hHand.setAttribute("transform", `rotate(${hr * 30})`);

  let hh = t.h, suffix = "";
  if (!use24) {
    suffix = hh >= 12 ? " PM" : " AM";
    hh = hh % 12 || 12;
  }
  $("digital").textContent = `${pad(hh)}:${pad(t.m)}:${pad(t.s)}${suffix}`;

  const opts = { weekday: "long", year: "numeric", month: "long", day: "numeric" };
  if (zone !== "local") opts.timeZone = zone;
  $("date").textContent = now.toLocaleDateString("bn-BD", opts);

  checkAlarms(t, now);
  requestAnimationFrame(updateClock);
}

/* ---------- অ্যালার্ম ---------- */
let alarms = [];
try { alarms = JSON.parse(localStorage.getItem("alarms") || "[]"); } catch (e) {}
function saveAlarms() {
  try { localStorage.setItem("alarms", JSON.stringify(alarms)); } catch (e) {}
}
function renderAlarms() {
  const ul = $("alarmList");
  ul.innerHTML = "";
  if (!alarms.length) {
    ul.innerHTML = '<li><span class="lbl">কোনো অ্যালার্ম নেই</span></li>';
    return;
  }
  alarms.forEach((a, i) => {
    const li = document.createElement("li");
    const left = document.createElement("div");
    const tm = document.createElement("div");
    tm.className = "time";
    tm.textContent = a.time;
    const lb = document.createElement("div");
    lb.className = "lbl";
    lb.textContent = a.label || "অ্যালার্ম";
    left.append(tm, lb);

    const right = document.createElement("div");
    const tog = document.createElement("button");
    tog.textContent = a.on ? "চালু" : "বন্ধ";
    tog.addEventListener("click", () => { a.on = !a.on; saveAlarms(); renderAlarms(); });
    const del = document.createElement("button");
    del.className = "del";
    del.textContent = "মুছুন";
    del.addEventListener("click", () => { alarms.splice(i, 1); saveAlarms(); renderAlarms(); });
    right.append(tog, " ", del);

    li.append(left, right);
    ul.appendChild(li);
  });
}
$("addAlarm").addEventListener("click", () => {
  const time = $("alarmTime").value;
  if (!time) { alert("অনুগ্রহ করে সময় বাছাই করুন"); return; }
  alarms.push({ time, label: $("alarmLabel").value.trim(), on: true, last: "" });
  $("alarmLabel").value = "";
  saveAlarms();
  renderAlarms();
});
function checkAlarms(t, now) {
  const stamp = `${pad(t.h)}:${pad(t.m)}`;
  const day = now.toDateString();
  alarms.forEach((a) => {
    if (a.on && a.time === stamp && a.last !== day + stamp) {
      a.last = day + stamp;
      saveAlarms();
      startRinging("⏰ " + (a.label || "অ্যালার্ম") + " — " + a.time);
    }
  });
}
renderAlarms();

/* ---------- স্টপওয়াচ ---------- */
let swRunning = false, swStart = 0, swElapsed = 0, swLaps = [];
function fmtSw(ms) {
  const cs = Math.floor(ms / 10) % 100;
  const s = Math.floor(ms / 1000) % 60;
  const m = Math.floor(ms / 60000) % 60;
  const h = Math.floor(ms / 3600000);
  return `${pad(h)}:${pad(m)}:${pad(s)}.${pad(cs)}`;
}
function swTick() {
  if (!swRunning) return;
  $("swDisplay").textContent = fmtSw(swElapsed + performance.now() - swStart);
  requestAnimationFrame(swTick);
}
$("swStart").addEventListener("click", () => {
  if (swRunning) {
    swElapsed += performance.now() - swStart;
    swRunning = false;
    $("swStart").textContent = "চালু";
  } else {
    swStart = performance.now();
    swRunning = true;
    $("swStart").textContent = "থামান";
    swTick();
  }
});
$("swLap").addEventListener("click", () => {
  if (!swRunning) return;
  swLaps.unshift(fmtSw(swElapsed + performance.now() - swStart));
  const ol = $("lapList");
  ol.innerHTML = "";
  swLaps.forEach((l) => {
    const li = document.createElement("li");
    li.textContent = l;
    ol.appendChild(li);
  });
});
$("swReset").addEventListener("click", () => {
  swRunning = false;
  swElapsed = 0;
  swLaps = [];
  $("swStart").textContent = "শুরু";
  $("swDisplay").textContent = "00:00:00.00";
  $("lapList").innerHTML = "";
});

/* ---------- টাইমার ---------- */
let tmTotal = 0, tmEnd = 0, tmRunning = false, tmInt = null;
function readTimerInputs() {
  const h = Math.max(0, parseInt($("tmH").value, 10) || 0);
  const m = Math.max(0, parseInt($("tmM").value, 10) || 0);
  const s = Math.max(0, parseInt($("tmS").value, 10) || 0);
  return (h * 3600 + m * 60 + s) * 1000;
}
function showTimer(ms) {
  const total = Math.ceil(ms / 1000);
  $("tmDisplay").textContent =
    `${pad(Math.floor(total / 3600))}:${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`;
}
["tmH", "tmM", "tmS"].forEach((id) =>
  $(id).addEventListener("input", () => { if (!tmRunning) showTimer(readTimerInputs()); })
);
$("tmStart").addEventListener("click", () => {
  if (tmRunning) {
    tmTotal = tmEnd - Date.now();
    tmRunning = false;
    clearInterval(tmInt);
    $("tmStart").textContent = "চালু";
    return;
  }
  if (!tmTotal) tmTotal = readTimerInputs();
  if (tmTotal <= 0) { alert("সময় দিন"); return; }
  tmEnd = Date.now() + tmTotal;
  tmRunning = true;
  $("tmStart").textContent = "থামান";
  tmInt = setInterval(() => {
    const left = tmEnd - Date.now();
    if (left <= 0) {
      clearInterval(tmInt);
      tmRunning = false;
      tmTotal = 0;
      showTimer(0);
      $("tmStart").textContent = "শুরু";
      startRinging("⏳ টাইমার শেষ!");
    } else {
      showTimer(left);
    }
  }, 100);
});
$("tmReset").addEventListener("click", () => {
  clearInterval(tmInt);
  tmRunning = false;
  tmTotal = 0;
  $("tmStart").textContent = "শুরু";
  showTimer(readTimerInputs());
});
showTimer(readTimerInputs());

/* ---------- চালু ---------- */
updateClock();
