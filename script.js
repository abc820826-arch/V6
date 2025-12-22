/* =========================================================
   V10.1 STABLE - 完整標題中文化版
   ========================================================= */

let DICTIONARY = {};
let UI_LANG = "zh"; 

// 角色欄位定義
const SUBJECT_FIELDS = ["ethnicity", "gender", "body", "pose", "outfit", "expression"];

// [修正 1] 介面文字完全中文化定義
const UI_TEXT = {
  zh: {
    subtitle: "V9.5 介面手感 + 結構化輸出 + 區塊鎖定 + 隨機 + 負面自訂",
    labelTitle: "主題 (Title)",
    labelNum: "角色數量",
    secStyle: "風格設定 (Style)",
    labelGenre: "風格 (Genre)",
    labelVibe: "氛圍 (Vibe)",
    secSubjects: "角色細節 (Subjects)",
    secCamera: "鏡頭與環境 (Camera & Environment)",
    labelAngle: "構圖角度 (Angle)",
    labelLocation: "場景地點 (Location)",
    labelLighting: "光影打光 (Lighting)",
    labelQuality: "畫質處理 (Quality)",
    labelFree: "自由補充 (Free prompt)",
    labelNegative: "負面提示詞 (Negative)",
    btnGen: "立即生成 (Generate)",
    btnRand: "🎲 隨機靈感 (Random)",
    btnUnlock: "解除鎖定 (Unlock all)",
    secOutput: "輸出結果 (Output)",
    labels: {
      ethnicity: "族裔", gender: "性別", body: "身材", 
      pose: "動作", outfit: "服裝", expression: "表情"
    }
  },
  en: {
    subtitle: "V9.5 UX + Structured Output + Block Lock + Random + Negative",
    labelTitle: "Title",
    labelNum: "Subject Count",
    secStyle: "Style Settings",
    labelGenre: "Genre",
    labelVibe: "Vibe",
    secSubjects: "Subjects Detail",
    secCamera: "Camera & Environment",
    labelAngle: "Angle / Framing",
    labelLocation: "Location",
    labelLighting: "Lighting",
    labelQuality: "Quality / Processing",
    labelFree: "Free prompt",
    labelNegative: "Negative",
    btnGen: "Generate Now",
    btnRand: "🎲 Random",
    btnUnlock: "Unlock all",
    secOutput: "Output Result",
    labels: {
      ethnicity: "Ethnicity", gender: "Gender", body: "Body", 
      pose: "Pose", outfit: "Outfit", expression: "Expression"
    }
  }
};

const BLOCK_LOCK = { style: false, character: false, camera: false, environment: false };
const LOCKED_DATA = { style: null, subjects: null, camera: null, environment: null };
const $ = id => document.getElementById(id);

