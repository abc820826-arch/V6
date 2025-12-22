let DICTIONARY = {};
let UI_LANG = "zh";

// ✅ 修正：這裡不能有 "..."，否則整支 JS 直接壞掉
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

// 區塊鎖定：鎖「輸出結果快照」，不鎖輸入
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

function $(id){ return document.getElementById(id); }

function getVal(id){
  const el = $(id);
  return el ? (el.value || "").trim() : "";
}

function setVal(id, v){
  const el = $(id);
  if (el) el.value = v ?? "";
}

function mapToLang(key, raw){
  // raw 可能是 zh 或 en 或自輸入
  const list = DICTIONARY[key];
  if (!list) return raw;
  const item = list.find(x => x.zh === raw || x.en === raw);
  if (!item) return raw;
  return item[UI_LANG] || raw;
}

function toEN(key, raw){
  const list = DICTIONARY[key];
  if (!list) return raw;
  const item = list.find(x => x.zh === raw || x.en === raw);
  return item ? item.en : raw;
}

function toZH(key, raw){
  const list = DICTIONARY[key];
  if (!list) return raw;
  const item = list.find(x => x.zh === raw || x.en === raw);
  return item ? item.zh : raw;
}

function fillDatalist(){
  for (const key of Object.keys(DICTIONARY)) {
    const dl = document.getElementById(`list-${key}`);
    if (!dl) continue;
    dl.innerHTML = DICTIONARY[key].map(i => `<option value="${i[UI_LANG] || i.zh}"></option>`).join("");
  }
}

function renderSubjects(){
  const n = Math.max(1, Math.min(4, parseInt(getVal("numSubjects") || "1", 10)));
  const wrap = $("subjects");
  if (!wrap) return;

  wrap.innerHTML = "";
  for (let i = 0; i < n; i++) {
    const card = document.createElement("div");
    card.className = "subjectCard";
    card.innerHTML = `
      <div class="subjectHead">
        <strong>Subject ${i+1}</strong>
        <span class="muted">可自由輸入或用選單</span>
      </div>
      <div class="grid2">
        ${SUBJECT_ATTRS.map(attr => `
          <div>
            <label class="label">${attr}</label>
            <input id="subject-${i}-${attr}" class="input" list="list-${attr}" placeholder="${attr}" />
          </div>
        `).join("")}
      </div>
    `;
    wrap.appendChild(card);
  }
}

function toggleLock(block){
  BLOCK_LOCK[block] = !BLOCK_LOCK[block];
  const btn = document.querySelector(`.lock[data-lock="${block}"]`);
  if (btn) btn.classList.toggle("locked", BLOCK_LOCK[block]);
}

function unlockAll(){
  for (const k of Object.keys(BLOCK_LOCK)) BLOCK_LOCK[k] = false;
  document.querySelectorAll(".lock").forEach(el => el.classList.remove("locked"));
}

function resolveBlock(blockName, valuesCSV){
  // valuesCSV: 直接傳入已整理好的字串（適合鎖快照）
  if (BLOCK_LOCK[blockName] && LOCKED_VALUE[blockName]) return LOCKED_VALUE[blockName];
  if (valuesCSV) LOCKED_VALUE[blockName] = valuesCSV;
  return valuesCSV;
}

