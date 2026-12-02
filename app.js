/* Main application: state, rendering, and wiring for all UI actions. */

const state = {
  items: [],           // ordered list of image items
  itemsById: new Map(),
  settings: {
    apiKey: '',
    model: 'claude-sonnet-5',
    artist: '',
    // Prompt customization. promptRules === '' means "use the built-in default".
    promptRules: '',
    keywordCount: DEFAULT_KEYWORD_COUNT,
    titleMax: DEFAULT_TITLE_MAX,
    useBlocklist: true,
  },
};

function promptConfig() {
  const s = state.settings;
  return { rules: s.promptRules, keywordCount: s.keywordCount, titleMax: s.titleMax, useBlocklist: s.useBlocklist };
}

const els = {};

function $(id) { return document.getElementById(id); }

function init() {
  [
    'dropzone', 'fileInput', 'cardsContainer', 'emptyState', 'setThemeInput',
    'selectAllCheckbox', 'selectionCount', 'targetHint',
    'btnGenerate', 'btnSaveData', 'btnCsv', 'btnZip', 'btnDeleteSelected',
    'bulkTitleInput', 'bulkTitleAdd', 'bulkTitleClear',
    'bulkKeywordsInput', 'bulkKeywordsAdd', 'bulkKeywordsClear',
    'btnSettings', 'settingsModal', 'settingsClose', 'settingsSave',
    'apiKeyInput', 'toggleApiKey', 'modelSelect', 'artistInput',
    'promptDetails', 'promptRulesInput', 'keywordCountInput', 'titleMaxInput',
    'useBlocklistInput', 'promptReset',
    'btnHelp', 'helpModal', 'helpClose',
    'langSwitch', 'langUa', 'langEn',
    'toast', 'progressBar', 'progressFill', 'progressLabel',
  ].forEach((id) => { els[id] = $(id); });

  loadSettings();
  bindEvents();
  loadLang();
  applyTranslations();
  renderEmptyState();
}

/* ---------------------------------------------------------------- settings */

function loadSettings() {
  try {
    state.settings.apiKey = localStorage.getItem('cat_apiKey') || '';
    state.settings.model = localStorage.getItem('cat_model') || 'claude-sonnet-5';
    state.settings.artist = localStorage.getItem('cat_artist') || '';
    state.settings.promptRules = localStorage.getItem('cat_promptRules') || '';
    state.settings.keywordCount = clampInt(localStorage.getItem('cat_keywordCount'), 1, 50, DEFAULT_KEYWORD_COUNT);
    state.settings.titleMax = clampInt(localStorage.getItem('cat_titleMax'), 1, 15, DEFAULT_TITLE_MAX);
    state.settings.useBlocklist = localStorage.getItem('cat_useBlocklist') !== '0';
  } catch (e) { /* localStorage unavailable */ }
  fillSettingsForm();
}

function fillSettingsForm() {
  const s = state.settings;
  els.apiKeyInput.value = s.apiKey;
  els.modelSelect.value = s.model;
  els.artistInput.value = s.artist;
  els.promptRulesInput.value = s.promptRules || DEFAULT_PROMPT_RULES;
  els.keywordCountInput.value = s.keywordCount;
  els.titleMaxInput.value = s.titleMax;
  els.useBlocklistInput.checked = s.useBlocklist;
}

