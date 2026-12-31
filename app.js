'use strict';

const el = id => document.getElementById(id);
const STORAGE_LANG = 'recipe-scaler.language';
const STORAGE_STATE = 'recipe-scaler.state';
const STORAGE_SAVED = 'recipe-scaler.saved';
const SCHEMA_VERSION = 1;

const languageSelect = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const toastUndo = el('toastUndo');

let toastTimer = 0;
let undoCallback = null;
let currentLang = 'en';
let langChoice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { langChoice ||= matchLanguage(localStorage.getItem(STORAGE_LANG)); } catch {}

// App state with schemaVersion & safe corruption recovery
function defaultState(lang) {
  const preset = RecipeEngine.PRESETS[0];
  const presetText = preset.text[lang] || preset.text.en;
  return {
    schemaVersion: SCHEMA_VERSION,
    text: presetText,
    scale: 1,
    servingsFrom: preset.servings,
    servingsTo: preset.servings,
    mode: 'original',
    cupStd: 'us',
    useFractions: true,
    presetId: preset.id,
    isCustomText: false,
    checked: []
  };
}

function loadState(lang) {
  const fallback = defaultState(lang);
  try {
    const raw = localStorage.getItem(STORAGE_STATE);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== SCHEMA_VERSION) return fallback;
    return {
      schemaVersion: SCHEMA_VERSION,
      text: typeof parsed.text === 'string' ? parsed.text : fallback.text,
      scale: Number.isFinite(parsed.scale) && parsed.scale > 0 && parsed.scale <= 100 ? parsed.scale : 1,
      servingsFrom: Number.isFinite(parsed.servingsFrom) && parsed.servingsFrom > 0 ? parsed.servingsFrom : 4,
      servingsTo: Number.isFinite(parsed.servingsTo) && parsed.servingsTo > 0 ? parsed.servingsTo : 4,
      mode: ['original', 'metric', 'us'].includes(parsed.mode) ? parsed.mode : 'original',
      cupStd: Object.hasOwn(RecipeEngine.CUP_STANDARDS, parsed.cupStd) ? parsed.cupStd : 'us',
      useFractions: parsed.useFractions !== false,
      presetId: typeof parsed.presetId === 'string' ? parsed.presetId : '',
      isCustomText: Boolean(parsed.isCustomText),
      checked: Array.isArray(parsed.checked) ? parsed.checked.filter(x => Number.isInteger(x)) : []
    };
  } catch {
    return fallback;
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_STATE, JSON.stringify(state));
  } catch {}
}

function loadSavedRecipes() {
  try {
    const raw = localStorage.getItem(STORAGE_SAVED);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(item =>
      item && typeof item === 'object' &&
      typeof item.id === 'string' &&
      typeof item.title === 'string' &&
      typeof item.text === 'string'
    ).slice(0, 30);
  } catch {
    return [];
  }
}

function saveSavedRecipes() {
  try {
    localStorage.setItem(STORAGE_SAVED, JSON.stringify(savedRecipes));
  } catch {}
}

// Used by site.js update guard
function hasCustomRecipe() {
  return Boolean(state && state.isCustomText && state.text.trim());
}

// Top-layer Toast with optional Undo (R098 + R099)
function hideToast() {
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'with-action');
  toastUndo.hidden = true;
  undoCallback = null;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

function showToast(msg, opts = {}) {
  if (!toast) return;
  clearTimeout(toastTimer);
  const t = messages[currentLang] || messages.en;
  toastText.textContent = String(msg ?? '');
  if (typeof opts.onUndo === 'function') {
    undoCallback = opts.onUndo;
    toastUndo.textContent = t.undo;
    toastUndo.hidden = false;
    toast.classList.add('with-action');
  } else {
    undoCallback = null;
    toastUndo.hidden = true;
    toast.classList.remove('with-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, opts.durationMs || (opts.onUndo ? 4000 : 1800));
}

toastUndo.onclick = () => {
  const fn = undoCallback;
  hideToast();
  if (fn) fn();
};

// Safe rich inline text renderer: only supports **bold** without innerHTML.
function setBoldText(node, text) {
  node.replaceChildren();
  const parts = String(text || '').split(/(\*\*[^*]+\*\*)/g);
  for (const part of parts) {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const strong = document.createElement('strong');
      strong.textContent = part.slice(2, -2);
      node.append(strong);
    } else if (part) {
      node.append(document.createTextNode(part));
    }
  }
}

function renderVersionHeader() {
  const node = el('version');
  if (!node) return;
  node.replaceChildren();
  const verSpan = document.createElement('span');
  verSpan.textContent = RELEASE + ' · Beta';
  const authorSpan = document.createElement('span');
  authorSpan.className = 'author-tag';
  authorSpan.textContent = 'by TaiOne';
  node.append(verSpan, document.createTextNode(' '), authorSpan);
}

// Language selector setup
languageSelect.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) {
  languageSelect.add(new Option(text.name, code));
}

