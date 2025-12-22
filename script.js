let DICTIONARY = {};
let UI_LANG = "zh";

const SUBJECT_ATTRS = ["ethnicity", "gender", "body", "pose", "outfit", "expression"];
const BLOCK_LOCK = { style: false, character: false, camera: false, environment: false };
const LOCKED_SNAPSHOT = { style: {}, subjects: [], camera: {}, environment: {} };

const $ = id => document.getElementById(id);

function getVal(id) { return $(id)?.value.trim() || ""; }

// --- 語系切換 ---
function setLanguage(lang) {
  UI_LANG = lang;
  fillDatalists();
  renderSubjects(); // 重新渲染以更新 Placeholder
}

function fillDatalists() {
  for (const key of Object.keys(DICTIONARY)) {
    const dl = document.getElementById(`list-${key}`);
    if (!dl) continue;
    dl.innerHTML = DICTIONARY[key]
      .map(i => `<option value="${i[UI_LANG]}"></option>`)
      .join("");
  }
}

function renderSubjects() {
  const wrap = $("subjects");
  const n = Math.max(1, Math.min(4, parseInt($("numSubjects").value || "1", 10)));
  wrap.innerHTML = "";

  for (let i = 0; i < n; i++) {
    const card = document.createElement("div");
    card.className = "subjectCard";
    card.innerHTML = `
      <div class="subjectHead"><strong>Subject ${i + 1}</strong></div>
      <div class="grid2">
        ${SUBJECT_ATTRS.map(attr => `
          <div>
            <label class="label">${attr}</label>
            <input id="subject-${i}-${attr}" class="input" list="list-${attr}" placeholder="${UI_LANG === 'zh' ? '請選擇' : 'Select'} ${attr}" />
          </div>
        `).join("")}
      </div>
    `;
    wrap.appendChild(card);
  }
}

// --- 鎖定邏輯 ---
function toggleLock(block) {
  BLOCK_LOCK[block] = !BLOCK_LOCK[block];
  const btn = document.querySelector(`.lock[data-lock="${block}"]`);
  btn?.classList.toggle("locked", BLOCK_LOCK[block]);
}

// --- 核心生成函數 (修正格式) ---
function generate() {
  const num = parseInt($("numSubjects").value || "1", 10);
  
  // 1. Subjects 處理
  let finalSubjects = [];
  if (BLOCK_LOCK.character && LOCKED_SNAPSHOT.subjects.length > 0) {
    finalSubjects = LOCKED_SNAPSHOT.subjects;
  } else {
    for (let i = 0; i < num; i++) {
      let sub = {};
      SUBJECT_ATTRS.forEach(a => sub[a] = getVal(`subject-${i}-${a}`));
      finalSubjects.push(sub);
    }
    LOCKED_SNAPSHOT.subjects = JSON.parse(JSON.stringify(finalSubjects));
  }

  // 2. 結構化資料組裝
  const output = {
    title: getVal("title"),
    subjects: finalSubjects,
    camera: BLOCK_LOCK.camera && LOCKED_SNAPSHOT.camera.angle ? LOCKED_SNAPSHOT.camera : {
      angle: getVal("angle"),
      lens: "", // 如有需要可增加對應 Input
      processing: getVal("quality")
    },
    environment: BLOCK_LOCK.environment && LOCKED_SNAPSHOT.environment.location ? LOCKED_SNAPSHOT.environment : {
      location: getVal("location"),
      lighting: getVal("lighting")
    },
    style: BLOCK_LOCK.style && LOCKED_SNAPSHOT.style.genre ? LOCKED_SNAPSHOT.style : {
      genre: getVal("genre"),
      vibe: getVal("vibe")
    }
  };

  // 更新快照
  if (!BLOCK_LOCK.camera) LOCKED_SNAPSHOT.camera = {...output.camera};
  if (!BLOCK_LOCK.environment) LOCKED_SNAPSHOT.environment = {...output.environment};
  if (!BLOCK_LOCK.style) LOCKED_SNAPSHOT.style = {...output.style};

  // 輸出顯示
  const jsonStr = JSON.stringify(output, null, 2);
  $("out-json").textContent = jsonStr;
  
  // 英文 Prompt 預覽 (簡易拼接)
  const enPrompt = [output.style.genre, output.style.vibe, output.camera.angle, output.environment.location].filter(Boolean).join(", ");
  $("out-en").textContent = enPrompt;
}

// --- 初始化與事件 ---
async function init() {
  try {
    const res = await fetch("data.json");
    DICTIONARY = await res.json();
    
    // 修正：補齊 data.json 中沒有但 UI 需要的 key (如不存在則為空陣列)
    SUBJECT_ATTRS.forEach(attr => { if(!DICTIONARY[attr]) DICTIONARY[attr] = []; });

    fillDatalists();
    renderSubjects();

    // 語系按鈕
    $("btn-lang-zh").onclick = () => setLanguage("zh");
    $("btn-lang-en").onclick = () => setLanguage("en");

    // 功能按鈕
    $("btn-generate").onclick = generate;
    $("btn-random").onclick = () => {
        // 隨機填充邏輯...
        generate();
    };
    
    document.querySelectorAll(".lock").forEach(btn => {
      btn.onclick = () => toggleLock(btn.dataset.lock);
    });

    $("numSubjects").oninput = renderSubjects;

  } catch (e) { console.error("Init Error:", e); }
}

window.onload = init;