function saveSettings() {
  const s = state.settings;
  s.apiKey = els.apiKeyInput.value.trim();
  s.model = els.modelSelect.value;
  s.artist = els.artistInput.value.trim();
  const rules = els.promptRulesInput.value.trim();
  // Same as the default (or empty) -> store nothing, so future default
  // improvements still apply for people who never customized it.
  s.promptRules = (!rules || rules === DEFAULT_PROMPT_RULES.trim()) ? '' : els.promptRulesInput.value;
  s.keywordCount = clampInt(els.keywordCountInput.value, 1, 50, DEFAULT_KEYWORD_COUNT);
  s.titleMax = clampInt(els.titleMaxInput.value, 1, 15, DEFAULT_TITLE_MAX);
  s.useBlocklist = els.useBlocklistInput.checked;
  try {
    localStorage.setItem('cat_apiKey', s.apiKey);
    localStorage.setItem('cat_model', s.model);
    localStorage.setItem('cat_artist', s.artist);
    localStorage.setItem('cat_promptRules', s.promptRules);
    localStorage.setItem('cat_keywordCount', String(s.keywordCount));
    localStorage.setItem('cat_titleMax', String(s.titleMax));
    localStorage.setItem('cat_useBlocklist', s.useBlocklist ? '1' : '0');
  } catch (e) { /* ignore */ }
  fillSettingsForm();
  state.items.forEach((item) => {
    applyCardTranslations(item);
    updateTitleCount(item);
    updateKeywordCount(item);
  });
  closeSettings();
  showToast(t('toast.settingsSaved'));
}

/** Puts the built-in prompt back into the form (applied when the user saves). */
function resetPromptToDefault() {
  els.promptRulesInput.value = DEFAULT_PROMPT_RULES;
  els.keywordCountInput.value = DEFAULT_KEYWORD_COUNT;
  els.titleMaxInput.value = DEFAULT_TITLE_MAX;
  els.useBlocklistInput.checked = true;
  showToast(t('toast.promptReset'));
}

function openSettings() { fillSettingsForm(); els.settingsModal.classList.add('open'); }
function closeSettings() { els.settingsModal.classList.remove('open'); }

/* -------------------------------------------------------------------- toast */

let toastTimer = null;
function showToast(message, isError) {
  els.toast.textContent = message;
  els.toast.classList.toggle('error', !!isError);
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 4000);
}

/* --------------------------------------------------------------- file input */

