/* =========================================================
   V10.1 STABLE - 語系與角色選單完全修復版
   ========================================================= */

let DICTIONARY = {};
let UI_LANG = "zh"; 

// 定義符合 JSON 要求的角色欄位
const SUBJECT_FIELDS = ["ethnicity", "gender", "body", "pose", "outfit", "expression"];

// 介面文字定義 (補齊中文介面設定) [解決問題 1]
const UI_TEXT = {
  zh: {
    title: "主題",
    subNum: "角色數量",
    style: "風格設定",
    subjects: "角色細節",
    cameraEnv: "鏡頭與環境",
    free: "自由補充",
    negative: "負面提示詞",
    btnGen: "立即生成",
    btnRand: "🎲 隨機靈感",
    btnUnlock: "解鎖全部",
    labels: {
      genre: "風格 (Genre)",
      vibe: "氛圍 (Vibe)",
      angle: "構圖角度 (Angle)",
      location: "場景地點 (Location)",
      lighting: "光影打光 (Lighting)",
      quality: "畫質處理 (Quality)"
    }
  },
  en: {
    title: "Title",
    subNum: "Subject Count",
    style: "Style Settings",
    subjects: "Subjects Detail",
    cameraEnv: "Camera & Environment",
    free: "Free Prompt",
    negative: "Negative",
    btnGen: "Generate",
    btnRand: "🎲 Random",
    btnUnlock: "Unlock all",
    labels: {
      genre: "Genre",
      vibe: "Vibe",
      angle: "Angle / Framing",
      location: "Location",
      lighting: "Lighting",
      quality: "Quality / Processing"
    }
  }
};

// 鎖定狀態快照
const BLOCK_LOCK = { style: false, character: false, camera: false, environment: false };
const LOCKED_DATA = { style: null, subjects: null, camera: null, environment: null };

const $ = id => document.getElementById(id);

/* ---------- 初始化 ---------- */
async function init() {
  try {
    const res = await fetch("data.json");
    DICTIONARY = await res.json();
    
    setupEventListeners();
    renderSubjects(); 
    updateUIContent(); 
    generate();
  } catch (err) {
    console.error("初始化失敗，請檢查 data.json:", err);
  }
}

function setupEventListeners() {
  $("btn-lang-zh").onclick = () => switchLanguage("zh");
  $("btn-lang-en").onclick = () => switchLanguage("en");
  $("btn-generate").onclick = generate;
  $("btn-random").onclick = randomize;
  $("btn-clearlocks").onclick = unlockAll;

  document.querySelectorAll(".tab").forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
      document.querySelectorAll(".out").forEach(o => o.classList.add("hidden"));
      tab.classList.add("active");
      $(`out-${tab.dataset.tab}`).classList.remove("hidden");
    };
  });

  document.querySelectorAll(".lock").forEach(btn => {
    btn.onclick = () => {
      const type = btn.dataset.lock;
      BLOCK_LOCK[type] = !BLOCK_LOCK[type];
      btn.classList.toggle("locked", BLOCK_LOCK[type]);
    };
  });

  $("numSubjects").oninput = () => {
    renderSubjects();
    updateUIContent();
  };
}

/* ---------- 語系與選單管理 ---------- */

function switchLanguage(lang) {
  UI_LANG = lang;
  updateUIContent();
  renderSubjects(); // 重新渲染角色區塊以套用語系 [解決問題 2]
  generate();
}

function updateUIContent() {
  const t = UI_TEXT[UI_LANG];
  
  // 更新靜態標籤文字 [解決問題 1]
  document.querySelector("label[for='title']").innerText = t.title;
  document.querySelector("label[for='numSubjects']").innerText = t.subNum;
  document.querySelector("#style-h2").innerText = t.style;
  document.querySelector("#subjects-h2").innerText = t.subjects;
  document.querySelector("#camera-h2").innerText = t.cameraEnv;
  
  // 更新功能鍵標籤
  $("btn-generate").innerText = t.btnGen;
  $("btn-random").innerText = t.btnRand;
  $("btn-clearlocks").innerText = t.btnUnlock;

  // 更新所有特定輸入框標籤
  for (const key in t.labels) {
    const labelEl = document.querySelector(`label[for='${key}']`);
    if (labelEl) labelEl.innerText = t.labels[key];
  }

  // 更新所有 datalist (下拉選單中文) [解決問題 1]
  for (const key in DICTIONARY) {
    const dl = $(`list-${key}`);
    if (dl) {
      dl.innerHTML = DICTIONARY[key]
        .map(item => `<option value="${item[UI_LANG]}">`)
        .join("");
    }
  }
}

