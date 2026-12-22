/* 데스크 레이서 — UI, 기록, Gemini(코스 디자이너 · 레이스 해설)
 * 서버 없이 브라우저에서 Gemini REST API를 직접 호출합니다. */
import { Race, fmt, DESK } from "./game.js";
import { BUILTIN, DEMO_AI, DEMO_COMMENTARY } from "./courses.js";

const $ = (s) => document.querySelector(s);
const API = "https://generativelanguage.googleapis.com/v1beta/models/";
const Q = new URLSearchParams(location.search);
const DEMO = Q.has("demo");
const state = {
  lang: Q.get("lang") || localStorage.getItem("dr.lang") || "ko",
  key: localStorage.getItem("dr.key") || "",
  model: localStorage.getItem("dr.model") || "gemini-2.5-flash",
  custom: JSON.parse(localStorage.getItem("dr.courses") || "[]"),
  best: JSON.parse(localStorage.getItem("dr.best") || "{}"),
  courseId: localStorage.getItem("dr.course") || "oval",
  lastStats: null,
};
if (DEMO && !state.custom.some((c) => c.id === DEMO_AI[0].id)) state.custom = [...DEMO_AI, ...state.custom];
const t = (k) => I18N[state.lang][k] ?? k;
const L = (o) => (typeof o === "string" ? o : o?.[state.lang] ?? o?.ko ?? "");
const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const allCourses = () => [...BUILTIN, ...state.custom];
const course = () => allCourses().find((c) => c.id === state.courseId) || BUILTIN[0];
const saveCustom = () => localStorage.setItem("dr.courses", JSON.stringify(state.custom.filter((c) => !c.id.startsWith("ai_demo"))));
function toast(msg) { const el = $("#toast"); el.textContent = msg; el.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove("on"), 2600); }

/* ---------- Gemini 호출 ---------- */
async function gemini(text, schema, temperature = 0.9) {
  if (!state.key) throw new Error(t("needKey"));
  const body = { contents: [{ role: "user", parts: [{ text }] }], generationConfig: { temperature } };
  if (schema) Object.assign(body.generationConfig, { responseMimeType: "application/json", responseSchema: schema });
  const r = await fetch(API + encodeURIComponent(state.model) + ":generateContent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": state.key },
    body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || r.statusText);
  const out = j.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  return schema ? JSON.parse(out) : out;
}

const COURSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING", description: "짧고 재미있는 코스 이름" },
    description: { type: "STRING", description: "코스 특징 한두 문장" },
    points: { type: "ARRAY", description: "닫힌 루프 순서대로의 트랙 중심선 좌표 8~16개", items: { type: "OBJECT", properties: { x: { type: "NUMBER" }, z: { type: "NUMBER" } }, required: ["x", "z"] } },
    props: { type: "ARRAY", items: { type: "OBJECT", properties: { type: { type: "STRING", enum: ["mug", "books", "pencil", "eraser", "sticky", "notebook"] }, x: { type: "NUMBER" }, z: { type: "NUMBER" }, rot: { type: "NUMBER", description: "라디안" } }, required: ["type", "x", "z"] } },
  },
  required: ["name", "description", "points", "props"],
};

/* 모델이 준 좌표를 책상 크기에 맞추고, 자기 교차가 있으면 중심각 순으로 정렬해 단순 폐곡선으로 만듭니다. */
function sanitize(pts) {
  let p = pts.map(({ x, z }) => [Number(x) || 0, Number(z) || 0]);
  const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cz = (Math.max(...zs) + Math.min(...zs)) / 2;
  const sc = Math.min(10 / Math.max(1, (Math.max(...xs) - Math.min(...xs)) / 2), 5.6 / Math.max(1, (Math.max(...zs) - Math.min(...zs)) / 2));
  p = p.map(([x, z]) => [+((x - cx) * sc).toFixed(2), +((z - cz) * sc).toFixed(2)]);
  const cross = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
  let bad = false; const n = p.length;
  for (let i = 0; i < n && !bad; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (cross(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])) { bad = true; break; } }
  if (bad) p.sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
  return p;
}