function bindEvents() {
  els.btnSettings.addEventListener('click', openSettings);
  els.settingsClose.addEventListener('click', closeSettings);
  els.settingsSave.addEventListener('click', saveSettings);
  els.promptReset.addEventListener('click', resetPromptToDefault);
  els.settingsModal.addEventListener('click', (e) => { if (e.target === els.settingsModal) closeSettings(); });
  els.toggleApiKey.addEventListener('click', () => {
    els.apiKeyInput.type = els.apiKeyInput.type === 'password' ? 'text' : 'password';
  });

  els.btnHelp.addEventListener('click', () => els.helpModal.classList.add('open'));
  els.helpClose.addEventListener('click', () => els.helpModal.classList.remove('open'));
  els.helpModal.addEventListener('click', (e) => { if (e.target === els.helpModal) els.helpModal.classList.remove('open'); });

  [els.langUa, els.langEn].forEach((btn) => {
    btn.addEventListener('click', () => {
      setLang(btn.dataset.lang);
      applyTranslations();
    });
  });

  els.dropzone.addEventListener('click', () => els.fileInput.click());
  els.fileInput.addEventListener('change', (e) => { addFiles(e.target.files); e.target.value = ''; });

  // Without this, a drop that lands even a pixel outside the dropzone (easy
  // to do) falls through to the browser's default behavior: it navigates
  // away and opens the raw file, replacing the whole tool. That reads to a
  // user as "dropping files does nothing" (or worse, "it broke"). Blocking
  // the default on the whole window — not just the dropzone — fixes that;
  // files only ever get added when the drop target is the dropzone itself.
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => e.preventDefault());

  ['dragenter', 'dragover'].forEach((ev) => els.dropzone.addEventListener(ev, (e) => {
    e.preventDefault(); els.dropzone.classList.add('dragover');
  }));
  ['dragleave', 'drop'].forEach((ev) => els.dropzone.addEventListener(ev, (e) => {
    e.preventDefault(); els.dropzone.classList.remove('dragover');
  }));
  els.dropzone.addEventListener('drop', (e) => addFiles(e.dataTransfer.files));

  els.selectAllCheckbox.addEventListener('change', () => {
    const checked = els.selectAllCheckbox.checked;
    state.items.forEach((i) => { i.selected = checked; i.els.checkbox.checked = checked; });
    updateSelectionUI();
  });

  els.btnGenerate.addEventListener('click', () => {
    const targets = getSelectedTargets();
    if (!targets.length) return showToast(t('toast.selectAtLeastOne'), true);
    runGeneration(targets);
  });
  els.btnSaveData.addEventListener('click', () => {
    const targets = getSelectedTargets();
    if (!targets.length) return showToast(t('toast.selectAtLeastOne'), true);
    saveDataFor(targets);
    showToast(t('toast.dataSaved', { n: targets.length }));
  });
  els.btnCsv.addEventListener('click', downloadCsv);
  els.btnZip.addEventListener('click', downloadAllZip);

  els.btnDeleteSelected.addEventListener('click', () => {
    const targets = getSelectedTargets();
    if (!targets.length) return showToast(t('toast.selectAtLeastOne'), true);
    const count = targets.length;
    removeItems(targets);
    showToast(t('toast.removed', { n: count }));
  });

  els.bulkTitleAdd.addEventListener('click', () => {
    const targets = getSelectedTargets();
    if (!targets.length) return showToast(t('toast.selectAtLeastOne'), true);
    const phrase = els.bulkTitleInput.value.trim();
    if (!phrase) return showToast(t('toast.bulkNeedInput'), true);
    targets.forEach((item) => addWordsToTitle(item, phrase));
    els.bulkTitleInput.value = '';
    showToast(t('toast.bulkTitleAdded', { n: targets.length }));
  });
  els.bulkTitleClear.addEventListener('click', () => {
    const targets = getSelectedTargets();
    if (!targets.length) return showToast(t('toast.selectAtLeastOne'), true);
    targets.forEach((item) => setItemTitle(item, ''));
    showToast(t('toast.bulkTitleCleared', { n: targets.length }));
  });

  els.bulkKeywordsAdd.addEventListener('click', () => {
    const targets = getSelectedTargets();
    if (!targets.length) return showToast(t('toast.selectAtLeastOne'), true);
    const words = els.bulkKeywordsInput.value.split(',').map((s) => s.trim()).filter(Boolean);
    if (!words.length) return showToast(t('toast.bulkNeedInput'), true);
    targets.forEach((item) => setItemKeywords(item, dedupeKeywordList([...item.keywords, ...words])));
    els.bulkKeywordsInput.value = '';
    showToast(t('toast.bulkKeywordsAdded', { n: targets.length }));
  });
  els.bulkKeywordsClear.addEventListener('click', () => {
    const targets = getSelectedTargets();
    if (!targets.length) return showToast(t('toast.selectAtLeastOne'), true);
    targets.forEach((item) => setItemKeywords(item, []));
    showToast(t('toast.bulkKeywordsCleared', { n: targets.length }));
  });
}

const ACCEPTED_EXT = { jpg: 'jpeg', jpeg: 'jpeg', png: 'png', svg: 'svg' };

function extOf(file) {
  const m = /\.([a-z0-9]+)$/i.exec(file.name || '');
  return m ? m[1].toLowerCase() : '';
}

async function addFiles(fileList) {
  const files = Array.from(fileList || []);
  let rejected = 0;
  for (const file of files) {
    const ext = ACCEPTED_EXT[extOf(file)];
    if (!ext) { rejected++; continue; }
    try {
      await addOneFile(file, ext);
    } catch (e) {
      showToast(t('toast.addFileFailed', { name: file.name, error: e.message }), true);
    }
  }
  if (rejected) showToast(t('toast.skippedFiles', { n: rejected }), true);
  renderEmptyState();
}