async function init() {
  try {
    const res = await fetch("data.json");
    DICTIONARY = await res.json();
    setupEventListeners();
    updateUIContent(); 
    generate();
  } catch (err) {
    console.error("初始化失敗:", err);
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

function switchLanguage(lang) {
  UI_LANG = lang;
  updateUIContent();
  generate(); 
}

// [修正 2] 負責刷新所有標題文字與下拉選單
function updateUIContent() {
  const t = UI_TEXT[UI_LANG];
  
  // 更新主要標題
  $("ui-subtitle").innerText = t.subtitle;
  $("ui-label-title").innerText = t.labelTitle;
  $("ui-label-num").innerText = t.labelNum;
  $("ui-sec-style").innerText = t.secStyle;
  $("ui-label-genre").innerText = t.labelGenre;
  $("ui-label-vibe").innerText = t.labelVibe;
  $("ui-sec-subjects").innerText = t.secSubjects;
  $("ui-sec-camera").innerText = t.secCamera;
  $("ui-label-angle").innerText = t.labelAngle;
  $("ui-label-location").innerText = t.labelLocation;
  $("ui-label-lighting").innerText = t.labelLighting;
  $("ui-label-quality").innerText = t.labelQuality;
  $("ui-label-free").innerText = t.labelFree;
  $("ui-label-negative").innerText = t.labelNegative;
  $("btn-generate").innerText = t.btnGen;
  $("btn-random").innerText = t.btnRand;
  $("btn-clearlocks").innerText = t.btnUnlock;
  $("ui-sec-output").innerText = t.secOutput;

  // 更新 datalist
  for (const key in DICTIONARY) {
    const dl = $(`list-${key}`);
    if (dl) {
      dl.innerHTML = DICTIONARY[key]
        .map(item => `<option value="${item[UI_LANG]}">`)
        .join("");
    }
  }
  
  // 重要：切換語系時重新渲染角色欄位，標籤才會變中文 [解決問題 2]
  renderSubjects();
}

function renderSubjects() {
  const wrap = $("subjects");
  const num = Math.max(1, Math.min(4, parseInt($("numSubjects").value || 1)));
  const t = UI_TEXT[UI_LANG];
  
  // 紀錄目前輸入的值，避免重新渲染後消失
  const savedValues = {};
  for (let i = 0; i < 4; i++) {
    SUBJECT_FIELDS.forEach(f => {
      const el = $(`sub-${i}-${f}`);
      if (el) savedValues[`sub-${i}-${f}`] = el.value;
    });
  }

  wrap.innerHTML = "";
  for (let i = 0; i < num; i++) {
    const card = document.createElement("div");
    card.className = "subjectCard";
    card.innerHTML = `
      <div class="subjectHead"><strong>Subject ${i + 1}</strong></div>
      <div class="grid2">
        ${SUBJECT_FIELDS.map(field => `
          <div>
            <label class="label">${t.labels[field] || field}</label>
            <input id="sub-${i}-${field}" class="input" list="list-${field}" placeholder="...">
          </div>
        `).join("")}
      </div>
    `;
    wrap.appendChild(card);
    
    // 寫回原本的值
    SUBJECT_FIELDS.forEach(f => {
      const el = $(`sub-${i}-${f}`);
      if (el && savedValues[`sub-${i}-${f}`]) el.value = savedValues[`sub-${i}-${f}`];
    });
  }
}

// [修正 3] 輸出邏輯優化（含中文翻譯還原）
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

  $("out-json").textContent = JSON.stringify(finalOutput, null, 2);
  
  // 生成英文 Prompt 時，嘗試尋找對應的英文鍵值
  const findEn = (key, val) => {
    if (!val) return "";
    const entry = DICTIONARY[key]?.find(i => i.zh === val || i.en === val);
    return entry ? entry.en : val;
  };

  const enParts = [
    findEn("genre", finalOutput.style.genre),
    findEn("vibe", finalOutput.style.vibe),
    findEn("angle", finalOutput.camera.angle),
    findEn("location", finalOutput.environment.location),
    findEn("lighting", finalOutput.environment.lighting),
    findEn("quality", finalOutput.camera.processing)
  ];

  finalOutput.subjects.forEach(s => {
    SUBJECT_FIELDS.forEach(f => enParts.push(findEn(f, s[f])));
  });

  if($("freeText").value) enParts.push($("freeText").value);
  $("out-en").textContent = enParts.filter(Boolean).join(", ");

  // 中文版本摘要 [解決問題 3]
  const zhSummary = `【標題】: ${finalOutput.title}\n【風格】: ${finalOutput.style.genre} (${finalOutput.style.vibe})\n【環境】: ${finalOutput.environment.location} / ${finalOutput.camera.angle}\n【打光】: ${finalOutput.environment.lighting}`;
  $("out-zh").textContent = zhSummary;
}

function randomize() {
  const pick = (key) => {
    const list = DICTIONARY[key];
    return list ? list[Math.floor(Math.random() * list.length)][UI_LANG] : "";
  };

  if (!BLOCK_LOCK.style) {
    $("genre").value = pick("genre");
    $("vibe").value = pick("vibe");
  }
  if (!BLOCK_LOCK.camera) {
    $("angle").value = pick("angle");
    $("quality").value = pick("quality");
  }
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