// Cup standard selector
const cupSelect = el('cupStandard');
function populateCupOptions(lang) {
  const isZh = lang === 'zh-TW' || lang === 'zh-CN';
  const prev = cupSelect.value;
  cupSelect.replaceChildren();
  for (const std of Object.values(RecipeEngine.CUP_STANDARDS)) {
    cupSelect.add(new Option(isZh ? std.labelZh : std.labelEn, std.id));
  }
  cupSelect.value = state.cupStd || prev || 'us';
}

// Preset recipe selector
const presetSelect = el('presetSelect');
function populatePresetOptions(lang) {
  presetSelect.replaceChildren();
  const customOpt = new Option(lang === 'zh-TW' || lang === 'zh-CN' ? '範例食譜…' : 'Sample…', '');
  presetSelect.add(customOpt);
  for (const p of RecipeEngine.PRESETS) {
    const label = p.title[lang] || p.title.en;
    presetSelect.add(new Option(label, p.id));
  }
  presetSelect.value = state.isCustomText ? '' : (state.presetId || '');
}

// Quick converter selects
const QUICK_UNITS = ['cup', 'tbsp', 'tsp', 'floz', 'ml', 'l', 'g', 'kg', 'oz', 'lb'];
function populateQuickSelects(lang) {
  const qFrom = el('quickFrom');
  const qTo = el('quickTo');
  const qDen = el('quickDensity');
  const prevFrom = qFrom.value || 'cup';
  const prevTo = qTo.value || 'g';
  const prevDen = qDen.value || 'all-purpose-flour';
  const t = messages[lang] || messages.en;
  const isZh = lang === 'zh-TW' || lang === 'zh-CN';

  qFrom.replaceChildren();
  qTo.replaceChildren();
  for (const uid of QUICK_UNITS) {
    const label = RecipeEngine.formatUnitLabel(uid, 2, lang);
    qFrom.add(new Option(label, uid));
    qTo.add(new Option(label, uid));
  }
  qFrom.value = QUICK_UNITS.includes(prevFrom) ? prevFrom : 'cup';
  qTo.value = QUICK_UNITS.includes(prevTo) ? prevTo : 'g';

  qDen.replaceChildren();
  qDen.add(new Option(t.quickNone, ''));
  for (const d of RecipeEngine.DENSITIES) {
    qDen.add(new Option(isZh ? d.zh : d.en, d.id));
  }
  qDen.value = prevDen;
}

const initialCode = langChoice || detectLanguage(navigator.languages, navigator.language);
currentLang = initialCode;
let state = loadState(initialCode);
let savedRecipes = loadSavedRecipes();

function formatScaleLabel(n) {
  if (!Number.isFinite(n)) return '1×';
  return (Math.round(n * 100) / 100).toString().replace(/\.0+$/, '') + '×';
}

function getScaledResult() {
  const cupMl = (RecipeEngine.CUP_STANDARDS[state.cupStd] || RecipeEngine.CUP_STANDARDS.us).ml;
  return RecipeEngine.scaleRecipe(state.text, {
    scale: state.scale,
    mode: state.mode,
    cupMl,
    useFractions: state.useFractions,
    lang: currentLang
  });
}

function buildPlainScaledText() {
  const rows = getScaledResult();
  const lines = [];
  for (const row of rows) {
    if (row.type === 'blank') lines.push('');
    else if (row.type === 'heading') lines.push(row.text);
    else if (row.type === 'note') lines.push(row.displayText);
    else lines.push(row.displayLine);
  }
  return lines.join('\n').trim();
}

