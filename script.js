/* =========================================================
   V10 STABLE - 結構化輸出與語系完全修復版
   ========================================================= */

let DICTIONARY = {};
let UI_LANG = "zh"; 

// 定義符合 JSON 要求的角色欄位
const SUBJECT_FIELDS = ["ethnicity", "gender", "body", "pose", "outfit", "expression"];

// 鎖定狀態快照 (儲存完整的物件結構)
const BLOCK_LOCK = { style: false, character: false, camera: false, environment: false };
const LOCKED_DATA = { style: null, subjects: null, camera: null, environment: null };

const $ = id => document.getElementById(id);

/* ---------- 初始化 ---------- */
async function init() {
  try {
    const res = await fetch("data.json");
    DICTIONARY = await res.json();
    
    setupEventListeners();
    renderSubjects(); // 初始化角色欄位
    updateUIContent(); // 初始化選單內容
    generate();
  } catch (err) {
    console.error("初始化失敗，請檢查 data.json:", err);
  }
}

function setupEventListeners() {
  // 語系切換
  $("btn-lang-zh").onclick = () => switchLanguage("zh");
  $("btn-lang-en").onclick = () => switchLanguage("en");

  // 功能按鈕
  $("btn-generate").onclick = generate;
  $("btn-random").onclick = randomize;
  $("btn-clearlocks").onclick = unlockAll;

  // 頁籤切換
  document.querySelectorAll(".tab").forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
      document.querySelectorAll(".out").forEach(o => o.classList.add("hidden"));
      tab.classList.add("active");
      $(`out-${tab.dataset.tab}`).classList.remove("hidden");
    };
  });

  // 鎖定按鈕
  document.querySelectorAll(".lock").forEach(btn => {
    btn.onclick = () => {
      const type = btn.dataset.lock;
      BLOCK_LOCK[type] = !BLOCK_LOCK[type];
      btn.classList.toggle("locked", BLOCK_LOCK[type]);
    };
  });

  // 角色數量監聽
  $("numSubjects").oninput = () => {
    renderSubjects();
    updateUIContent();
  };
}

/* ---------- 語系與選單管理 ---------- */

function switchLanguage(lang) {
  UI_LANG = lang;
  updateUIContent();
  generate(); // 切換語系後同步更新輸出內容
}

function updateUIContent() {
  // 更新所有 datalist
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
            <input id="sub-${i}-${field}" class="input" list="list-${field}" placeholder="Select ${field}">
          </div>
        `).join("")}
      </div>
    `;
    wrap.appendChild(card);
  }
}

/* ---------- 生成邏輯 (符合指定格式) ---------- */

function generate() {
  const num = parseInt($("numSubjects").value || 1);
  
  // 1. 抓取當前 UI 數據
  const currentSubjects = [];
  for (let i = 0; i < num; i++) {
    let subObj = {};
    SUBJECT_FIELDS.forEach(f => subObj[f] = $(`sub-${i}-${f}`)?.value || "");
    currentSubjects.push(subObj);
  }

  const currentData = {
    title: $("title").value,
    subjects: currentSubjects,
    camera: {
      angle: $("angle").value,
      lens: "", // 介面暫無，預留
      processing: $("quality").value
    },
    environment: {
      location: $("location").value,
      lighting: $("lighting").value
    },
    style: {
      genre: $("genre").value,
      vibe: $("vibe").value
    }
  };

  // 2. 處理鎖定邏輯 (如果鎖定則沿用舊數據)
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

  // 3. 更新介面輸出 [解決問題 2, 4]
  $("out-json").textContent = JSON.stringify(finalOutput, null, 2);
  
  // 英文 Prompt 拼接
  const enParts = [finalOutput.style.genre, finalOutput.style.vibe, finalOutput.camera.angle];
  finalOutput.subjects.forEach(s => enParts.push(...Object.values(s)));
  $("out-en").textContent = enParts.filter(Boolean).join(", ");

  // 中文摘要
  $("out-zh").textContent = `標題: ${finalOutput.title}\n風格: ${finalOutput.style.genre}\n場景: ${finalOutput.environment.location}`;
}

/* ---------- 隨機與解鎖 ---------- */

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