async function designCourse() {
  const prompt = $("#designIn").value.trim();
  const out = $("#designOut");
  if (!state.key) {
    if (!DEMO) { toast(t("needKey")); openKey(); return; }
    const d = DEMO_AI[0]; $("#designIn").value = L(d.prompt);
    selectCourse(d.id); out.textContent = `✨ ${L(d.name)} — ${L(d.desc)}`; toast(t("demoDesigned")); return;
  }
  const btn = $("#designBtn"); btn.disabled = true; out.textContent = t("designing");
  try {
    const r = await gemini(`당신은 책상 위 미니카 레이싱 게임의 코스 디자이너입니다. ${t("lang")}로 이름과 설명을 쓰세요.
요청: "${prompt || "재미있고 균형 잡힌 코스"}"
좌표계: 책상 위 x는 -10~10(가로), z는 -5.6~5.6(세로), 트랙 폭 1.8.
- points: 트랙 중심선을 진행 순서대로 8~16개. 닫힌 루프이며 스스로 교차하지 않아야 하고, 이웃하지 않은 구간끼리는 3 이상 떨어뜨리세요.
- props: 소품 3~7개(mug 반지름1, books 2.6x1.8, pencil 길이5.8, eraser, notebook 6.2x4.2, sticky 장식용). 트랙 바로 옆 바깥이나 안쪽 공간에 배치해 코스 성격을 살리세요(트랙 위에는 두지 말 것).`, COURSE_SCHEMA);
    const pts = sanitize(r.points || []);
    if (pts.length < 5) throw new Error("points < 5");
    const c = { id: "ai_" + Date.now().toString(36), ai: true, prompt, name: r.name, desc: r.description, points: pts,
      props: (r.props || []).slice(0, 8).map((p) => ({ type: p.type, x: Math.max(-DESK.hx + 1, Math.min(DESK.hx - 1, +p.x || 0)), z: Math.max(-DESK.hz + 1, Math.min(DESK.hz - 1, +p.z || 0)), rot: +p.rot || 0 })) };
    state.custom.push(c); saveCustom(); selectCourse(c.id);
    out.textContent = `✨ ${c.name} — ${c.desc}`; toast(t("designed"));
  } catch (e) { out.textContent = `${t("fail")}: ${e.message}`; }
  btn.disabled = false;
}

async function commentate(s) {
  state.lastStats = s;
  renderStats();
  const box = $("#comment"), name = L(course().name);
  box.removeAttribute("data-i18n");
  const view = { course: name, best: fmt(Math.min(...s.laps)), total: fmt(s.total), laps: s.laps.map((x, i) => `L${i + 1} ${fmt(x)}`).join(", "), off: s.off, hits: s.hits, top: s.top };
  $("#commentBtn").hidden = false;
  if (!state.key) { box.classList.remove("muted"); box.textContent = `[${t("demoTag")}] ` + DEMO_COMMENTARY[state.lang](view); return; }
  box.classList.add("muted"); box.textContent = t("commentating");
  try {
    const text = await gemini(`당신은 에너지 넘치는 모터스포츠 해설자입니다. 책상 위 미니카 타임트라이얼 결과를 ${t("lang")}로 해설하세요.
형식: 마크다운 없이 짧은 문단 3개, 각 문단 첫머리에 🎙️ 📊 🛠️ 이모지 — ① 레이스 하이라이트(실황 중계 톤) ② 랩별 기록 분석(가장 빠른/느린 랩, 이탈·충돌이 기록에 준 영향) ③ 다음 도전에서 줄일 수 있는 구체적 팁 3가지(몇 초 단축 가능한지 추정).
코스: ${name} — ${L(course().desc)}
결과(JSON): ${JSON.stringify({ lapTimesSec: s.laps.map((x) => +x.toFixed(2)), totalSec: +s.total.toFixed(2), offTrack: s.off, propHits: s.hits, topSpeedKmh: s.top, autopilot: s.auto })}`);
    box.classList.remove("muted"); box.textContent = text.trim();
  } catch (e) { box.textContent = `${t("fail")}: ${e.message}`; }
}

/* ---------- 렌더링 ---------- */
const thumb = (pts) => {
  const d = pts.map(([x, z], i) => `${i ? "L" : "M"}${((x + DESK.hx) / (DESK.hx * 2) * 54).toFixed(1)} ${((z + DESK.hz) / (DESK.hz * 2) * 34).toFixed(1)}`).join("") + "Z";
  return `<svg viewBox="0 0 54 34"><rect width="54" height="34" rx="5" fill="#a8703f"/><path d="${d}" fill="none" stroke="#3b3b42" stroke-width="3.2" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fbbf24" stroke-width=".6" stroke-dasharray="1.5 1.5"/></svg>`;
};
function renderCourses() {
  $("#courseList").innerHTML = allCourses().map((c) => `<li data-id="${c.id}" class="${c.id === state.courseId ? "on" : ""}">${thumb(c.points)}
    <div><b>${esc(L(c.name))}${c.ai ? `<span class="tag">${t("aiTag")}</span>` : ""}</b><small>${esc(L(c.desc))}</small></div>
    <div class="t">${state.best[c.id] ? "⏱ " + fmt(state.best[c.id]) : `<span class="muted">${t("noBest")}</span>`}${c.ai && !c.id.startsWith("ai_demo") ? `<button class="x" data-del="${c.id}" title="${t("del")}">✕</button>` : ""}</div></li>`).join("");
}
function renderStats() {
  const s = state.lastStats; if (!s) { $("#stats").innerHTML = ""; return; }
  $("#stats").innerHTML = [[t("totalTime"), fmt(s.total)], [t("bestLap"), fmt(Math.min(...s.laps))], [t("offCount"), s.off], [t("topSpeed"), s.top]].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("");
}
function render() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
  $("#langBtn").textContent = state.lang === "ko" ? "EN" : "한국어";
  $("#designIn").placeholder = t("designPh");
  $("#autoBtn").textContent = race.auto ? t("stopAuto") : t("autopilot");
  $("#startBtn").textContent = race.state === "idle" ? t("start") : t("restart");
  $("#demoBar").hidden = !DEMO;
  renderCourses(); renderStats();
  if (state.lastStats) commentRefreshDemo();
}
function commentRefreshDemo() { if (!state.key && state.lastStats) commentate(state.lastStats); }