function renderOutput() {
  const list = el('outputList');
  const t = messages[currentLang] || messages.en;
  const rows = getScaledResult();
  list.replaceChildren();

  let hasAny = false;
  let hasApprox = false;
  let ingredientCount = 0;

  rows.forEach((row, idx) => {
    if (row.type === 'blank') return;
    hasAny = true;
    if (row.type === 'heading') {
      const li = document.createElement('li');
      li.className = 'out-heading';
      li.textContent = row.text;
      list.append(li);
      return;
    }
    if (row.type === 'note') {
      const li = document.createElement('li');
      li.className = 'out-note';
      li.textContent = row.displayText;
      list.append(li);
      return;
    }
    ingredientCount++;
    if (row.approx) hasApprox = true;

    const li = document.createElement('li');
    const isChecked = state.checked.includes(idx);
    li.className = 'out-item' + (isChecked ? ' checked' : '');

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = isChecked;
    cb.setAttribute('aria-label', row.displayLine);
    cb.onchange = () => {
      if (cb.checked) {
        if (!state.checked.includes(idx)) state.checked.push(idx);
      } else {
        state.checked = state.checked.filter(i => i !== idx);
      }
      li.classList.toggle('checked', cb.checked);
      el('uncheckAll').hidden = state.checked.length === 0;
      saveState();
    };

    const body = document.createElement('span');
    body.className = 'out-body';
    const qty = document.createElement('span');
    qty.className = 'out-qty' + (row.approx ? ' approx' : '');
    qty.dir = 'ltr';
    qty.textContent = (row.approx ? '≈ ' : '') + row.qtyText + (row.unitText ? ' ' + row.unitText : '');
    const name = document.createElement('span');
    name.className = 'out-name';
    name.textContent = row.name;

    if (row.nameFirst) body.append(name, qty);
    else body.append(qty, name);

    li.append(cb, body);
    // Allow tapping row text safely (ignore text selection drag!)
    li.onclick = e => {
      if (e.target === cb) return;
      const sel = window.getSelection ? String(window.getSelection()) : '';
      if (sel.length > 0) return;
      cb.checked = !cb.checked;
      cb.onchange();
    };
    list.append(li);
  });

  if (!hasAny) {
    const empty = document.createElement('li');
    empty.className = 'out-empty';
    empty.textContent = t.noLines;
    list.append(empty);
  }

  el('scaleSummary').textContent = formatScaleLabel(state.scale);
  el('densityLegend').hidden = !hasApprox;
  el('uncheckAll').hidden = state.checked.length === 0;
  el('tabScaled').textContent = `${t.tabScaled} (${ingredientCount})`;
}

function syncControlsFromState() {
  el('recipeInput').value = state.text;
  el('scaleInput').value = String(Math.round(state.scale * 100) / 100);
  el('servingsFrom').value = String(state.servingsFrom);
  el('servingsTo').value = String(state.servingsTo);
  el('fractionToggle').checked = state.useFractions;
  cupSelect.value = state.cupStd;
  presetSelect.value = state.isCustomText ? '' : (state.presetId || '');

  for (const btn of document.querySelectorAll('.chip[data-scale]')) {
    const val = Number(btn.dataset.scale);
    btn.classList.toggle('active', Math.abs(val - state.scale) < 0.005);
  }
  for (const btn of document.querySelectorAll('.seg-btn[data-mode]')) {
    btn.classList.toggle('active', btn.dataset.mode === state.mode);
  }
}

function updateQuickConverter() {
  const t = messages[currentLang] || messages.en;
  const rawAmt = el('quickAmount').value.trim();
  const amt = RecipeEngine.parseNumberExpr(rawAmt);
  const fromU = el('quickFrom').value;
  const toU = el('quickTo').value;
  const denId = el('quickDensity').value;
  const cupMl = (RecipeEngine.CUP_STANDARDS[state.cupStd] || RecipeEngine.CUP_STANDARDS.us).ml;
  const out = el('quickResult');
  if (!Number.isFinite(amt) || amt < 0) {
    out.textContent = '—';
    return;
  }
  const res = RecipeEngine.quickConvert(amt, fromU, toU, denId, cupMl);
  if (!res.ok) {
    out.textContent = res.reason === 'density' ? t.quickNeedDensity : '—';
    return;
  }
  const isMetric = toU === 'g' || toU === 'kg' || toU === 'ml' || toU === 'l';
  const numStr = isMetric ? RecipeEngine.formatDecimal(res.value) : RecipeEngine.formatNumber(res.value, state.useFractions, toU === 'tsp');
  const unitLabel = RecipeEngine.formatUnitLabel(toU, res.value, currentLang);
  out.textContent = `${res.approx ? '≈ ' : ''}${numStr} ${unitLabel}`;
}

