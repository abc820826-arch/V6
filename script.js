/* =========================================================
   V10 修正版：結構化輸出與鎖定邏輯
   ========================================================= */

let DICTIONARY = {};
let UI_LANG = "zh"; // 預設語系

// 嚴格定義 Subject 內部欄位，需對應要求的 JSON 格式
const SUBJECT_FIELDS = ["ethnicity", "gender", "body", "pose", "outfit", "expression"];

// 鎖定狀態與快照存儲
const BLOCK_LOCK = {
  style: false,
  character: false,
  camera: false,
  environment: false
};

const LOCKED_DATA = {
  style: null,
  subjects: null,
  camera: null,
  environment: null
};

const $ = id => document.getElementById(id);

/* ---------- 初始化 ---------- */
async function init() {
  try {
    const res = await fetch("data.json");
    DICTIONARY = await res.json();
    
    // 初始化 UI
    renderSubjects();
    updateDatalists();
    
    // 綁定語系切換 [修正問題 1]
    $("btn-lang-zh").onclick = () => switchLanguage("zh");
    $("btn-lang-en").onclick = () => switchLanguage("en");

    // 綁定按鈕功能
    $("btn-generate").onclick = generate;
    $("btn-random").onclick = randomize;
    $("btn-clearlocks").onclick = unlockAll;

    // 監聽角色數量變化
    $("numSubjects").oninput = () => {
      renderSubjects();
      updateDatalists();
    };

    // 鎖定按鈕事件
    document.querySelectorAll(".lock").forEach(btn => {
      btn.onclick = () => {
        const type = btn.dataset.lock;
        BLOCK_LOCK[type] = !BLOCK_LOCK[type];
        btn.classList.toggle("locked", BLOCK_LOCK[type]);
      };
    });

    generate();
  } catch (err) {
    console.error("初始化失敗:", err);
  }
}

/* ---------- 功能函式 ---------- */

function switchLanguage(lang) {
  UI_LANG = lang;
  updateDatalists();
  // 重新渲染 Subject 以更新 Placeholder 文字
  renderSubjects();
  updateDatalists();
}

function updateDatalists() {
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
            <input id="sub-${i}-${field}" class="input" list="list-${field}" placeholder="${UI_LANG === 'zh' ? '選擇' : 'Select'} ${field}">
          </div>
        `).join("")}
      </div>
    `;
    wrap.appendChild(card);
  }
}

function unlockAll() {
  for (const key in BLOCK_LOCK) {
    BLOCK_LOCK[key] = false;
    LOCKED_DATA[key] = null;
  }
  document.querySelectorAll(".lock").forEach(b => b.classList.remove("locked"));
}

/* ---------- 核心生成邏輯 [修正問題 2, 3, 4] ---------- */

function generate() {
  const currentData = {
    title: $("title").value,
    subjects: [],
    camera: {
      angle: $("angle").value,
      lens: "", // 介面目前無此欄位，預留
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

  // 抓取 Subject 資料
  const num = parseInt($("numSubjects").value || 1);
  for (let i = 0; i < num; i++) {
    let obj = {};
    SUBJECT_FIELDS.forEach(f => obj[f] = $(`sub-${i}-${f}`)?.value || "");
    currentData.subjects.push(obj);
  }

  // 處理鎖定邏輯：如果沒鎖，存入快照；如果鎖了，從快照讀取
  const finalOutput = { title: currentData.title };

  // Style 區塊
  if (BLOCK_LOCK.style && LOCKED_DATA.style) {
    finalOutput.style = LOCKED_DATA.style;
  } else {
    finalOutput.style = currentData.style;
    LOCKED_DATA.style = JSON.parse(JSON.stringify(currentData.style));
  }

  // Character (Subjects) 區塊
  if (BLOCK_LOCK.character && LOCKED_DATA.subjects) {
    finalOutput.subjects = LOCKED_DATA.subjects;
  } else {
    finalOutput.subjects = currentData.subjects;
    LOCKED_DATA.subjects = JSON.parse(JSON.stringify(currentData.subjects));
  }

  // Camera 區塊
  if (BLOCK_LOCK.camera && LOCKED_DATA.camera) {
    finalOutput.camera = LOCKED_DATA.camera;
  } else {
    finalOutput.camera = currentData.camera;
    LOCKED_DATA.camera = JSON.parse(JSON.stringify(currentData.camera));
  }

  // Environment 區塊
  if (BLOCK_LOCK.environment && LOCKED_DATA.environment) {
    finalOutput.environment = LOCKED_DATA.environment;
  } else {
    finalOutput.environment = currentData.environment;
    LOCKED_DATA.environment = JSON.parse(JSON.stringify(currentData.environment));
  }

  // 更新介面輸出
  $("out-json").textContent = JSON.stringify(finalOutput, null, 2);
  
  // 產生純文字 Prompt (僅供預覽)
  const flatPrompt = [
    finalOutput.style.genre,
    finalOutput.style.vibe,
    finalOutput.camera.angle,
    finalOutput.environment.location
  ].filter(Boolean).join(", ");
  $("out-en").textContent = flatPrompt;
  $("out-zh").textContent = "已更新 JSON 格式輸出";
}

function randomize() {
  const pick = (key) => {
    const list = DICTIONARY[key];
    if (!list) return "";
    return list[Math.floor(Math.random() * list.length)][UI_LANG];
  };

  // 僅針對未鎖定的欄位進行隨機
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

window.onload = init;