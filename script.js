/* =========================================================
   V10 STABLE SCRIPT
   - Auto ensure datalist
   - Data-driven UI
   - Block lock (lock output snapshot)
   ========================================================= */

let DICTIONARY = {};
let UI_LANG = "zh";

/* ---------- CONFIG ---------- */

const SUBJECT_ATTRS = [
  "gender",
  "age",
  "species",
  "ethnicity",
  "hairStyle",
  "hairColor",
  "body",
  "outfit",
  "accessories",
  "pose",
  "expression"
];

const BLOCK_LOCK = {
  style: false,
  character: false,
  outfit: false,
  camera: false,
  environment: false,
  lighting: false
};

const LOCKED_VALUE = {
  style: "",
  character: "",
  outfit: "",
  camera: "",
  environment: "",
  lighting: ""
};

/* ---------- UTIL ---------- */

const $ = id => document.getElementById(id);

function getVal(id) {
  const el = $(id);
  return el ? el.value.trim() : "";
}

function setVal(id, v) {
  const el = $(id);
  if (el) el.value = v || "";
}

function pickRandom(list) {
  if (!list || !list.length) return "";
  const item = list[Math.floor(Math.random() * list.length)];
  return item[UI_LANG] || item.zh || item.en || "";
}

/* ---------- DATA ↔ UI ---------- */

/* 🔑 關鍵修正：確保每個 data key 都有 datalist */
function ensureDatalists() {
  const frag = document.createDocumentFragment();

  for (const key of Object.keys(DICTIONARY)) {
    const id = `list-${key}`;
    if (!document.getElementById(id)) {
      const dl = document.createElement("datalist");
      dl.id = id;
      frag.appendChild(dl);
    }
  }
  document.body.appendChild(frag);
}

function fillDatalists() {
  for (const key of Object.keys(DICTIONARY)) {
    const dl = document.getElementById(`list-${key}`);
    if (!dl) continue;

    dl.innerHTML = DICTIONARY[key]
      .map(i => `<option value="${i[UI_LANG] || i.zh || i.en}"></option>`)
      .join("");
  }
}

/* ---------- SUBJECTS ---------- */

function renderSubjects() {
  const wrap = $("subjects");
  if (!wrap) return;

  const n = Math.max(1, Math.min(4, parseInt(getVal("numSubjects") || "1", 10)));
  wrap.innerHTML = "";

  for (let i = 0; i < n; i++) {
    const card = document.createElement("div");
    card.className = "subjectCard";

    card.innerHTML = `
      <div class="subjectHead">
        <strong>Subject ${i + 1}</strong>
      </div>
      <div class="grid2">
        ${SUBJECT_ATTRS.map(attr => `
          <div>
            <label class="label">${attr}</label>
            <input
              id="subject-${i}-${attr}"
              class="input"
              list="list-${attr}"
              placeholder="${attr}"
            />
          </div>
        `).join("")}
      </div>
    `;

    wrap.appendChild(card);
  }
}

/* ---------- LOCK ---------- */

function toggleLock(block) {
  BLOCK_LOCK[block] = !BLOCK_LOCK[block];
  const btn = document.querySelector(`.lock[data-lock="${block}"]`);
  if (btn) btn.classList.toggle("locked", BLOCK_LOCK[block]);
}

function unlockAll() {
  Object.keys(BLOCK_LOCK).forEach(k => BLOCK_LOCK[k] = false);
  document.querySelectorAll(".lock").forEach(b => b.classList.remove("locked"));
}

function resolveBlock(block, value) {
  if (BLOCK_LOCK[block] && LOCKED_VALUE[block]) {
    return LOCKED_VALUE[block];
  }
  if (value) LOCKED_VALUE[block] = value;
  return value;
}

/* ---------- GENERATE ---------- */

function generate() {
  const parts = [];

  // Quality
  const quality = getVal("quality");
  if (quality) parts.push(quality);

  // Style
  const style = resolveBlock(
    "style",
    [getVal("genre"), getVal("vibe")].filter(Boolean).join(", ")
  );
  if (style) parts.push(style);

  // Character
  const subjectCount = Math.max(1, Math.min(4, parseInt(getVal("numSubjects") || "1", 10)));
  const charParts = [];

  for (let i = 0; i < subjectCount; i++) {
    const attrs = [];
    SUBJECT_ATTRS.forEach(attr => {
      const v = getVal(`subject-${i}-${attr}`);
      if (v) attrs.push(v);
    });
    if (attrs.length) charParts.push(`(${attrs.join(", ")})`);
  }

  const character = resolveBlock("character", charParts.join(" and "));
  if (character) parts.push(character);

  // Camera / Env / Lighting
  const camera = resolveBlock("camera", getVal("angle"));
  if (camera) parts.push(camera);

  const environment = resolveBlock("environment", getVal("location"));
  if (environment) parts.push(environment);

  const lighting = resolveBlock("lighting", getVal("lighting"));
  if (lighting) parts.push(lighting);

  // Free
  const free = getVal("freeText");
  if (free) parts.push(free);

  // Negative（不預設）
  const negative = getVal("negativeText");
  if (negative) parts.push(`--negative ${negative}`);

  $("out-en").textContent = parts.join(", ");
  $("out-json").textContent = JSON.stringify({ prompt: parts.join(", ") }, null, 2);
  $("out-zh").textContent = parts.join("，");
}

/* ---------- RANDOM ---------- */

function randomizeAll() {
  ["genre", "vibe", "angle", "location", "lighting", "quality"].forEach(key => {
    setVal(key, pickRandom(DICTIONARY[key]));
  });

  const n = Math.max(1, Math.min(4, parseInt(getVal("numSubjects") || "1", 10)));
  for (let i = 0; i < n; i++) {
    SUBJECT_ATTRS.forEach(attr => {
      setVal(`subject-${i}-${attr}`, pickRandom(DICTIONARY[attr]));
    });
  }

  generate();
}

/* ---------- INIT ---------- */

async function init() {
  const res = await fetch("data.json");
  DICTIONARY = await res.json();

  ensureDatalists();   // 🔥 核心修正
  fillDatalists();

  renderSubjects();

  $("numSubjects")?.addEventListener("input", () => {
    renderSubjects();
    fillDatalists();
  });

  document.querySelectorAll(".lock").forEach(btn => {
    btn.addEventListener("click", () => toggleLock(btn.dataset.lock));
  });

  $("btn-generate")?.addEventListener("click", generate);
  $("btn-random")?.addEventListener("click", randomizeAll);
  $("btn-clearlocks")?.addEventListener("click", unlockAll);

  generate();
}

window.addEventListener("load", init);