async function addOneFile(file, ext) {
  const id = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const item = {
    id, file, name: file.name, ext,
    mediaType: ext === 'png' ? 'image/png' : (ext === 'jpeg' ? 'image/jpeg' : 'image/svg+xml'),
    arrayBuffer: null, svgText: null,
    previewUrl: URL.createObjectURL(file),
    hint: '', title: '', keywords: [],
    status: 'idle', errorMsg: '',
    selected: false,
    processedBlob: null, processedUrl: null, saved: false,
    els: {},
  };

  if (ext === 'svg') {
    item.svgText = await file.text();
    const existing = readSvgMetadata(item.svgText);
    item.title = existing.title || '';
    item.keywords = existing.keywords || [];
  } else {
    item.arrayBuffer = await file.arrayBuffer();
    const existing = ext === 'png' ? readPngMetadata(item.arrayBuffer) : readJpegMetadata(item.arrayBuffer);
    item.title = existing.title || '';
    item.keywords = existing.keywords || [];
  }

  state.items.push(item);
  state.itemsById.set(id, item);
  renderCard(item);
}

function removeItem(item) { removeItems([item]); }

function removeItems(items) {
  if (!items.length) return;
  const idsToRemove = new Set(items.map((i) => i.id));
  state.items = state.items.filter((i) => !idsToRemove.has(i.id));
  for (const item of items) {
    state.itemsById.delete(item.id);
    if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    if (item.processedUrl) URL.revokeObjectURL(item.processedUrl);
    item.els.card.remove();
  }
  updateSelectionUI();
  renderEmptyState();
}

function renderEmptyState() {
  els.emptyState.hidden = state.items.length > 0;
}

/* ------------------------------------------------------------------- cards */

function renderCard(item) {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `
    <div class="card-top">
      <label class="checkbox">
        <input type="checkbox" class="js-select">
        <span></span>
      </label>
      <span class="filename" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</span>
      <span class="status-pill status-idle js-status"></span>
      <button class="icon-btn js-remove">✕</button>
    </div>
    <label class="field-label js-hint-label"></label>
    <textarea class="hint-input js-hint" rows="2"></textarea>
    <div class="thumb-wrap">
      <img class="thumb js-thumb" alt="${escapeHtml(item.name)}">
    </div>
    <div class="card-actions">
      <button class="btn small js-generate"></button>
      <a class="btn small ghost js-download" hidden download></a>
    </div>
    <div class="field-row">
      <label class="field-label js-title-label"></label>
      <span class="counter js-title-count">0 / 5</span>
    </div>
    <input type="text" class="title-input js-title">
    <div class="field-row">
      <label class="field-label js-keywords-label"></label>
      <span class="counter js-keyword-count">0 / 20</span>
    </div>
    <textarea class="keywords-input js-keywords" rows="3"></textarea>
    <div class="card-error js-error" hidden></div>
  `;

  item.els.card = card;
  item.els.checkbox = card.querySelector('.js-select');
  item.els.status = card.querySelector('.js-status');
  item.els.removeBtn = card.querySelector('.js-remove');
  item.els.hintLabel = card.querySelector('.js-hint-label');
  item.els.thumb = card.querySelector('.js-thumb');
  item.els.hint = card.querySelector('.js-hint');
  item.els.titleLabel = card.querySelector('.js-title-label');
  item.els.title = card.querySelector('.js-title');
  item.els.titleCount = card.querySelector('.js-title-count');
  item.els.keywordsLabel = card.querySelector('.js-keywords-label');
  item.els.keywords = card.querySelector('.js-keywords');
  item.els.keywordCount = card.querySelector('.js-keyword-count');
  item.els.error = card.querySelector('.js-error');
  item.els.download = card.querySelector('.js-download');
  item.els.generateBtn = card.querySelector('.js-generate');

  applyCardTranslations(item);

  item.els.thumb.src = item.previewUrl;
  item.els.title.value = item.title;
  item.els.keywords.value = item.keywords.join(', ');
  updateCardStatus(item);
  updateTitleCount(item);
  updateKeywordCount(item);

  item.els.checkbox.addEventListener('change', () => {
    item.selected = item.els.checkbox.checked;
    updateSelectionUI();
  });
  item.els.hint.addEventListener('input', () => { item.hint = item.els.hint.value; });
  item.els.title.addEventListener('input', () => {
    item.title = item.els.title.value;
    updateTitleCount(item);
  });

  item.els.keywords.addEventListener('input', (e) => {
    const raw = item.els.keywords.value;
    item.keywords = dedupeKeywordList(raw.split(','));
    // Rewrite the visible list (dropping a just-repeated word) only in the
    // exact keystroke where the user typed the comma that completed a word —
    // NOT whenever the string merely happens to end in ", " already (true
    // almost always), which would otherwise yank the caret to the end on
    // every keystroke anywhere in the field, including mid-word edits.
    if (e.data === ',' && raw.endsWith(',')) {
      const cleaned = item.keywords.join(', ') + (item.keywords.length ? ', ' : '');
      if (cleaned !== raw) item.els.keywords.value = cleaned;
    }
    updateKeywordCount(item);
  });
  item.els.keywords.addEventListener('blur', () => {
    item.els.keywords.value = item.keywords.join(', ');
  });

  card.querySelector('.js-remove').addEventListener('click', () => removeItem(item));
  item.els.generateBtn.addEventListener('click', () => runGeneration([item]));

  els.cardsContainer.appendChild(card);
  updateSelectionUI();
}