function renderSavedRecipes() {
  const t = messages[currentLang] || messages.en;
  const list = el('savedList');
  const empty = el('savedEmpty');
  list.replaceChildren();
  empty.hidden = savedRecipes.length > 0;

  for (const item of savedRecipes) {
    const li = document.createElement('li');
    const title = document.createElement('span');
    title.className = 'saved-title';
    title.textContent = item.title;

    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.className = 'btn-subtle';
    loadBtn.textContent = t.loadLabel;
    loadBtn.onclick = () => {
      state.text = item.text;
      state.scale = Number.isFinite(item.scale) && item.scale > 0 ? item.scale : 1;
      state.servingsFrom = Number.isFinite(item.servingsFrom) ? item.servingsFrom : 4;
      state.servingsTo = Number.isFinite(item.servingsTo) ? item.servingsTo : 4;
      state.isCustomText = true;
      state.presetId = '';
      state.checked = [];
      saveState();
      syncControlsFromState();
      renderOutput();
      setMobileView('scaled');
      showToast(item.title);
    };

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-subtle';
    delBtn.textContent = t.deleteLabel;
    delBtn.onclick = () => {
      const backup = savedRecipes.slice();
      savedRecipes = savedRecipes.filter(r => r.id !== item.id);
      saveSavedRecipes();
      renderSavedRecipes();
      showToast(t.deletedItem, {
        onUndo: () => {
          savedRecipes = backup;
          saveSavedRecipes();
          renderSavedRecipes();
        }
      });
    };

    li.append(title, loadBtn, delBtn);
    list.append(li);
  }
}

function setMobileView(view) {
  const ws = document.querySelector('.workspace');
  if (!ws) return;
  ws.dataset.mobileView = view;
  el('tabScaled').classList.toggle('active', view === 'scaled');
  el('tabEdit').classList.toggle('active', view === 'edit');
}

