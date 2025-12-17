// --- 1. 全域變數與設定 ---
let DICTIONARY = {}; // 詞庫將從 JSON 載入

// 介面翻譯對照 (移除了 body，新增 hair, figure)
const LABELS = { 
    "ethnicity": "種族", 
    "gender": "性別", 
    "hair": "髮型", 
    "figure": "身材", 
    "pose": "姿勢", 
    "outfit": "服裝", 
    "expression": "表情" 
};

// --- 2. 初始化與資料載入 ---

// 非同步載入 JSON 資料
async function loadData() {
    try {
        const response = await fetch('data.json');
        if (!response.ok) throw new Error("無法讀取資料庫");
        DICTIONARY = await response.json();
        
        // 資料載入完成後初始化介面
        initStaticFields();
        renderForm(); // 渲染角色欄位
        renderHistory(); // 渲染歷史
        console.log("詞庫載入成功");
    } catch (error) {
        console.error("Error loading dictionary:", error);
        alert("錯誤：無法讀取 data.json，請確保檔案存在且格式正確。");
    }
}

// 初始化靜態欄位 (畫風、環境等)
function initStaticFields() {
    ["genre", "vibe", "quality", "location", "lighting", "angle", "lens"].forEach(key => {
        createDatalist(`list-${key}`, DICTIONARY[key]);
        setExample(`hint-${key}`, key);
    });
}

function createDatalist(id, items) {
    const dl = document.getElementById(id);
    if(!dl || !items) return;
    dl.innerHTML = items.map(item => `<option value="${item.en}">${item.zh}</option>`).join('');
}

// 設定範例文字 (隨機取一個顯示)
function setExample(elementId, key) {
    const el = document.getElementById(elementId);
    if(el && DICTIONARY[key] && DICTIONARY[key].length > 0) {
        // 隨機取一個當範例，或者固定取第一個，這裡用隨機增加趣味性
        const randItem = DICTIONARY[key][Math.floor(Math.random() * DICTIONARY[key].length)];
        el.textContent = `例：${randItem.en} (${randItem.zh})`;
    }
}

// --- 3. 動態表單渲染 ---

// 渲染角色表單
function renderForm() {
    const container = document.getElementById('subjectsContainer');
    const num = document.getElementById('numSubjects').value;
    container.innerHTML = '';

    // 定義欄位順序
    const attrs = ["ethnicity", "gender", "hair", "figure", "outfit", "pose", "expression"];
    
    for(let i=0; i<num; i++) {
        const fieldset = document.createElement('fieldset');
        fieldset.innerHTML = `<legend>👤 角色 Subject ${i+1}</legend><div class="field-grid"></div>`;
        const grid = fieldset.querySelector('.field-grid');
        
        attrs.forEach(attr => {
            const listId = `list-s${i}-${attr}`;
            const inputId = `subject-${i}-${attr}`;
            const hintId = `hint-s${i}-${attr}`;
            
            grid.innerHTML += `
                <div class="input-unit">
                    <label>${LABELS[attr]}:</label>
                    <div class="input-wrap">
                        <input type="text" id="${inputId}" list="${listId}" placeholder="自訂或選擇...">
                        <datalist id="${listId}"></datalist>
                    </div>
                    <div class="field-hint" id="${hintId}"></div>
                </div>
            `;
            
            // 填充選項與範例 (確保 DOM 已建立)
            setTimeout(() => {
                createDatalist(listId, DICTIONARY[attr]);
                setExample(hintId, attr);
            }, 0);
        });
        container.appendChild(fieldset);
    }
}

// --- 4. 核心邏輯：隨機與生成 ---

// 隨機填值工具
function roll(targetId) {
    // 判斷是角色欄位還是全域欄位
    let key = targetId;
    if(targetId.includes('subject')) {
        // ID 格式: subject-0-hair -> 取 hair
        key = targetId.split('-').pop(); 
    }
    
    const el = document.getElementById(targetId);
    
    if (DICTIONARY[key] && el) {
        const randomItem = DICTIONARY[key][Math.floor(Math.random() * DICTIONARY[key].length)];
        el.value = randomItem.en;
    }
}