function applyCardTranslations(item) {
  item.els.removeBtn.title = t('card.removeTitle');
  item.els.hintLabel.textContent = t('card.hintLabel');
  item.els.hint.placeholder = t('card.hintPlaceholder');
  item.els.generateBtn.textContent = t('card.generate');
  item.els.download.textContent = t('card.download');
  item.els.titleLabel.textContent = t('card.titleLabel', { n: state.settings.titleMax });
  item.els.title.placeholder = t('card.titlePlaceholder');
  item.els.keywordsLabel.textContent = t('card.keywordsLabel', { n: state.settings.keywordCount });
  item.els.keywords.placeholder = t('card.keywordsPlaceholder');
}

function dedupeKeywordList(list) {
  const seen = new Set();
  const out = [];
  for (const raw of list) {
    const word = String(raw).trim();
    if (!word) continue;
    const key = word.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(word);
  }
  return out;
}

/**
 * Applies a change made by the bulk-edit panel to one item: updates the
 * card's fields/counters and marks the item as no-longer-saved, since its
 * data now differs from whatever "Save Data" last wrote to the file.
 */
function markItemEdited(item) {
  item.els.title.value = item.title;
  item.els.keywords.value = item.keywords.join(', ');
  updateTitleCount(item);
  updateKeywordCount(item);
  item.saved = false;
  updateCardStatus(item);
}

function setItemTitle(item, title) {
  item.title = title;
  markItemEdited(item);
}

function setItemKeywords(item, keywords) {
  item.keywords = keywords;
  markItemEdited(item);
}

/**
 * Combines two word lists Title-Case, keeping `firstWords` first and
 * dropping any later word that repeats one already seen (case-insensitive).
 */
function mergeWordLists(firstWords, secondWords) {
  const seen = new Set();
  const merged = [];
  for (const w of [...firstWords, ...secondWords]) {
    const key = w.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
  }
  return merged;
}

/** Appends a word/phrase to an item's existing Title, Title-Case, no repeats. */
function addWordsToTitle(item, phrase) {
  const existingWords = (item.title || '').trim().split(/\s+/).filter(Boolean);
  const newWords = phrase.trim().split(/\s+/).filter(Boolean);
  setItemTitle(item, mergeWordLists(existingWords, newWords).join(' '));
}

function updateTitleCount(item) {
  const n = item.els.title.value.trim().split(/\s+/).filter(Boolean).length;
  const max = state.settings.titleMax;
  item.els.titleCount.textContent = `${n} / ${max}`;
  item.els.titleCount.classList.toggle('over', n > max);
}

function updateKeywordCount(item) {
  const n = item.keywords.length;
  const max = state.settings.keywordCount;
  item.els.keywordCount.textContent = `${n} / ${max}`;
  item.els.keywordCount.classList.toggle('over', n > max);
}