function translate() {
  const code = langChoice || detectLanguage(navigator.languages, navigator.language);
  currentLang = code;
  const t = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = t.appTitle;

  languageSelect.options[0].textContent = t.auto;
  languageSelect.value = langChoice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (key === 'helpHow' || key === 'helpDensity' || key === 'helpPrivacy') {
      setBoldText(node, t[key]);
    } else if (Object.hasOwn(t, key)) {
      node.textContent = t[key];
    }
  }
  el('recipeInput').placeholder = t.inputPlaceholder;
  el('saveName').placeholder = t.saveNamePlaceholder;

  // Keep feedback link updated with slug + version + language
  const fb = el('feedback');
  if (fb) {
    const params = new URLSearchParams({ app: 'recipe-scaler', v: RELEASE, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }

  renderVersionHeader();
  populateCupOptions(code);
  populatePresetOptions(code);
  populateQuickSelects(code);
  syncControlsFromState();
  renderOutput();
  updateQuickConverter();
  renderSavedRecipes();
}

// Clipboard helper with fallback
async function copyText(str) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(str);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = str;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

function setScale(nextScale, updateServings = true) {
  if (!Number.isFinite(nextScale) || nextScale <= 0) return;
  const clamped = Math.min(100, Math.max(0.05, Math.round(nextScale * 1000) / 1000));
  state.scale = clamped;
  if (updateServings) {
    const nextTo = Math.round(state.servingsFrom * clamped * 100) / 100;
    state.servingsTo = nextTo;
  }
  saveState();
  syncControlsFromState();
  renderOutput();
}

// Wire controls
languageSelect.onchange = () => {
  langChoice = matchLanguage(languageSelect.value);
  try {
    if (langChoice) localStorage.setItem(STORAGE_LANG, langChoice);
    else localStorage.removeItem(STORAGE_LANG);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  // If user is still on an untouched preset, swap sample language gracefully!
  if (!state.isCustomText && state.presetId) {
    const p = RecipeEngine.PRESETS.find(x => x.id === state.presetId);
    const nextLang = langChoice || detectLanguage(navigator.languages, navigator.language);
    if (p) state.text = p.text[nextLang] || p.text.en;
  }
  translate();
};
window.addEventListener('languagechange', () => {
  if (!langChoice) translate();
});

el('help').onclick = () => dialog.showModal();
dialog.addEventListener('click', e => {
  if (e.target === dialog) dialog.close();
});

for (const btn of document.querySelectorAll('.chip[data-scale]')) {
  btn.onclick = () => setScale(Number(btn.dataset.scale), true);
}
el('scaleDown').onclick = () => setScale(Math.max(0.25, Math.round((state.scale - 0.5) * 4) / 4), true);
el('scaleUp').onclick = () => setScale(Math.round((state.scale + 0.5) * 4) / 4, true);

el('scaleInput').addEventListener('input', () => {
  const val = RecipeEngine.parseNumberExpr(el('scaleInput').value.trim());
  if (Number.isFinite(val) && val > 0 && val <= 100) {
    state.scale = val;
    state.servingsTo = Math.round(state.servingsFrom * val * 100) / 100;
    el('servingsTo').value = String(state.servingsTo);
    for (const btn of document.querySelectorAll('.chip[data-scale]')) {
      btn.classList.toggle('active', Math.abs(Number(btn.dataset.scale) - state.scale) < 0.005);
    }
    saveState();
    renderOutput();
  }
});

el('servingsFrom').addEventListener('input', () => {
  const from = Number(el('servingsFrom').value);
  const to = Number(el('servingsTo').value);
  if (Number.isFinite(from) && from > 0) {
    state.servingsFrom = from;
    if (Number.isFinite(to) && to > 0) {
      state.scale = Math.min(100, Math.max(0.05, to / from));
      el('scaleInput').value = String(Math.round(state.scale * 100) / 100);
      for (const btn of document.querySelectorAll('.chip[data-scale]')) {
        btn.classList.toggle('active', Math.abs(Number(btn.dataset.scale) - state.scale) < 0.005);
      }
    }
    saveState();
    renderOutput();
  }
});

el('servingsTo').addEventListener('input', () => {
  const from = Number(el('servingsFrom').value);
  const to = Number(el('servingsTo').value);
  if (Number.isFinite(to) && to > 0 && Number.isFinite(from) && from > 0) {
    state.servingsTo = to;
    state.scale = Math.min(100, Math.max(0.05, to / from));
    el('scaleInput').value = String(Math.round(state.scale * 100) / 100);
    for (const btn of document.querySelectorAll('.chip[data-scale]')) {
      btn.classList.toggle('active', Math.abs(Number(btn.dataset.scale) - state.scale) < 0.005);
    }
    saveState();
    renderOutput();
  }
});

for (const btn of document.querySelectorAll('.seg-btn[data-mode]')) {
  btn.onclick = () => {
    state.mode = btn.dataset.mode;
    saveState();
    syncControlsFromState();
    renderOutput();
  };
}

el('tabScaled').onclick = () => setMobileView('scaled');
el('tabEdit').onclick = () => setMobileView('edit');

presetSelect.onchange = () => {
  const id = presetSelect.value;
  if (!id) return;
  const preset = RecipeEngine.PRESETS.find(p => p.id === id);
  if (!preset) return;
  state.text = preset.text[currentLang] || preset.text.en;
  state.presetId = preset.id;
  state.isCustomText = false;
  state.servingsFrom = preset.servings;
  state.servingsTo = Math.round(preset.servings * state.scale * 100) / 100;
  state.checked = [];
  saveState();
  syncControlsFromState();
  renderOutput();
  setMobileView('scaled');
};

el('recipeInput').addEventListener('input', () => {
  state.text = el('recipeInput').value;
  state.isCustomText = true;
  state.presetId = '';
  state.checked = [];
  presetSelect.value = '';
  saveState();
  renderOutput();
});

// Destructive clear with 4-second Undo toast (R099)
el('clearInput').onclick = () => {
  if (!state.text.trim()) return;
  const prevText = state.text;
  const prevCustom = state.isCustomText;
  const prevPreset = state.presetId;
  const prevChecked = state.checked.slice();
  state.text = '';
  state.isCustomText = true;
  state.presetId = '';
  state.checked = [];
  saveState();
  syncControlsFromState();
  renderOutput();
  const t = messages[currentLang] || messages.en;
  showToast(t.cleared, {
    durationMs: 4200,
    onUndo: () => {
      state.text = prevText;
      state.isCustomText = prevCustom;
      state.presetId = prevPreset;
      state.checked = prevChecked;
      saveState();
      syncControlsFromState();
      renderOutput();
    }
  });
};

el('uncheckAll').onclick = () => {
  state.checked = [];
  saveState();
  renderOutput();
};

el('copyScaled').onclick = async () => {
  const t = messages[currentLang] || messages.en;
  const content = buildPlainScaledText();
  if (!content) return;
  const ok = await copyText(content);
  showToast(ok ? t.copied : t.noLines);
};

// R053 + R102 Share with readable scaled summary (never bare URL)
el('shareScaled').onclick = async () => {
  const t = messages[currentLang] || messages.en;
  const body = buildPlainScaledText();
  if (!body) return;
  const modeLabel = state.mode === 'metric' ? t.modeMetric : state.mode === 'us' ? t.modeUs : t.modeOriginal;
  const header = `${t.appTitle} (${formatScaleLabel(state.scale)} · ${modeLabel})`;
  const summary = `${header}\n\n${body}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: header, text: summary });
      showToast(t.shared);
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  await copyText(summary);
  showToast(t.shareFailed);
};

// Quick Converter
el('quickAmount').addEventListener('input', updateQuickConverter);
el('quickFrom').onchange = updateQuickConverter;
el('quickTo').onchange = updateQuickConverter;
el('quickDensity').onchange = updateQuickConverter;
el('quickSwap').onclick = () => {
  const f = el('quickFrom').value;
  el('quickFrom').value = el('quickTo').value;
  el('quickTo').value = f;
  updateQuickConverter();
};

// Preferences in Help
cupSelect.onchange = () => {
  state.cupStd = cupSelect.value;
  saveState();
  renderOutput();
  updateQuickConverter();
};
el('fractionToggle').onchange = () => {
  state.useFractions = el('fractionToggle').checked;
  saveState();
  renderOutput();
  updateQuickConverter();
};

// Saved recipes & JSON backup
el('saveRecipeBtn').onclick = () => {
  const t = messages[currentLang] || messages.en;
  if (!state.text.trim()) return;
  const inputName = el('saveName').value.trim();
  const fallbackName = state.text.split('\n').map(s => s.replace(/^#+\s*/, '').trim()).find(Boolean)?.slice(0, 28) || t.appTitle;
  const title = inputName || fallbackName;
  savedRecipes.unshift({
    id: 'r_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
    title,
    text: state.text,
    scale: state.scale,
    servingsFrom: state.servingsFrom,
    servingsTo: state.servingsTo,
    savedAt: new Date().toISOString()
  });
  savedRecipes = savedRecipes.slice(0, 30);
  el('saveName').value = '';
  saveSavedRecipes();
  renderSavedRecipes();
  showToast(t.recipeSaved);
};

el('exportJson').onclick = () => {
  const t = messages[currentLang] || messages.en;
  const payload = {
    app: 'recipe-scaler',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    current: state,
    saved: savedRecipes
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.setAttribute('download', `recipe-scaler-backup-${new Date().toISOString().slice(0, 10)}.json`);
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(t.backupDone);
};

el('importJsonBtn').onclick = () => el('importJsonFile').click();
el('importJsonFile').onchange = async () => {
  const t = messages[currentLang] || messages.en;
  const file = el('importJsonFile').files?.[0];
  el('importJsonFile').value = '';
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (!parsed || typeof parsed !== 'object' || parsed.app !== 'recipe-scaler') throw Error('bad');
    if (Array.isArray(parsed.saved)) {
      savedRecipes = parsed.saved.filter(item =>
        item && typeof item === 'object' && typeof item.title === 'string' && typeof item.text === 'string'
      ).map((item, i) => ({
        id: typeof item.id === 'string' ? item.id : 'imp_' + Date.now() + '_' + i,
        title: item.title.slice(0, 60),
        text: item.text,
        scale: Number.isFinite(item.scale) && item.scale > 0 ? item.scale : 1,
        servingsFrom: Number.isFinite(item.servingsFrom) ? item.servingsFrom : 4,
        servingsTo: Number.isFinite(item.servingsTo) ? item.servingsTo : 4
      })).slice(0, 30);
      saveSavedRecipes();
      renderSavedRecipes();
    }
    if (parsed.current && typeof parsed.current.text === 'string') {
      state = {
        ...defaultState(currentLang),
        ...parsed.current,
        schemaVersion: SCHEMA_VERSION,
        checked: Array.isArray(parsed.current.checked) ? parsed.current.checked.filter(Number.isInteger) : []
      };
      saveState();
      syncControlsFromState();
      renderOutput();
    }
    showToast(t.backupLoaded);
  } catch {
    showToast(t.backupError);
  }
};

// Keyboard shortcut: '?' opens help when not typing in inputs
document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (e.key === '?' && !dialog.open) {
    e.preventDefault();
    dialog.showModal();
  }
});

// Defensive global error escape hatch
window.addEventListener('error', () => {
  const t = messages[currentLang] || messages.en;
  if (toast) showToast(t.errorFallback, { durationMs: 3500 });
});
window.addEventListener('unhandledrejection', () => {
  const t = messages[currentLang] || messages.en;
  if (toast) showToast(t.errorFallback, { durationMs: 3500 });
});

translate();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