/* ---------- 게임 연결 ---------- */
let bannerT;
const race = new Race($("#game"), {
  t, mini: $("#mini"),
  hud: (h) => { $("#hLap").textContent = `${h.lap}/${h.laps}`; $("#hTime").textContent = fmt(h.time); $("#hLast").textContent = fmt(h.last); $("#hBest").textContent = fmt(h.best); $("#hSpeed").textContent = h.speed; },
  banner: (text, sub, ms) => { const b = $("#banner"); b.innerHTML = `${esc(text)}${sub ? `<small>${esc(sub)}</small>` : ""}`; b.classList.add("on"); clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove("on"), ms); },
  getBest: () => state.best[state.courseId] ?? null,
  setBest: (v) => { state.best[state.courseId] = v; localStorage.setItem("dr.best", JSON.stringify(state.best)); renderCourses(); },
  finish: (s) => { commentate(s); $("#startBtn").textContent = t("restart"); },
});
function selectCourse(id) {
  state.courseId = id; localStorage.setItem("dr.course", id);
  race.load(course()); renderCourses(); $("#startBtn").textContent = t("start");
  if (race.auto) race.start();
}

/* ---------- 이벤트 ---------- */
function openKey() { $("#keyIn").value = state.key; $("#modelIn").value = state.model; $("#keyDlg").showModal(); }
$("#keyBtn").onclick = openKey;
$("#keySave").onclick = () => {
  state.key = $("#keyIn").value.trim(); state.model = $("#modelIn").value.trim() || "gemini-2.5-flash";
  localStorage.setItem("dr.key", state.key); localStorage.setItem("dr.model", state.model); toast(t("saved"));
};
$("#langBtn").onclick = () => { state.lang = state.lang === "ko" ? "en" : "ko"; localStorage.setItem("dr.lang", state.lang); render(); };
$("#startBtn").onclick = (e) => { e.currentTarget.blur(); race.auto = false; race.start(); render(); };
$("#autoBtn").onclick = (e) => { e.currentTarget.blur(); race.setAuto(!race.auto); render(); };
$("#designBtn").onclick = designCourse;
$("#commentBtn").onclick = () => state.lastStats && commentate(state.lastStats);
$("#courseList").addEventListener("click", (e) => {
  const del = e.target.dataset.del;
  if (del) { e.stopPropagation(); state.custom = state.custom.filter((c) => c.id !== del); saveCustom(); if (state.courseId === del) selectCourse("oval"); else renderCourses(); return; }
  const li = e.target.closest("li"); if (li) selectCourse(li.dataset.id);
});
const GAME_KEYS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD"];
addEventListener("keydown", (e) => {
  if (e.target.matches("input,textarea")) return;
  if (GAME_KEYS.includes(e.code)) {
    e.preventDefault(); race.keys[e.code] = true;
    if (race.auto) { race.auto = false; render(); }
    if (race.state === "idle") { race.start(); render(); }
  }
  if (e.code === "KeyR") { race.auto = false; race.start(); render(); }
});
addEventListener("keyup", (e) => { race.keys[e.code] = false; });
addEventListener("blur", () => { race.keys = {}; });
document.querySelectorAll("#touch button").forEach((b) => {
  const k = b.dataset.k;
  const on = (e) => { e.preventDefault(); race.keys[k] = true; if (race.auto) { race.auto = false; render(); } if (race.state === "idle") { race.start(); render(); } };
  const off = (e) => { e.preventDefault(); race.keys[k] = false; };
  b.addEventListener("pointerdown", on); b.addEventListener("pointerup", off); b.addEventListener("pointerleave", off); b.addEventListener("pointercancel", off);
});

/* ---------- 시작 ---------- */
if (!allCourses().some((c) => c.id === state.courseId)) state.courseId = "oval";
window.race = race; // 디버그·스크린샷용
race.load(course());
if (DEMO) {
  // 미리 생성된 해설 예시(키 없이도 AI 해설 화면을 확인할 수 있게)
  state.lastStats = { laps: [9.38, 8.71, 8.46], total: 26.55, off: 1, hits: 2, top: 189, auto: true };
  race.setAuto(true);
}
render();