function updateCardStatus(item) {
  const el = item.els.status;
  el.className = `status-pill js-status status-${item.status}`;
  const labels = { idle: t('status.idle'), generating: t('status.generating'), done: t('status.done'), error: t('status.error') };
  const showSaved = item.saved && item.status !== 'error' && item.status !== 'generating';
  el.textContent = showSaved ? t('status.saved') : labels[item.status];
  item.els.error.hidden = item.status !== 'error';
  if (item.status === 'error') item.els.error.textContent = item.errorMsg;
}

function updateSelectionUI() {
  const total = state.items.length;
  const selected = state.items.filter((i) => i.selected).length;
  els.selectionCount.textContent = t('toolbar.selectionCount', { n: selected, total });
  els.selectAllCheckbox.checked = total > 0 && selected === total;
  els.selectAllCheckbox.indeterminate = selected > 0 && selected < total;
  els.targetHint.textContent = selected > 0
    ? t('toolbar.targetHint.selected', { n: selected })
    : t('toolbar.targetHint.empty');
}

function applyTranslations() {
  document.documentElement.lang = currentLang;
  els.langUa.classList.toggle('active', currentLang === 'uk');
  els.langEn.classList.toggle('active', currentLang === 'en');

  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });

  updateSelectionUI();
  state.items.forEach((item) => {
    applyCardTranslations(item);
    updateCardStatus(item);
  });
}