function buildOutputs(){
  const title = getVal("title");

  // Style
  const styleZh = [getVal("genre"), getVal("vibe")].filter(Boolean).join(", ");
  const styleEn = [
    toEN("genre", getVal("genre")),
    toEN("vibe", getVal("vibe"))
  ].filter(v => v && v.trim()).join(", ");
  const styleBlockEn = resolveBlock("style", styleEn);
  const styleBlockZh = resolveBlock("style", styleZh);

  // Subjects
  const n = Math.max(1, Math.min(4, parseInt(getVal("numSubjects") || "1", 10)));
  const subjects = [];
  const subjectsEnParts = [];

  for (let i = 0; i < n; i++) {
    const obj = {};
    const enParts = [];

    for (const attr of SUBJECT_ATTRS) {
      const raw = getVal(`subject-${i}-${attr}`);
      if (!raw) continue;

      obj[attr] = raw;

      // 英文 prompt 用 en
      enParts.push(toEN(attr, raw));
    }

    subjects.push(obj);

    if (enParts.length) {
      subjectsEnParts.push(`(1 ${enParts.join(", ")})`);
    }
  }

  const charBlockEn = resolveBlock("character", subjectsEnParts.join(" and "));
  const charBlockZh = resolveBlock("character", subjects.map((s, i) => `角色${i+1}: ${Object.values(s).join(", ")}`).join(" | "));

  // Outfit lock：用 subjects 的 outfit/accessories 聚合（可鎖）
  const outfitEn = subjects.map(s => [s.outfit, s.accessories].filter(Boolean).map(v => toEN("outfit", v) || v).join(", ")).filter(Boolean).join(" | ");
  const outfitZh = subjects.map(s => [s.outfit, s.accessories].filter(Boolean).join(", ")).filter(Boolean).join(" | ");
  const outfitBlockEn = resolveBlock("outfit", outfitEn);
  const outfitBlockZh = resolveBlock("outfit", outfitZh);

  // Camera / Env / Lighting / Quality
  const angleRaw = getVal("angle");
  const locationRaw = getVal("location");
  const lightingRaw = getVal("lighting");
  const qualityRaw = getVal("quality");

  const cameraEn = resolveBlock("camera", [toEN("angle", angleRaw)].filter(Boolean).join(", "));
  const cameraZh = resolveBlock("camera", [angleRaw].filter(Boolean).join(", "));

  const envEn = resolveBlock("environment", [toEN("location", locationRaw)].filter(Boolean).join(", "));
  const envZh = resolveBlock("environment", [locationRaw].filter(Boolean).join(", "));

  const lightEn = resolveBlock("lighting", [toEN("lighting", lightingRaw)].filter(Boolean).join(", "));
  const lightZh = resolveBlock("lighting", [lightingRaw].filter(Boolean).join(", "));

  const qualityEn = [toEN("quality", qualityRaw)].filter(Boolean).join(", ");
  const qualityZh = [qualityRaw].filter(Boolean).join(", ");

  const free = getVal("freeText");
  const negative = getVal("negativeText");

  // ✅ 你先前給的 JSON 模板輸出（可直接用在你的網站格式）
  const outJSON = {
    title: title || "",
    subjects: subjects.map(s => ({
      ethnicity: s.ethnicity || "",
      gender: s.gender || "",
      body: s.body || "",
      pose: s.pose || "",
      outfit: s.outfit || "",
      expression: s.expression || "",
      accessories: s.accessories || "",
      hairStyle: s.hairStyle || "",
      hairColor: s.hairColor || "",
      age: s.age || "",
      species: s.species || ""
    })),
    camera: {
      angle: angleRaw || "",
      lens: "", // 你的 data.json 沒有 lens key；之後若你新增可直接接上
      processing: qualityRaw || ""
    },
    environment: {
      location: locationRaw || "",
      lighting: lightingRaw || ""
    },
    style: {
      genre: getVal("genre") || "",
      vibe: getVal("vibe") || ""
    },
    freeText: free || "",
    negative: negative || ""
  };

  // EN Prompt（結構化 + 不預設 negative）
  const enParts = [
    qualityEn,
    styleBlockEn,
    charBlockEn,
    outfitBlockEn,
    cameraEn,
    envEn,
    lightEn,
    free
  ].filter(Boolean);

  if (negative) enParts.push(`--negative ${negative}`);

  const outEN = enParts.join(", ");

  // ZH Summary（給你快速檢查）
  const zhLines = [
    `【主題】${title || ""}`,
    `【風格】${styleBlockZh || ""}`,
    `【角色】${charBlockZh || ""}`,
    `【服裝】${outfitBlockZh || ""}`,
    `【構圖】${cameraZh || ""}`,
    `【場景】${envZh || ""}`,
    `【打光】${lightZh || ""}`,
    `【畫質】${qualityZh || ""}`,
    free ? `【補充】${free}` : "",
    negative ? `【Negative】${negative}` : ""
  ].filter(Boolean).join("\n");

  return { outJSON, outEN, outZH: zhLines };
}

function generate(){
  const { outJSON, outEN, outZH } = buildOutputs();
  $("out-json").textContent = JSON.stringify(outJSON, null, 2);
  $("out-en").textContent = outEN;
  $("out-zh").textContent = outZH;
}

function randomPick(key){
  const list = DICTIONARY[key];
  if (!list || !list.length) return "";
  const item = list[Math.floor(Math.random() * list.length)];
  return item[UI_LANG] || item.zh || "";
}

function randomizeAll(){
  // 不隨機 negative / freeText
  setVal("genre", randomPick("genre"));
  setVal("vibe", randomPick("vibe"));
  setVal("angle", randomPick("angle"));
  setVal("location", randomPick("location"));
  setVal("lighting", randomPick("lighting"));
  setVal("quality", randomPick("quality"));

  const n = Math.max(1, Math.min(4, parseInt(getVal("numSubjects") || "1", 10)));
  for (let i = 0; i < n; i++) {
    for (const attr of SUBJECT_ATTRS) {
      setVal(`subject-${i}-${attr}`, randomPick(attr));
    }
  }
  generate();
}

function copyOut(id){
  const text = $(id)?.textContent || "";
  if (!text) return;
  navigator.clipboard.writeText(text).catch(()=>{});
}

function setupTabs(){
  document.querySelectorAll(".tab").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");

      const tab = btn.dataset.tab;
      $("out-json").classList.toggle("hidden", tab !== "json");
      $("out-en").classList.toggle("hidden", tab !== "en");
      $("out-zh").classList.toggle("hidden", tab !== "zh");
    });
  });
}

async function init(){
  const res = await fetch("data.json");
  DICTIONARY = await res.json();

  // lang buttons
  $("btn-lang-zh").addEventListener("click", () => { UI_LANG = "zh"; fillDatalist(); });
  $("btn-lang-en").addEventListener("click", () => { UI_LANG = "en"; fillDatalist(); });

  // locks
  document.querySelectorAll(".lock").forEach(btn => {
    btn.addEventListener("click", () => toggleLock(btn.dataset.lock));
  });
  $("btn-clearlocks").addEventListener("click", unlockAll);

  // subjects
  $("numSubjects").addEventListener("input", () => {
    renderSubjects();
    fillDatalist();
  });

  // actions
  $("btn-generate").addEventListener("click", generate);
  $("btn-random").addEventListener("click", randomizeAll);

  // copy
  $("btn-copy-json").addEventListener("click", () => copyOut("out-json"));
  $("btn-copy-en").addEventListener("click", () => copyOut("out-en"));
  $("btn-copy-zh").addEventListener("click", () => copyOut("out-zh"));

  setupTabs();

  renderSubjects();
  fillDatalist();
  generate();
}

window.addEventListener("load", init);