// 全域隨機按鈕
document.getElementById('randomizeBtn').onclick = () => {
    // 1. 隨機一般欄位
    ["genre", "vibe", "quality", "location", "lighting", "angle", "lens"].forEach(key => roll(key));
    
    // 2. 隨機所有角色的所有欄位
    const inputs = document.querySelectorAll('input[id^="subject-"]');
    inputs.forEach(input => roll(input.id));
    
    // 3. 自動提交生成
    generatePrompt();
};

// 反查中文 (Reverse Lookup)
function findChinese(key, enValue) {
    if(!enValue) return "";
    const found = DICTIONARY[key]?.find(item => item.en.toLowerCase() === enValue.toLowerCase());
    return found ? found.zh : enValue; // 找不到則回傳原值
}

// 生成 Prompt 主函數
function generatePrompt(e) {
    if(e) e.preventDefault();
    
    const data = {
        metadata: { timestamp: new Date().toLocaleString() },
        title: document.getElementById('title').value,
        prompt: "",
        chinese_ref: [],
        raw_json: {}
    };

    let enParts = [];
    let zhParts = [];

    // 1. 處理 Title
    if(data.title) {
        zhParts.push(`【標題】${data.title}`);
    }

    // 2. 處理角色
    const num = document.getElementById('numSubjects').value;
    let subjectsArr = [];
    const attrs = ["ethnicity", "gender", "hair", "figure", "outfit", "pose", "expression"];

    for(let i=0; i<num; i++) {
        let sEn = [];
        let sZh = [];
        let sObj = {};
        
        attrs.forEach(attr => {
            const val = document.getElementById(`subject-${i}-${attr}`).value;
            if(val) {
                sEn.push(val);
                const zhVal = findChinese(attr, val);
                sZh.push(zhVal);
                sObj[attr] = { en: val, zh: zhVal };
            }
        });

        if(sEn.length > 0) {
            const charPrompt = sEn.join(", ");
            enParts.push(charPrompt);
            subjectsArr.push(charPrompt);
            zhParts.push(`【角色 ${i+1}】${sZh.join(", ")}`);
            data.raw_json[`subject_${i+1}`] = sObj;
        }
    }

    // 3. 處理環境與風格
    ["location", "lighting", "genre", "vibe", "angle", "lens", "quality"].forEach(key => {
        const val = document.getElementById(key).value;
        if(val) {
            enParts.push(val);
            const zhVal = findChinese(key, val);
            zhParts.push(`【${key}】${zhVal}`);
            data.raw_json[key] = { en: val, zh: zhVal };
        }
    });

    // 組合最終結果
    data.prompt = enParts.join(", ");
    const zhText = zhParts.join("\n");

    // 顯示到 UI
    document.getElementById('out-en').textContent = data.prompt;
    document.getElementById('out-zh').textContent = zhText;
    document.getElementById('out-json').textContent = JSON.stringify(data.raw_json, null, 2);

    // 存入歷史
    saveHistory(data.prompt, zhText);
}

// --- 5. 歷史紀錄功能 (維持不變) ---
function saveHistory(en, zh) {
    if(!en) return;
    let history = JSON.parse(localStorage.getItem('v6_history') || '[]');
    history.unshift({ time: new Date().toLocaleTimeString(), en: en, zh: zh });
    if(history.length > 10) history.pop();
    localStorage.setItem('v6_history', JSON.stringify(history));
    renderHistory();
}

function renderHistory() {
    const list = document.getElementById('historyList');
    const history = JSON.parse(localStorage.getItem('v6_history') || '[]');
    list.innerHTML = history.map((item, index) => `
        <div class="history-item">
            <div class="history-meta">
                <span>🕒 ${item.time}</span>
                <button class="copy-btn" onclick="copyTextH('${index}')">複製</button>
            </div>
            <div class="history-prompt">${item.en}</div>
            <input type="hidden" id="h-${index}" value="${item.en}">
        </div>
    `).join('');
}

function clearHistory() {
    localStorage.removeItem('v6_history');
    renderHistory();
}

function copyTextH(index) {
    const val = document.getElementById(`h-${index}`).value;
    navigator.clipboard.writeText(val).then(() => alert("已複製歷史紀錄"));
}

function copyText(id) {
    const text = document.getElementById(id).textContent;
    navigator.clipboard.writeText(text).then(() => alert("已複製內容"));
}

// 綁定表單提交
document.getElementById('promptForm').addEventListener('submit', generatePrompt);

// 頁面載入執行 (改為呼叫 loadData)
document.addEventListener('DOMContentLoaded', loadData);