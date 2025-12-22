let DICTIONARY = {};

// ===== Block Lock State =====
const BLOCK_LOCK = {
  style: false,
  character: false,
  outfit: false,
  camera: false,
  environment: false,
  lighting: false
};

const LOCKED_VALUE = {
  style: '',
  character: '',
  outfit: '',
  camera: '',
  environment: '',
  lighting: ''
};

// ===== Init =====
async function init() {
  const res = await fetch('data.json');
  DICTIONARY = await res.json();

  for (const key in DICTIONARY) {
    const dl = document.getElementById(`list-${key}`);
    if (!dl) continue;
    dl.innerHTML = DICTIONARY[key]
      .map(i => `<option value="${i.zh}"></option>`)
      .join('');
  }
}

// ===== Lock Toggle =====
function toggleLock(block) {
  BLOCK_LOCK[block] = !BLOCK_LOCK[block];
  const el = document.querySelector(`[data-lock="${block}"]`);
  if (el) el.classList.toggle('locked', BLOCK_LOCK[block]);
}

// ===== Helpers =====
function getValue(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : '';
}

function collect(ids) {
  return ids.map(getValue).filter(Boolean).join(', ');
}

function resolveBlock(name, ids) {
  if (BLOCK_LOCK[name] && LOCKED_VALUE[name]) {
    return LOCKED_VALUE[name];
  }
  const value = collect(ids);
  if (value) LOCKED_VALUE[name] = value;
  return value;
}

// ===== Generate =====
function generatePrompt() {
  const blocks = [];

  const style = resolveBlock('style', ['genre']);
  if (style) blocks.push(style);

  const character = resolveBlock(
    'character',
    ['ethnicity','gender','age','body','hair']
  );
  if (character) blocks.push(character);

  const outfit = resolveBlock('outfit', ['outfit']);
  if (outfit) blocks.push(outfit);

  const pose = collect(['pose','expression']);
  if (pose) blocks.push(pose);

  const camera = resolveBlock(
    'camera',
    ['angle','shot','lens']
  );
  if (camera) blocks.push(camera);

  const environment = resolveBlock(
    'environment',
    ['location']
  );
  if (environment) blocks.push(environment);

  const lighting = resolveBlock('lighting', ['lighting']);
  if (lighting) blocks.push(lighting);

  const free = getValue('freeText');
  if (free) blocks.push(free);

  blocks.push('--negative low quality, cropped, extra limbs');

  document.getElementById('output').textContent =
    blocks.join(', ');
}

window.onload = init;