function renderSubjects() {
  const wrap = $("subjects");
  const num = Math.max(1, Math.min(4, parseInt($("numSubjects").value || 1)));
  wrap.innerHTML = "";

  for (let i = 0; i < num; i++) {
    const card = document.createElement("div");
    card.className = "subjectCard";
    card.innerHTML = `
      <div class="subjectHead"><strong>Subject ${i + 1}</strong></div>
      <div class="grid2">
        ${SUBJECT_FIELDS.map(field => `
          <div>
            <label class="label">${field}</label>
            <input id="sub-${i}-${field}" class="input" list="list-${field}" placeholder="選取或輸入...">
          </div>
        `).join("")}
      </div>
    `;
    wrap.appendChild(card);
  }
}

/* ---------- 生成與輸出 (中英雙語輸出) [解決問題 3] ---------- */

function generate() {
  const num = parseInt($("numSubjects").value || 1);
  
  const currentSubjects = [];
  for (let i = 0; i < num; i++) {
    let subObj = {};
    SUBJECT_FIELDS.forEach(f => subObj[f] = $(`sub-${i}-${f}`)?.value || "");
    currentSubjects.push(subObj);
  }

  const currentData = {
    title: $("title").value,
    subjects: currentSubjects,
    camera: { angle: $("angle").value, lens: "", processing: $("quality").value },
    environment: { location: $("location").value, lighting: $("lighting").value },
    style: { genre: $("genre").value, vibe: $("vibe").value }
  };

  const finalOutput = { title: currentData.title };
  const checkLock = (key, data, lockKey) => {
    if (BLOCK_LOCK[lockKey] && LOCKED_DATA[key]) {
      finalOutput[key] = LOCKED_DATA[key];
    } else {
      finalOutput[key] = data;
      LOCKED_DATA[key] = JSON.parse(JSON.stringify(data));
    }
  };

  checkLock('style', currentData.style, 'style');
  checkLock('subjects', currentData.subjects, 'character');
  checkLock('camera', currentData.camera, 'camera');
  checkLock('environment', currentData.environment, 'environment');

  // 更新介面輸出
  $("out-json").textContent = JSON.stringify(finalOutput, null, 2);
  
  // 英文 Prompt 拼接 (將輸入值對應回 DICTIONARY 的英文)
  const getEn = (key, val) => {
    if (!val) return "";
    const item = DICTIONARY[key]?.find(i => i.zh === val || i.en === val);
    return item ? item.en : val;
  };

  const enParts = [
    getEn("genre", finalOutput.style.genre),
    getEn("vibe", finalOutput.style.vibe),
    getEn("angle", finalOutput.camera.angle),
    getEn("location", finalOutput.environment.location),
    getEn("lighting", finalOutput.environment.lighting),
    getEn("quality", finalOutput.camera.processing)
  ];
  
  finalOutput.subjects.forEach(s => {
    SUBJECT_FIELDS.forEach(f => enParts.push(getEn(f, s[f])));
  });
  
  if($("freeText").value) enParts.push($("freeText").value);
  $("out-en").textContent = enParts.filter(Boolean).join(", ");

  // 中文摘要版本
  const zhSummary = `【主題】: ${finalOutput.title}\n【風格】: ${finalOutput.style.genre} (${finalOutput.style.vibe})\n【環境】: ${finalOutput.environment.location} / ${finalOutput.camera.angle}\n【品質】: ${finalOutput.camera.processing}`;
  $("out-zh").textContent = zhSummary;
}

/* ---------- 其他功能 ---------- */

function randomize() {
  const pick = (key) => {
    const list = DICTIONARY[key];
    return list ? list[Math.floor(Math.random() * list.length)][UI_LANG] : "";
  };

  if (!BLOCK_LOCK.style) {
    $("genre").value = pick("genre");
    $("vibe").value = pick("vibe");
  }
  if (!BLOCK_LOCK.camera) $("angle").value = pick("angle");
  if (!BLOCK_LOCK.environment) {
    $("location").value = pick("location");
    $("lighting").value = pick("lighting");
  }
  if (!BLOCK_LOCK.character) {
    const num = parseInt($("numSubjects").value || 1);
    for (let i = 0; i < num; i++) {
      SUBJECT_FIELDS.forEach(f => {
        const input = $(`sub-${i}-${f}`);
        if (input) input.value = pick(f);
      });
    }
  }
  generate();
}

function unlockAll() {
  Object.keys(BLOCK_LOCK).forEach(k => BLOCK_LOCK[k] = false);
  document.querySelectorAll(".lock").forEach(b => b.classList.remove("locked"));
}

window.onload = init;