function getSelectedTargets() {
  return state.items.filter((i) => i.selected);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/* --------------------------------------------------------------- generation */

async function getImageInputFor(item) {
  if (item.ext === 'svg') {
    return prepareImageForAi({ kind: 'svg', svgText: item.svgText });
  }
  return prepareImageForAi({ kind: 'raster', url: item.previewUrl });
}

async function generateForItem(item) {
  item.status = 'generating';
  updateCardStatus(item);
  // Capture whatever the user already typed BEFORE generating — it's never
  // discarded. The AI is told about it (as a hint about the subject, and so
  // it only tops up what's missing) and, no matter what it actually returns,
  // these words are merged back in first below.
  const existingTitle = item.title.trim();
  const existingKeywords = item.keywords.slice();
  try {
    const { base64, mediaType } = await getImageInputFor(item);
    const result = await generateMetadataForImage({
      apiKey: state.settings.apiKey,
      model: state.settings.model,
      base64, mediaType,
      hint: item.hint,
      setTheme: els.setThemeInput.value,
      existingTitle,
      existingKeywords,
      promptConfig: promptConfig(),
    });
    const existingTitleWords = existingTitle.split(/\s+/).filter(Boolean);
    const newTitleWords = (result.title || '').trim().split(/\s+/).filter(Boolean);
    item.title = mergeWordLists(existingTitleWords, newTitleWords).slice(0, state.settings.titleMax).join(' ');
    item.keywords = dedupeKeywordList([...existingKeywords, ...result.keywords]).slice(0, state.settings.keywordCount);
    item.els.title.value = item.title;
    item.els.keywords.value = item.keywords.join(', ');
    updateTitleCount(item);
    updateKeywordCount(item);
    item.status = 'done';
    item.saved = false;
  } catch (e) {
    item.status = 'error';
    item.errorMsg = e.message || String(e);
  }
  updateCardStatus(item);
}

async function runPool(items, worker, concurrency, onProgress) {
  let idx = 0;
  let done = 0;
  async function next() {
    while (idx < items.length) {
      const i = idx++;
      await worker(items[i]);
      done++;
      if (onProgress) onProgress(done, items.length);
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, next);
  await Promise.all(workers);
}

async function runGeneration(targets) {
  if (!state.settings.apiKey) {
    openSettings();
    return showToast(t('toast.needApiKey'), true);
  }
  setBusy(true);
  showProgress(0, targets.length);
  await runPool(targets, generateForItem, 3, (done, total) => showProgress(done, total));
  hideProgress();
  setBusy(false);
  const failed = targets.filter((i) => i.status === 'error').length;
  showToast(failed ? t('toast.generatedFailed', { failed, total: targets.length }) : t('toast.generatedOk', { n: targets.length }), !!failed);
}

function setBusy(isBusy) {
  els.btnGenerate.disabled = isBusy;
}

function showProgress(done, total) {
  els.progressBar.hidden = false;
  els.progressFill.style.width = `${total ? Math.round((done / total) * 100) : 0}%`;
  els.progressLabel.textContent = `${done} / ${total}`;
}
function hideProgress() { els.progressBar.hidden = true; }

/* -------------------------------------------------------------------- save */

function metaFor(item) {
  return {
    title: item.title || '',
    description: item.title || '',
    keywords: item.keywords || [],
    creator: state.settings.artist || undefined,
  };
}

function saveDataFor(items) {
  for (const item of items) {
    try {
      const meta = metaFor(item);
      let blob;
      if (item.ext === 'svg') {
        const newSvgText = writeSvgMetadata(item.svgText, meta);
        blob = new Blob([newSvgText], { type: 'image/svg+xml' });
      } else if (item.ext === 'png') {
        blob = writePngMetadata(item.arrayBuffer, meta);
      } else {
        blob = writeJpegMetadata(item.arrayBuffer, meta);
      }
      if (item.processedUrl) URL.revokeObjectURL(item.processedUrl);
      item.processedBlob = blob;
      item.processedUrl = URL.createObjectURL(blob);
      item.saved = true;
      item.els.download.href = item.processedUrl;
      item.els.download.download = item.name;
      item.els.download.hidden = false;
      updateCardStatus(item);
    } catch (e) {
      item.status = 'error';
      item.errorMsg = t('toast.saveMetaFailed', { error: e.message || e });
      updateCardStatus(item);
    }
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* --------------------------------------------------------------------- csv */

function downloadCsv() {
  const selected = getSelectedTargets();
  if (!selected.length) return showToast(t('toast.selectAtLeastOne'), true);
  const targets = selected.filter((i) => i.ext === 'svg');
  if (!targets.length) return showToast(t('toast.noSvgSelected'), true);
  const rows = targets.map((i) => ({ filename: i.name, title: i.title, keywords: i.keywords, description: i.title }));
  const csvText = buildMetadataCsv(rows, state.settings.artist, 'en');
  const blob = new Blob([`﻿${csvText}`], { type: 'text/csv;charset=utf-8' });
  downloadBlob(blob, `canva-${timestampSlug()}.csv`);
  showToast(t('toast.csvGenerated', { n: targets.length }));
}

/* --------------------------------------------------------------------- zip */

async function downloadAllZip() {
  const targets = getSelectedTargets();
  if (!targets.length) return showToast(t('toast.selectAtLeastOne'), true);
  if (typeof JSZip === 'undefined') return showToast(t('toast.jszipMissing'), true);

  saveDataFor(targets);
  const failed = targets.filter((i) => i.status === 'error');
  if (failed.length) showToast(t('toast.zipPartialFail', { n: failed.length }), true);

  const ok = targets.filter((i) => i.processedBlob);
  if (!ok.length) return;

  const zip = new JSZip();
  for (const item of ok) zip.file(item.name, item.processedBlob);

  const svgTargets = ok.filter((i) => i.ext === 'svg');
  if (svgTargets.length) {
    const rows = svgTargets.map((i) => ({ filename: i.name, title: i.title, keywords: i.keywords, description: i.title }));
    const csvText = buildMetadataCsv(rows, state.settings.artist, 'en');
    zip.file(`canva-${timestampSlug()}.csv`, `﻿${csvText}`);
  }

  showToast(t('toast.zipBuilding'));
  const blob = await zip.generateAsync({ type: 'blob' });
  downloadBlob(blob, `canva-attribution-export-${timestampSlug()}.zip`);
  showToast(t('toast.zipReady', { n: ok.length }));
}

document.addEventListener('DOMContentLoaded', init);
