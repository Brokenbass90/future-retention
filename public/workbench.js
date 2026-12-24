/* ═══════════════════════════════════════════════════════════════
   RetKit Workbench v2.1
   ═══════════════════════════════════════════════════════════════ */
'use strict';

// ─── State ──────────────────────────────────────────────────────
const state = {
  theme: 'dark',
  files: [],           // Array<{ id, name, html }>
  activeFileId: null,
  namespaces: [],      // Array<{ id, name, locales: { [code]: string[] } }>
  activeLocale: 'original',
  viewport: 'desktop',
  wrapMode: false,
  aiStreaming: false,
  aiConfigured: false,  // set by refreshAiStatus(): is live OpenAI available
  aiAbortController: null,
  activePanel: null,
  chatHistory: [],
  // brands
  brands: [],          // Array<{ id, name, logoUrl, logoWidth, logoPos, tokens:{} }>
  activeBrandId: null,
  // editor type
  editorType: 'html',  // 'html' | 'pug' | 'stylus'
  // email source context — active when editing email-base source files
  srcCtx: null,        // { brand, mail, files: [], activeFile: null, modified: false }
  // locale edit modal
  _editNsId: null,
  _editLocale: null,
  // brand modal
  _editBrandId: null,
};

// ─── DOM refs ────────────────────────────────────────────────────
const $ = id => document.getElementById(id);
const r = {
  fileTabs:            $('fileTabs'),
  openFileBtn:         $('openFileBtn'),
  openFileBtn2:        $('openFileBtn2'),
  fileInput:           $('fileInput'),
  themeToggleBtn:      $('themeToggleBtn'),
  themeIconDark:       $('themeIconDark'),
  themeIconLight:      $('themeIconLight'),
  aiDot:               $('aiDot'),
  aiSettingsBtn:       $('aiSettingsBtn'),
  localeBar:           $('localeBar'),
  localeTabs:          $('localeTabs'),
  loadLocalesBtn:      $('loadLocalesBtn'),
  loadMenu:            $('loadMenu'),
  loadFolderBtn:       $('loadFolderBtn'),
  loadFilesBtn:        $('loadFilesBtn'),
  folderInput:         $('folderInput'),
  filesInput:          $('filesInput'),
  addLocaleManualBtn:  $('addLocaleManualBtn'),
  namespaceBar:        $('namespaceBar'),
  statLines:           $('statLines'),
  statBlocks:          $('statBlocks'),
  copyHtmlBtn:         $('copyHtmlBtn'),
  downloadHtmlBtn:     $('downloadHtmlBtn'),
  wrapToggleBtn:       $('wrapToggleBtn'),
  fullscreenBtn:       $('fullscreenBtn'),
  cmWrap:              $('cmWrap'),
  validationBar:       $('validationBar'),
  validationInner:     $('validationInner'),
  validationClose:     $('validationClose'),
  aiDrawer:            $('aiDrawer'),
  aiDrawerHandle:      $('aiDrawerHandle'),
  aiHandleLabel:       $('aiHandleLabel'),
  aiTokenCounter:      $('aiTokenCounter'),
  aiDrawerToggle:      $('aiDrawerToggle'),
  aiAgentBtn:          $('aiAgentBtn'),
  aiMessages:          $('aiMessages'),
  aiInput:             $('aiInput'),
  aiSendBtn:           $('aiSendBtn'),
  aiCancelRow:         $('aiCancelRow'),
  aiCancelBtn:         $('aiCancelBtn'),
  previewFrame:        $('previewFrame'),
  previewEmpty:        $('previewEmpty'),
  previewLocaleLabel:  $('previewLocaleLabel'),
  previewRtlBadge:     $('previewRtlBadge'),
  pencilToggle:        $('pencilToggle'),
  previewMaxBtn:       $('previewMaxBtn'),
  previewRtlBtn:       $('previewRtlBtn'),
  blocksPaletteToggle: $('blocksPaletteToggle'),
  previewFrameWrap:    $('previewFrameWrap'),
  previewNsLabel:      $('previewNsLabel'),
  resizeHandle:        $('resizeHandle'),
  editorPane:          $('editorPane'),
  previewPane:         $('previewPane'),
  workspace:           $('workspace'),
  bottomBar:           $('bottomBar'),
  bottomResizeHandle:  $('bottomResizeHandle'),
  validateBadge:       $('validateBadge'),
  validateResults:     $('validateResults'),
  exportLocaleList:    $('exportLocaleList'),
  exportPdfBtn:        $('exportPdfBtn'),
  brandsGrid:          $('brandsGrid'),
  toastContainer:      $('toastContainer'),
  // locale edit modal
  localeEditBackdrop:  $('localeEditBackdrop'),
  localeEditModal:     $('localeEditModal'),
  localeEditTitle:     $('localeEditTitle'),
  localeEditHintBlocks:$('localeEditHintBlocks'),
  nsSwitcher:          $('nsSwitcher'),
  localeBlockBadge:    $('localeBlockBadge'),
  closeLocaleEditBtn:  $('closeLocaleEditBtn'),
  localeCmWrap:        $('localeCmWrap'),
  localeEditTextarea:  $('localeEditTextarea'),
  localeEditValidation:$('localeEditValidation'),
  localeKeyList:       $('localeKeyList'),
  deleteLocaleBtn:     $('deleteLocaleBtn'),
  splitLocaleSelectionBtn: $('splitLocaleSelectionBtn'),
  cancelLocaleEditBtn: $('cancelLocaleEditBtn'),
  saveLocaleEditBtn:   $('saveLocaleEditBtn'),
  // add locale modal
  addLocaleBackdrop:   $('addLocaleBackdrop'),
  addLocaleModal:      $('addLocaleModal'),
  closeAddLocaleBtn:   $('closeAddLocaleBtn'),
  newLocaleCode:       $('newLocaleCode'),
  newLocaleNs:         $('newLocaleNs'),
  newNsRow:            $('newNsRow'),
  newNsName:           $('newNsName'),
  cancelAddLocaleBtn:  $('cancelAddLocaleBtn'),
  confirmAddLocaleBtn: $('confirmAddLocaleBtn'),
  // AI settings modal
  aiSettingsBackdrop:  $('aiSettingsBackdrop'),
  aiSettingsModal:     $('aiSettingsModal'),
  closeAiSettingsBtn:  $('closeAiSettingsBtn'),
  aiKeyStatus:         $('aiKeyStatus'),
  aiModelStatus:       $('aiModelStatus'),
  aiTokenStatus:       $('aiTokenStatus'),
  // ph picker
  phPicker:            $('phPicker'),
  phPickerTitle:       $('phPickerTitle'),
  phPickerClose:       $('phPickerClose'),
  phPickerList:        $('phPickerList'),
  // fullscreen
  fullscreenOverlay:   $('fullscreenOverlay'),
  fullscreenFilename:  $('fullscreenFilename'),
  fullscreenClose:     $('fullscreenClose'),
  fullscreenCmWrap:    $('fullscreenCmWrap'),
  fullscreenCmWrapSplit: $('fullscreenCmWrapSplit'),
  fsSplitDivider:      $('fsSplitDivider'),
  fsEditorBody:        $('fsEditorBody'),
  fsLeftPaneToolbar:   $('fsLeftPaneToolbar'),
  fsRightPaneToolbar:  $('fsRightPaneToolbar'),
  fsLeftFileBtn:       $('fsLeftFileBtn'),
  fsRightFileBtn:      $('fsRightFileBtn'),
  fsLeftFileLabel:     $('fsLeftFileLabel'),
  fsLeftFileMenu:      $('fsLeftFileMenu'),
  fsRightFileMenu:     $('fsRightFileMenu'),
  fsLeftCloseBtn:      $('fsLeftCloseBtn'),
  fsRightCloseBtn:     $('fsRightCloseBtn'),
  // mismatch modal
  mismatchBackdrop:    $('mismatchBackdrop'),
  mismatchModal:       $('mismatchModal'),
  mismatchBody:        $('mismatchBody'),
  closeMismatchBtn:    $('closeMismatchBtn'),
  closeMismatchOkBtn:  $('closeMismatchOkBtn'),
  // brand panel
  brandsGrid:          $('brandsGrid'),
  createBrandBtn:      $('createBrandBtn'),
  brandsActiveInfo:    $('brandsActiveInfo'),
  brandsActiveName:    $('brandsActiveName'),
  brandsResetBtn:      $('brandsResetBtn'),
  previewBrandBadge:   $('previewBrandBadge'),
  // brand modal
  brandModalBackdrop:  $('brandModalBackdrop'),
  brandModal:          $('brandModal'),
  brandModalTitle:     $('brandModalTitle'),
  closeBrandModalBtn:  $('closeBrandModalBtn'),
  brandName:           $('brandName'),
  brandLogoUrl:        $('brandLogoUrl'),
  brandLogoWidth:      $('brandLogoWidth'),
  brandLogoPos:        $('brandLogoPos'),
  brandLogoPreview:    $('brandLogoPreview'),
  deleteBrandBtn:      $('deleteBrandBtn'),
  cancelBrandBtn:      $('cancelBrandBtn'),
  saveBrandBtn:        $('saveBrandBtn'),
  // editor type
  convertBtn:          $('convertBtn'),
  convertError:        $('convertError'),
  saveSourceBtn:       $('saveSourceBtn'),
  saveToBaseBtn:       $('saveToBaseBtn'),
  minifyBtn:           $('minifyBtn'),
  fsModeChip:          $('fsModeChip'),
  // source file navigation
  srcFileTabs:         $('srcFileTabs'),
  etypeFilesBtn:       $('etypeFilesBtn'),
  etypeFilesDropdown:  $('etypeFilesDropdown'),
  etypeSplitBtn:       $('etypeSplitBtn'),
  cmWrapSplit:         $('cmWrapSplit'),
  cmSplitDivider:      $('cmSplitDivider'),
  cmSplitLabel:        $('cmSplitLabel'),
  editorBody:          $('editorBody'),
  compiledViewBanner:      $('compiledViewBanner'),
  compiledViewBackBtn:     $('compiledViewBackBtn'),
  compiledViewEditHtmlBtn: $('compiledViewEditHtmlBtn'),
  compiledViewSaveHtmlBtn: $('compiledViewSaveHtmlBtn'),
  compiledViewCancelHtmlBtn: $('compiledViewCancelHtmlBtn'),
  compiledViewResetHtmlBtn: $('compiledViewResetHtmlBtn'),
  compiledLocaleSelect:    $('compiledLocaleSelect'),
  compiledLocaleStatus:    $('compiledLocaleStatus'),
  compiledLocalizationStatus: $('compiledLocalizationStatus'),
  compiledPreflightBtn:    $('compiledPreflightBtn'),
  compiledPreflightStatus: $('compiledPreflightStatus'),
  aiResizeHandle:      $('aiResizeHandle'),
  blocksShelf:         $('blocksShelf'),
  blocksShelfInner:    $('blocksShelfInner'),
  blocksCarousel:           $('blocksCarousel'),
  blocksCarouselTrack:      $('blocksCarouselTrack'),
  blocksCarouselClose:      $('blocksCarouselClose'),
  blocksCarouselToggleBtn:  $('blocksCarouselToggleBtn'),
  splitLeftToolbar:    $('splitLeftToolbar'),
  splitRightToolbar:   $('splitRightToolbar'),
  splitLeftFileBtn:    $('splitLeftFileBtn'),
  splitRightFileBtn:   $('splitRightFileBtn'),
  splitLeftFileLabel:  $('splitLeftFileLabel'),
  splitLeftFileMenu:   $('splitLeftFileMenu'),
  splitRightFileMenu:  $('splitRightFileMenu'),
  splitLeftCloseBtn:   $('splitLeftCloseBtn'),
  splitRightCloseBtn:  $('splitRightCloseBtn'),
  fsFileTabs:               $('fsFileTabs'),
  fsFilePickerWrap:         $('fsFilePickerWrap'),
  fsFilePickerBtn:          $('fsFilePickerBtn'),
  fsFilePickerLabel:        $('fsFilePickerLabel'),
  fsFilePickerDropdown:     $('fsFilePickerDropdown'),
  // backup modal
  backupModalBackdrop:      $('backupModalBackdrop'),
  backupModal:              $('backupModal'),
  backupMailName:           $('backupMailName'),
  backupCopyName:           $('backupCopyName'),
  backupEditOriginalBtn:    $('backupEditOriginalBtn'),
  backupCreateCopyBtn:      $('backupCreateCopyBtn'),
};

// ─── CodeMirror instances ────────────────────────────────────────
let cm = null;
let cmFullscreen = null;
let cmFullscreenSplit = null;  // second pane in fullscreen split view
let cmSplit = null;       // second pane in split view
let _suppressSplitChange = false;
let splitState = { active: false, leftFile: null, rightFile: null };
let fsSplitActive = false;
let _fsSplitActiveFile = null; // file loaded in right pane of fs split
let _undoSnapshots = [];
let cmLocale = null;

// ─── RTL ─────────────────────────────────────────────────────────
const RTL_SCRIPT_CODES = new Set(['adlm','arab','hebr','mand','nkoo','rohg','samr','syrc','thaa','yezi']);
const RTL_DEFAULT_LANGUAGES = new Set(['ar','arc','dv','fa','he','khw','ks','ps','sd','ug','ur','yi']);
function parseLocaleForDirection(code) {
  const normalized = String(code || '').trim().replace(/_/g, '-').split(/[.@]/, 1)[0];
  const parts = normalized.split('-').filter(Boolean);
  const language = /^[a-z]{2,3}$/i.test(parts[0] || '') ? parts[0].toLowerCase() : '';
  let script = '';
  let region = '';
  for (const part of parts.slice(1)) {
    if (/^[a-z0-9]$/i.test(part)) break;
    if (!script && /^[a-z]{4}$/i.test(part)) script = part.toLowerCase();
    else if (!region && /^(?:[a-z]{2}|\d{3})$/i.test(part)) region = part.toUpperCase();
  }
  return { normalized, language, script, region };
}
function fallbackLikelyLocaleScript({ language, region }) {
  if (language === 'ha') return 'latn';
  if (language === 'ku') return /^(?:IQ|IR)$/.test(region) ? 'arab' : 'latn';
  if (language === 'ks') return 'arab';
  if (language === 'az') return region === 'IR' ? 'arab' : 'latn';
  if (language === 'pa') return region === 'PK' ? 'arab' : 'guru';
  if (language === 'uz') return region === 'AF' ? 'arab' : 'latn';
  return RTL_DEFAULT_LANGUAGES.has(language) ? 'arab' : 'latn';
}
function resolveLocaleScript(code) {
  const parsed = parseLocaleForDirection(code);
  if (!parsed.language) return '';
  if (parsed.script) return parsed.script;
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.Locale === 'function') {
      const likely = new Intl.Locale(parsed.normalized).maximize();
      if (likely.script) return String(likely.script).toLowerCase();
    }
  } catch { /* deterministic fallback below */ }
  return fallbackLikelyLocaleScript(parsed);
}
const isRtlLocale = code => RTL_SCRIPT_CODES.has(resolveLocaleScript(code));
const hasRtlGlyphs = text => /[\u0590-\u05ff\u0600-\u06ff\u0750-\u077f]/.test(String(text || ''));
const cleanMailFolderName = name => {
  let value = String(name || '').trim().replace(/^mail-/i, '');
  value = value.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').replace(/-{2,}/g, '-');
  return value ? `mail-${value}` : '';
};
const suggestMailVersionName = (mail, brand = null) => {
  const base = cleanMailFolderName(mail) || 'mail-new';
  let currentBrand = brand || state.srcCtx?.brand || null;
  let knownBrands = [];
  try {
    currentBrand = currentBrand || ebState.activeBrand;
    knownBrands = ebState.brands || [];
  } catch {}
  const known = new Set(
    knownBrands
      .find(b => b.brand === currentBrand)?.mails
      ?.map(m => typeof m === 'string' ? m : m.name) || []
  );
  let candidate = `${base}-copy`;
  let n = 2;
  while (known.has(candidate)) {
    candidate = `${base}-copy-${n++}`;
  }
  return candidate;
};

// ─── Utilities ───────────────────────────────────────────────────
function escapeHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t=setTimeout(()=>fn(...a),ms); }; }
function uid() { return `${Date.now()}-${Math.random().toString(36).slice(2,6)}`; }

function bumpEditorRevision(ctx, key) {
  if (!ctx) return 0;
  const next = Number(ctx[key] || 0) + 1;
  ctx[key] = next;
  return next;
}

function captureEditorRevision(ctx, key, value) {
  return {
    revision: Number(ctx?.[key] || 0),
    value: String(value ?? ''),
  };
}

function isEditorRevisionCurrent(ctx, key, value, snapshot) {
  return Boolean(snapshot)
    && Number(ctx?.[key] || 0) === snapshot.revision
    && String(value ?? '') === snapshot.value;
}

function pushUndoSnapshot(label = 'Изменение') {
  try {
    _undoSnapshots.push({
      label,
      editorValue: cm?.getValue?.() || '',
      activeFileId: state.activeFileId,
      editorType: state.editorType,
      activeLocale: state.activeLocale,
      files: JSON.parse(JSON.stringify(state.files || [])),
      namespaces: JSON.parse(JSON.stringify(state.namespaces || [])),
      srcCtx: state.srcCtx ? JSON.parse(JSON.stringify(state.srcCtx)) : null,
    });
    if (_undoSnapshots.length > 20) _undoSnapshots.shift();
  } catch {}
}

function restoreUndoSnapshot(snap = _undoSnapshots.pop()) {
  if (!snap) { toast('Нет изменений для отката', 'info'); return false; }
  state.files = snap.files || [];
  state.namespaces = snap.namespaces || [];
  state.activeFileId = snap.activeFileId || null;
  state.editorType = snap.editorType || 'html';
  state.activeLocale = snap.activeLocale || 'original';
  state.srcCtx = snap.srcCtx || null;

  if (cm) {
    _suppressSrcModified = true;
    cm.setValue(snap.editorValue || '');
    cm.setOption('readOnly', Boolean(state.srcCtx?.viewingCompiledHtml && !state.srcCtx?.htmlEditMode));
    setTimeout(() => { _suppressSrcModified = false; }, 0);
  }
  renderLocalesBar();
  renderNamespaceBar();
  validateLocales();
  updatePreview();
  updateEditorStats();
  renderSrcFileTabs();
  renderEtypeFilesDropdown();
  saveToLocalStorage();
  toast(`Откат: ${snap.label}`, 'success');
  return true;
}

function addUndoButton(anchor, label = 'Откатить последнее изменение') {
  const btn = document.createElement('button');
  btn.className = 'btn-secondary';
  btn.style.cssText = 'margin-top:8px;margin-left:8px;font-size:12px;padding:5px 12px;display:inline-block';
  btn.textContent = 'Откатить';
  btn.title = label;
  btn.onclick = () => {
    btn.disabled = true;
    restoreUndoSnapshot();
  };
  anchor.after(btn);
  return btn;
}

// ─── HTML pretty-printer ─────────────────────────────────────────
function prettyHtml(html) {
  if (!html) return '';
  try {
    // Prefer js-beautify if CDN loaded it
    if (typeof html_beautify === 'function') {
      return html_beautify(html, {
        indent_size: 2, wrap_line_length: 0,
        preserve_newlines: false, indent_inner_html: false,
        end_with_newline: false, extra_liners: [],
        unformatted: [], content_unformatted: ['script','style'],
      });
    }
    return prettyHtmlFallback(html);
  } catch(e) { return prettyHtmlFallback(html); }
}

function prettyHtmlFallback(html) {
  // Robust email-HTML formatter — handles VML, conditional comments, tables
  const VOID  = new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
  const BLOCK = new Set(['html','head','body','div','table','tbody','thead','tfoot','colgroup','tr','td','th',
    'p','ul','ol','li','dl','dt','dd','section','header','footer','nav','aside','main','article',
    'h1','h2','h3','h4','h5','h6','blockquote','pre','form','fieldset','figure','center',
    'script','style']);
  const INDENT = '  ';
  const lines  = [];
  let depth    = 0;

  // Split into tokens: tags and text
  const re = /(<(?:!--[\s\S]*?--|!\[CDATA\[[\s\S]*?\]\]>|![^>]+>|[^>]+>))/g;
  const parts = html.split(re).filter(s => s != null);

  for (const part of parts) {
    if (!part.trim()) continue;
    const isTag = part[0] === '<';
    if (!isTag) {
      const t = part.trim().replace(/\s+/g, ' ');
      if (t) lines.push(INDENT.repeat(Math.max(0, depth)) + t);
      continue;
    }

    // Detect tag properties
    const isComment    = part.startsWith('<!--');
    const isCondStart  = /^<!--\[if/i.test(part);
    const isCondEnd    = /\[endif\]-->/i.test(part);
    const isDoctype    = /^<!doctype/i.test(part);
    const isClose      = !isComment && /^<\//.test(part);
    const isSelfClose  = part.endsWith('/>');
    const tagName      = (!isComment && (part.match(/^<\/?([a-z][a-z0-9]*)/i)||[])[1]?.toLowerCase()) || '';
    const isVoid       = VOID.has(tagName);
    const isBlock      = !tagName || BLOCK.has(tagName);

    if (isCondEnd)   depth = Math.max(0, depth - 1);
    if (isClose && isBlock && !isVoid) depth = Math.max(0, depth - 1);

    lines.push(INDENT.repeat(Math.max(0, depth)) + part);

    if (isCondStart)  depth++;
    else if (!isClose && !isSelfClose && !isVoid && !isComment && !isDoctype && isBlock) depth++;
  }

  return lines.join('\n');
}

// ─── HTML minifier ───────────────────────────────────────────────
function minifyHtml(html) {
  if (!html) return '';
  return html
    .replace(/<!--(?![\s\S]*?\[if)[\s\S]*?-->/g, '') // remove non-IE comments
    .replace(/\s*\n\s*/g, ' ')
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

// ─── Persistence keys ────────────────────────────────────────────
const LS_THEME      = 'wb-theme';
const LS_FILES      = 'wb-files';
const LS_ACTIVE_FILE = 'wb-active-file';
const LS_NAMESPACES = 'wb-namespaces';
const LS_NAMESPACES_SCOPE_PREFIX = 'wb-namespaces:';
const LS_BRANDS     = 'wb-brands';
const LS_SRC_CTX    = 'wb-src-ctx';
const LS_WORKSPACE_SPLIT = 'wb-workspace-split';
const LS_FULLSCREEN_SPLIT = 'wb-fullscreen-split';
const LS_CODE_SPLIT = 'wb-code-split';
const LS_CODE_SPLIT_ACTIVE = 'wb-code-split-active';
const LS_FS_SPLIT_ACTIVE = 'wb-fullscreen-split-active';
const LS_BOTTOM_PANEL_HEIGHT = 'wb-bottom-panel-height';
const WORKBENCH_NAMESPACE_RE = /^[A-Za-z0-9_-]{1,160}$/;

function normalizeWorkbenchNamespaceName(value, fallback = 'mail-namespace') {
  const raw = String(value || '').trim();
  if (WORKBENCH_NAMESPACE_RE.test(raw)) return raw;
  const cleaned = raw
    .normalize('NFKD')
    .replace(/[^A-Za-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 160);
  return cleaned || String(fallback || 'mail-namespace').replace(/[^A-Za-z0-9_-]+/g, '-').slice(0, 160) || 'mail-namespace';
}

const VALID_LOCALE_CODE_RE = /^[A-Za-z]{2}(?:[_-][A-Za-z]{2})?$/;

/**
 * Локаль, загруженная из файла «1589_cn_CN_approved.txt», раньше получала код
 * «1589_cn_cn_approved». Сервер такой код отвергал, и падала вся сборка (422):
 * плейсхолдеры не подставлялись ни в одной локали. Чиним код на месте.
 */
function ensureValidLocaleCodes(ns) {
  if (!ns?.locales || typeof ns.locales !== 'object') return [];
  const renamed = [];
  for (const code of Object.keys(ns.locales)) {
    if (VALID_LOCALE_CODE_RE.test(code)) continue;
    // LANG_CODES объявлен ниже по файлу: до его инициализации не трогаем.
    let next = '';
    try { next = extractLocaleCode(code); } catch { continue; }
    if (!VALID_LOCALE_CODE_RE.test(next) || ns.locales[next]) continue;
    ns.locales[next] = ns.locales[code];
    delete ns.locales[code];
    for (const key of ['localeRaw', 'localeIssues']) {
      if (ns[key] && typeof ns[key] === 'object' && code in ns[key]) {
        ns[key][next] = ns[key][code];
        delete ns[key][code];
      }
    }
    renamed.push({ namespace: ns.name, from: code, to: next });
  }
  return renamed;
}

function ensureValidNamespaceNames(namespaces = state.namespaces) {
  const records = Array.isArray(namespaces) ? namespaces : [];
  for (const ns of records) {
    // В тестах функция бывает вырезана отдельно от соседей.
    const fixed = typeof ensureValidLocaleCodes === 'function' ? ensureValidLocaleCodes(ns) : [];
    if (fixed.length && typeof toast === 'function') {
      try { toast(`Локаль «${fixed[0].from}» → «${fixed[0].to}»: имя файла не код локали`, 'info', 4000); } catch { /* до готовности UI */ }
    }
  }
  const used = new Set();
  const renamed = [];
  records.forEach((ns, index) => {
    if (!ns || typeof ns !== 'object') return;
    const previous = String(ns.name || ns.namespace || '').trim();
    const base = normalizeWorkbenchNamespaceName(previous, `namespace-${index + 1}`);
    let next = base;
    let suffix = 2;
    while (used.has(next.toLowerCase())) {
      const tail = `-${suffix++}`;
      next = `${base.slice(0, Math.max(1, 160 - tail.length))}${tail}`;
    }
    used.add(next.toLowerCase());
    if (previous !== next) renamed.push({ from: previous, to: next });
    ns.name = next;
  });
  return renamed;
}

function repairInvalidNamespaceTokens(source) {
  return String(source || '').replace(
    /\$\{\{\s*([^{}\r\n]+?)\.([A-Za-z0-9_.-]+)\s*\}\}\$/g,
    (token, rawNamespace, key) => {
      const namespace = String(rawNamespace || '').trim();
      const safe = normalizeWorkbenchNamespaceName(namespace);
      return safe === namespace ? token : `\${{ ${safe}.${key} }}$`;
    },
  );
}

function namespaceScopeStorageKey(brand = '', mail = '') {
  const safeBrand = String(brand || '').trim();
  const safeMail = String(mail || '').trim();
  return safeBrand && safeMail
    ? `${LS_NAMESPACES_SCOPE_PREFIX}${encodeURIComponent(safeBrand)}/${encodeURIComponent(safeMail)}`
    : LS_NAMESPACES;
}

function userNamespaces(namespaces = state.namespaces) {
  return (Array.isArray(namespaces) ? namespaces : []).filter(ns => ns && !ns.builtin);
}

function readNamespaceScope(brand = '', mail = '', storage = localStorage) {
  try {
    const raw = storage.getItem(namespaceScopeStorageKey(brand, mail));
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    const renamed = ensureValidNamespaceNames(parsed);
    if (renamed.length) storage.setItem(namespaceScopeStorageKey(brand, mail), JSON.stringify(userNamespaces(parsed)));
    return parsed;
  } catch {
    return [];
  }
}

function persistNamespaceScope(brand = '', mail = '', namespaces = state.namespaces, storage = localStorage) {
  try {
    ensureValidNamespaceNames(namespaces);
    storage.setItem(namespaceScopeStorageKey(brand, mail), JSON.stringify(userNamespaces(namespaces)));
    return true;
  } catch {
    return false;
  }
}

function replaceNamespacesForScope(brand = '', mail = '') {
  const builtins = (state.namespaces || []).filter(ns => ns?.builtin);
  const scoped = readNamespaceScope(brand, mail);
  const names = new Set(scoped.map(ns => ns?.name).filter(Boolean));
  state.namespaces = [...scoped, ...builtins.filter(ns => !names.has(ns.name))];
}

function switchNamespaceScope(brand = '', mail = '') {
  const previous = state.srcCtx;
  persistNamespaceScope(previous?.brand || '', previous?.mail || '', state.namespaces);
  replaceNamespacesForScope(brand, mail);
  state.activeLocale = 'original';
  renderLocalesBar();
  renderNamespaceBar();
  validateLocales();
}

function buildNamespacesForContext(ctx) {
  if (!ctx) return [];
  const scoped = state.srcCtx === ctx
    ? userNamespaces(state.namespaces)
    : userNamespaces(readNamespaceScope(ctx.brand, ctx.mail));
  ensureValidNamespaceNames(scoped);
  return scoped;
}

// ─── Placeholder regex ──────────────────────────────────────────
// Format: ${{ namespace.block_NN }}$  — 0-indexed, always 2-digit (block_00, block_01 …)
const PH_RE  = /\$\{\{\s*([a-zA-Z0-9_\-]+)\.block_(\d+)\s*\}\}\$/g;
const PH_NUM = n => String(n).padStart(2, '0');
const PH_STR = (ns, n) => '${{ ' + ns + '.block_' + PH_NUM(n) + ' }}$';

// ═══════════════════════════════════════════════════════════════
// THEME
// ═══════════════════════════════════════════════════════════════

function setTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(LS_THEME, theme);
  const t = theme === 'dark' ? 'material-darker' : 'default';
  if (cm) cm.setOption('theme', t);
  if (cmFullscreen) cmFullscreen.setOption('theme', t);
  if (cmLocale) cmLocale.setOption('theme', t);
  r.themeIconDark.style.display  = theme === 'dark'  ? '' : 'none';
  r.themeIconLight.style.display = theme === 'light' ? '' : 'none';
}

r.themeToggleBtn.addEventListener('click', () => setTheme(state.theme === 'dark' ? 'light' : 'dark'));

// ═══════════════════════════════════════════════════════════════
// CODEMIRROR — main HTML editor
// ═══════════════════════════════════════════════════════════════

function buildHtmlPhOverlay() {
  // Виды плейсхолдеров описаны в src/placeholders.js; здесь их браузерная
  // подсветка. Правила держим в том же порядке: сначала узкие шаблоны.
  return {
    token(stream) {
      // ${{ ns.block_N }}$ — перевод, подставляет сборка
      if (stream.peek() === '$') {
        if (stream.match(/\$\{\{[^}]*?\}\}\$/)) return 'ph-translate';
      }
      if (stream.peek() === '{') {
        if (stream.match(/\{%[^%]*?%\}/)) return 'ph-style';
        // {{ContentBlock['key']}} — блок контента MoEngage. Точки внутри нет,
        // поэтому правило для {{embedded.x}} его не ловило, и в редакторе он
        // выглядел обычным текстом: человек правил его как текст и ломал.
        if (stream.match(/\{\{\s*ContentBlock\s*\[\s*(['"])[^'"\]]+\1\s*\]\s*\}\}/)) return 'ph-embedded';
        if (stream.match(/\{\{[a-zA-Z0-9_]+\.[^}]+?\}\}/)) return 'ph-embedded';
        stream.next(); return null;
      }
      stream.next(); return null;
    }
  };
}

function initCodeMirror() {
  CodeMirror.defineMode('ph-overlay',              () => buildHtmlPhOverlay());
  CodeMirror.defineMode('html-with-placeholders',  cfg =>
    CodeMirror.overlayMode(CodeMirror.getMode(cfg,'htmlmixed'), CodeMirror.getMode(cfg,'ph-overlay'), true)
  );
  CodeMirror.defineMode('pug-with-placeholders',   cfg =>
    CodeMirror.overlayMode(CodeMirror.getMode(cfg,'pug'), CodeMirror.getMode(cfg,'ph-overlay'), true)
  );
  CodeMirror.defineMode('css-with-placeholders',   cfg =>
    CodeMirror.overlayMode(CodeMirror.getMode(cfg,'css'), CodeMirror.getMode(cfg,'ph-overlay'), true)
  );

  cm = CodeMirror.fromTextArea(document.getElementById('codeEditor'), {
    mode: 'html-with-placeholders',
    theme: state.theme === 'dark' ? 'material-darker' : 'default',
    lineNumbers: true,
    lineWrapping: false,
    tabSize: 2, indentUnit: 2, indentWithTabs: false,
    autofocus: false,
    autoCloseBrackets: true,   // auto-close () [] {} "" ''
    autoCloseTags: true,       // auto-close HTML tags as you type
    scrollbarStyle: 'native',
    gutters: ['CodeMirror-linenumbers', 'cm-left-pad'],
    extraKeys: {
      'Tab': ed => ed.replaceSelection('  '),
      'Cmd-F': ed => openFindBar(ed),
      'Ctrl-F': ed => openFindBar(ed),
      'Cmd-H': ed => openFindBar(ed, { focusReplace: true }),
      'Ctrl-H': ed => openFindBar(ed, { focusReplace: true }),
    },
  });

  cm.on('change', debounce(() => {
    updateEditorStats();
    updatePreview();
    maybeCloseTabOnEmptyEditor();
    saveToLocalStorage();
  }, 350));
  cm.on('change', () => {
    const ctx = state.srcCtx;
    if (_suppressSrcModified || !ctx?.viewingCompiledHtml || !ctx.htmlEditMode) return;
    markDetachedHtmlBuffer(ctx, cm.getValue());
    renderCompiledLocaleControls();
  });

  // ── VS Code paste-cleaner ─────────────────────────────────────
  // VS Code copies code with syntax-highlighting markup (<span style="color: #...">
  // wrappers + <meta charset='utf-8'> header). Pasting that into a Pug file
  // makes the Pug parser explode. We intercept the paste at the DOM level
  // (capture phase, BEFORE CM processes the clipboard data) and replace the
  // clipboard payload with plain text extracted from the HTML markup.
  //
  // Detection: clipboard text starts with <meta charset='utf-8'> AND contains
  // <span style="color:" syntax-highlighting markers.
  if (r.cmWrap) {
    r.cmWrap.addEventListener('paste', (ev) => {
      const cd = ev.clipboardData;
      if (!cd) return;
      // Look at both 'text/html' and 'text/plain' payloads.
      const htmlPayload = cd.getData('text/html') || '';
      const plainPayload = cd.getData('text/plain') || '';
      if (!htmlPayload) return;
      const looksLikeVSCode =
        /^<meta\s+charset=['"]utf-8['"]/i.test(htmlPayload.trim()) &&
        /<span\s+style=["']color:\s*#/i.test(htmlPayload);
      if (!looksLikeVSCode) return;
      // Strip ALL HTML tags and decode entities → plain text Pug.
      let text = htmlPayload
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(div|p|li)>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\u00a0/g, ' ');
      // Cap blank-line runs to max 2 newlines.
      text = text.replace(/\n{3,}/g, '\n\n').trim();
      if (!text) return;
      // Prevent CM's default paste — we'll insert our cleaned text.
      ev.preventDefault();
      ev.stopPropagation();
      cm.replaceSelection(text, 'around');
      toast('VS Code syntax-highlighting убран при вставке', 'info', 2200);
    }, true /* capture phase */);
  }

  // ── Auto-prettify on paste ────────────────────────────────────
  // When user pastes a full HTML document, auto-format it to be readable
  cm.on('paste', (_editor, _event) => {
    setTimeout(() => {
      // Don't prettify in srcCtx (Pug/Styl source files have their own auto-save)
      if (state.srcCtx) return;
      const val = cm.getValue();
      // Only auto-prettify if it looks like a full HTML document (>200 chars, has tags)
      if (val.length < 200 || !/<[a-z]/i.test(val)) return;
      // Only if it's very long single line (unformatted dump) — check avg line length
      const lines = val.split('\n');
      const avgLen = val.length / lines.length;
      if (avgLen < 120) return; // already reasonably formatted
      const pretty = prettyHtml(val);
      if (pretty && pretty !== val) {
        const cursor = cm.getCursor();
        _suppressSrcModified = true;
        cm.setValue(pretty);
        setTimeout(() => { _suppressSrcModified = false; }, 0);
        cm.setCursor({ line: cursor.line, ch: 0 });
        toast('HTML отформатирован', 'info', 1800);
      }
    }, 80);
  });

  // ── Left padding: uses a native CM gutter 'cm-left-pad' (12px spacer)
  // This is the only CM5 approach that survives refresh() / layout passes.

  // ── Minimap ───────────────────────────────────────────────────
  createMinimap(cm, r.cmWrap);

  updateEditorStats();
}

// ─── Minimap (VS Code-style overview ruler) ──────────────────────
function createMinimap(instance, container, opts = {}) {
  const MINIMAP_W = opts.width || 28;

  const canvas = document.createElement('canvas');
  canvas.className = 'cm-minimap';
  canvas.width = MINIMAP_W;
  container.style.position = 'relative';
  container.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  let dragging = false;

  function getTheme() {
    return document.documentElement.dataset.theme === 'dark';
  }

  function render() {
    const H = canvas.height = container.offsetHeight - 4;
    canvas.width = MINIMAP_W;

    const lines = instance.lineCount();
    const isDark = getTheme();
    ctx.clearRect(0, 0, MINIMAP_W, H);

    // Background
    ctx.fillStyle = isDark ? '#141420' : '#f5f5f5';
    ctx.fillRect(0, 0, MINIMAP_W, H);

    // Gather CM lint marks (errors) if available
    const errorLines = new Set();
    try {
      instance.eachLine(lineHandle => {
        if (lineHandle.gutterMarkers) errorLines.add(instance.getLineNumber(lineHandle));
      });
      // also check widgets / marks
      const marks = instance.getAllMarks?.() || [];
      marks.forEach(m => {
        const pos = m.find?.();
        if (pos && m.className && /error/i.test(m.className)) errorLines.add(pos.from?.line);
      });
    } catch {}

    // Draw each line as a colored bar
    const lineH = Math.min(3, Math.max(1, H / Math.max(lines, 1)));
    for (let i = 0; i < lines; i++) {
      const line = instance.getLine(i) || '';
      const trimmed = line.trim();
      if (!trimmed) continue;

      const y = Math.floor(i * H / lines);
      // In narrow mode, just draw a full-width stripe — no indent math needed
      const barW = MINIMAP_W - 2;

      // Color by token type (error overrides everything)
      let color;
      if (errorLines.has(i))                             color = 'rgba(239,68,68,0.9)';   // error → red
      else if (/\$\{\{/.test(line))                      color = 'rgba(245,158,11,0.85)'; // placeholder → amber
      else if (/<!--/.test(line) || /\/\//.test(trimmed))color = 'rgba(107,174,107,0.7)'; // comment → green
      else if (/<\/?\w/.test(trimmed))                   color = 'rgba(86,156,214,0.75)'; // tag → blue
      else if (/style\s*=|class\s*=/.test(line))         color = 'rgba(156,220,254,0.55)';
      else if (/^\s*[.#]/.test(line))                    color = 'rgba(220,180,100,0.65)'; // Pug class/id
      else                                               color = isDark ? 'rgba(200,200,200,0.3)' : 'rgba(80,80,80,0.3)';

      ctx.fillStyle = color;
      ctx.fillRect(1, y, Math.max(barW, 2), Math.max(lineH, 1));
    }

    // Viewport indicator
    const scroll = instance.getScrollInfo();
    if (scroll.height > scroll.clientHeight) {
      const vTop = (scroll.top / scroll.height) * H;
      const vH   = Math.max(16, (scroll.clientHeight / scroll.height) * H);
      ctx.fillStyle   = 'rgba(255,255,255,0.07)';
      ctx.fillRect(0, vTop, MINIMAP_W, vH);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth   = 1;
      ctx.strokeRect(0.5, vTop + 0.5, MINIMAP_W - 1, vH - 1);
    }
  }

  function scrollToRatio(ratio) {
    const scroll = instance.getScrollInfo();
    instance.scrollTo(null, ratio * scroll.height);
  }

  canvas.addEventListener('mousedown', e => {
    dragging = true;
    scrollToRatio(e.offsetY / canvas.height);
  });
  canvas.addEventListener('mousemove', e => {
    if (dragging) scrollToRatio(e.offsetY / canvas.height);
  });
  document.addEventListener('mouseup', () => { dragging = false; });

  instance.on('change', debounce(render, 120));
  instance.on('scroll', render);
  instance.on('refresh', debounce(render, 80));

  // Initial + on resize
  setTimeout(render, 250);
  new ResizeObserver(debounce(render, 100)).observe(container);

  return canvas;
}

// ─── Wrap renderLine — hanging indent so continuations align with their line ──
function wrapRenderLineHandler(instance, lineHandle, el) {
  const txt = lineHandle.text || '';
  const leadLen = (txt.match(/^[ \t]*/)[0] || '').length;
  if (leadLen === 0) return;
  // NOTE: never call charCoords/measureChar here — triggers CM re-render → infinite loop
  const charW = instance.defaultCharWidth();
  const off   = Math.min(leadLen * charW, 320);
  el.style.paddingLeft = off + 'px';
  el.style.textIndent  = '-' + off + 'px';
}

function applyWrapRenderLine(instance) {
  if (!instance) return;
  // Remove first to avoid double-registration
  try { instance.off('renderLine', wrapRenderLineHandler); } catch {}
  if (state.wrapMode) {
    instance.on('renderLine', wrapRenderLineHandler);
    instance.refresh();
  } else {
    // Reset any leftover styles
    instance.refresh();
  }
}

// ─── Wrap toggle ────────────────────────────────────────────────
r.wrapToggleBtn.addEventListener('click', () => {
  state.wrapMode = !state.wrapMode;
  if (cm) { cm.setOption('lineWrapping', state.wrapMode); applyWrapRenderLine(cm); }
  if (cmFullscreen) { cmFullscreen.setOption('lineWrapping', state.wrapMode); applyWrapRenderLine(cmFullscreen); }
  r.wrapToggleBtn.classList.toggle('wrap-active', state.wrapMode);
});

// ═══════════════════════════════════════════════════════════════
// EDITOR TYPE TABS  (HTML / Pug / Stylus)  — main + fullscreen
// ═══════════════════════════════════════════════════════════════

// HTML tab button: when in source ctx → show compiled HTML in editor
document.querySelectorAll('.etype-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const etype = tab.dataset.etype;
    const ctx   = state.srcCtx;

    if (etype === 'html' && ctx) {
      showCompiledHtml();
      return;
    }
    switchEditorType(etype);
  });
});

let _compiledViewMinified = false;
const HTML_BASE_LOCALE = 'base';
const EMAIL_CLIP_LIMIT_BYTES = 102 * 1024;
let _compiledHtmlSnapshot = '';
let _compiledHtmlRequest = 0;
let _sourcePreviewLocaleRequest = 0;

function rememberCompiledHtml(ctx, payload) {
  if (!ctx || !payload || typeof payload.html !== 'string') return null;
  const locale = payload.locale || ctx.activeHtmlLocale || HTML_BASE_LOCALE;
  const cached = {
    locale,
    html: payload.html,
    detached: Boolean(payload.detached),
    localization: payload.localization || null,
  };
  if (!ctx.compiledHtmlByLocale) ctx.compiledHtmlByLocale = Object.create(null);
  ctx.compiledHtmlByLocale[locale] = cached;
  const localeMeta = (ctx.htmlLocales || []).find(item => item.code === locale);
  if (localeMeta && cached.localization) {
    localeMeta.localization = cached.localization;
    localeMeta.diagnosticsCached = true;
    localeMeta.ready = locale === HTML_BASE_LOCALE
      || cached.localization.expectedRaw === true
      || (cached.localization.status !== 'missing'
        && Number(cached.localization.unresolvedCount || 0) === 0);
  }
  return cached;
}

function useCompiledHtml(ctx, payload) {
  const cached = rememberCompiledHtml(ctx, payload) || payload;
  ctx.activeHtmlLocale = cached.locale || ctx.activeHtmlLocale || HTML_BASE_LOCALE;
  ctx.compiledHtml = String(cached.html || '');
  ctx.compiledHtmlDetached = Boolean(cached.detached);
  ctx.localization = cached.localization || null;
  return cached;
}

function getActiveHtmlLocaleMeta(ctx = state.srcCtx) {
  if (!ctx) return null;
  return (ctx.htmlLocales || []).find(item => item.code === (ctx.activeHtmlLocale || HTML_BASE_LOCALE)) || null;
}

function markDetachedHtmlBuffer(ctx, value) {
  if (!ctx?.viewingCompiledHtml || !ctx.htmlEditMode) return;
  const next = String(value ?? '');
  if (ctx.htmlRevisionValue !== next) {
    ctx.htmlRevisionValue = next;
    bumpEditorRevision(ctx, 'htmlRevision');
  }
  ctx.htmlDirty = next !== _compiledHtmlSnapshot;
  scheduleHtmlAutosave(ctx);
}

/**
 * Автосохранение правок HTML.
 *
 * Без него набранный текст жил только в буфере CodeMirror, и любое действие
 * (переключение локали, уход в Pug, пересборка) показывало «Есть несохранённые
 * изменения HTML. Отменить их?» — то есть предлагало выбросить работу. Человек
 * жмёт ОК, потому что хочет продолжить, и теряет правки. Никакой кнопки
 * «сохранить и продолжить» не было.
 *
 * Сохраняем сами, с паузой после последнего нажатия клавиши. Ручная кнопка
 * «Сохранить» остаётся — она просто почти всегда уже не нужна.
 */
const HTML_AUTOSAVE_DELAY_MS = 800;
let _htmlAutosaveTimer = null;

/**
 * Пустой (или почти пустой) буфер сохранять НЕЛЬЗЯ: сервер отвергает такой
 * HTML с «HTML is empty» (src/code-workspace.js:267). Пока проверки не было,
 * выделение всего кода и Delete запускало автосейв → 400 → красный тост →
 * и так на каждое нажатие. Человек не мог ни переключить локаль, ни закрыть
 * письмо.
 */
function htmlBufferIsSavable() {
  return Boolean(stripPreviewArtifacts(cm?.getValue() || '').trim());
}

/**
 * Есть ли в буфере НАСТОЯЩИЕ правки — то, ради чего стоит отвязывать локаль.
 *
 * Просто открыть локаль недостаточно: редактор показывает отформатированный
 * (prettyHtml) вариант того же документа, поэтому посимвольно буфер почти
 * всегда «не равен» скомпилированному HTML. С автосохранением это означало
 * катастрофу: локаль отвязывалась от Pug в момент, когда человек её просто
 * ОТКРЫЛ. Дальше она навсегда переставала пересобираться, и подставленные в
 * Pug плейсхолдеры в неё уже не попадали — снаружи «ничего не тянется».
 *
 * Сравниваем по смыслу: без разницы в пробелах между тегами.
 */
function normalizeHtmlForCompare(value) {
  return String(value || '')
    .replace(/>\s+</g, '><')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Original — это вид на источник, а не самостоятельная локаль. */
function isOriginalHtmlLocale(ctx = state.srcCtx) {
  const locale = ctx?.activeHtmlLocale || HTML_BASE_LOCALE;
  return locale === HTML_BASE_LOCALE || locale === 'original';
}

function editorHtmlLocale(ctx = state.srcCtx) {
  return ctx?.editorHtmlLocale || ctx?.activeHtmlLocale || HTML_BASE_LOCALE;
}

function editorBaseHtml(ctx = state.srcCtx) {
  return ctx?.editorCompiledHtml != null && ctx?.editorHtmlLocale ? ctx.editorCompiledHtml : (ctx?.compiledHtml || '');
}

function htmlBufferHasRealEdits(ctx = state.srcCtx) {
  if (!ctx?.htmlEditMode || !cm) return false;
  const buffer = normalizeHtmlForCompare(stripPreviewArtifacts(cm.getValue()));
  if (!buffer) return false;
  const compiled = normalizeHtmlForCompare(editorBaseHtml(ctx));
  return Boolean(compiled) && buffer !== compiled;
}

function scheduleHtmlAutosave(ctx) {
  clearTimeout(_htmlAutosaveTimer);
  if (!ctx?.viewingCompiledHtml || !ctx.htmlEditMode || !ctx.htmlDirty) return;
  if (!htmlBufferIsSavable() || !htmlBufferHasRealEdits(ctx)) return;
  _htmlAutosaveTimer = setTimeout(() => {
    // Пока ждали паузу, могли открыть другое письмо или выйти из режима —
    // тогда сохранять уже нечего и некуда.
    if (state.srcCtx !== ctx || !ctx.htmlEditMode || !ctx.htmlDirty) return;
    if (!htmlBufferIsSavable() || !htmlBufferHasRealEdits(ctx)) return;
    if (editorHtmlLocale(ctx) === HTML_BASE_LOCALE) {
      syncOriginalTextToPug(ctx).catch(() => { /* тост покажет сама */ });
      return;
    }
    saveLocaleHtmlEdit(ctx).catch(() => { /* тост покажет сама */ });
  }, HTML_AUTOSAVE_DELAY_MS);
}

async function refreshCodeWorkspace(ctx = state.srcCtx) {
  if (!ctx) return null;
  const res = await fetch(`/api/wb/code-workspace?brand=${encodeURIComponent(ctx.brand)}&mail=${encodeURIComponent(ctx.mail)}`);
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error(data.error || 'Не удалось загрузить HTML-локали');
  ctx.htmlLocales = Array.isArray(data.locales) ? data.locales : [];
  const codes = new Set(ctx.htmlLocales.map(item => item.code));
  if (!ctx.activeHtmlLocale || !codes.has(ctx.activeHtmlLocale)) {
    ctx.activeHtmlLocale = data.defaultLocale || ctx.htmlLocales[0]?.code || HTML_BASE_LOCALE;
  }
  // A background build may finish after another mail was opened. Keep the
  // metadata on its own context, but never repaint controls for the new mail.
  if (state.srcCtx === ctx) renderCompiledLocaleControls();
  return data;
}

/**
 * Раньше здесь стоял confirm «отменить изменения и продолжить?» — то есть
 * единственным способом уйти было выбросить работу. Теперь правки досохраняются
 * (автосейв мог не успеть за последним нажатием клавиши), а действие человек
 * повторяет через секунду. Данные не теряются никогда.
 */
function confirmDiscardHtmlDraft() {
  const ctx = state.srcCtx;
  if (!ctx?.viewingCompiledHtml || !ctx.htmlEditMode || !ctx.htmlDirty) return true;
  clearTimeout(_htmlAutosaveTimer);

  // Сохранить пустой буфер невозможно. Раньше мы в этом случае возвращали
  // false и НЕ ПУСКАЛИ никуда: ни сменить локаль, ни закрыть вкладку. Так
  // делать нельзя ни при каких обстоятельствах — говорим правду и пропускаем.
  if (!htmlBufferIsSavable()) {
    ctx.htmlDirty = false;
    toast('Пустой HTML не сохраняется — правки этой локали отброшены', 'warning', 3500);
    return true;
  }

  // Ничего не меняли — уходим молча. Отвязывать локаль от Pug только потому,
  // что её открыли и закрыли, нельзя ни в коем случае.
  if (!htmlBufferHasRealEdits(ctx)) {
    ctx.htmlDirty = false;
    return true;
  }

  // Локаль и содержимое захватываются синхронно, до первого await, поэтому
  // сохранение уедет в ПРАВИЛЬНУЮ локаль, даже если человек уже переключился.
  // Значит блокировать переход незачем.
  if (editorHtmlLocale(ctx) === HTML_BASE_LOCALE) syncOriginalTextToPug(ctx).catch(() => {});
  else saveLocaleHtmlEdit(ctx, { explicit: true }).catch(() => {});
  // Снимок уже взят. До прихода новой локали в редакторе старый текст —
  // второе переключение не должно сохранить его ещё раз (и в чужую локаль).
  ctx.htmlDirty = false;
  return true;
}

function updateCompiledLocalizationStatus(ctx = state.srcCtx, options = {}) {
  if (!ctx) return;
  const diagnostics = ctx.localization || null;
  const unresolvedCount = Number(diagnostics?.unresolvedCount || 0);
  const expectedRaw = diagnostics?.expectedRaw === true;
  const unresolved = !expectedRaw && unresolvedCount > 0;
  if (r.compiledLocalizationStatus) {
    r.compiledLocalizationStatus.classList.toggle('hidden', !unresolved);
    r.compiledLocalizationStatus.textContent = unresolved
      ? `⚠ ${unresolvedCount} без текста`
      : '';
    r.compiledLocalizationStatus.title = unresolved
      ? `Не найдены значения: ${(diagnostics.unresolvedTokens || []).join(', ')}`
      : '';
  }
  if (unresolved && options.notify) {
    const signature = `${diagnostics.locale || ctx.activeHtmlLocale}:${(diagnostics.unresolvedTokens || []).join('|')}`;
    if (ctx.lastLocalizationWarning !== signature) {
      ctx.lastLocalizationWarning = signature;
      toast(`Локаль ${(diagnostics.locale || ctx.activeHtmlLocale || '').toUpperCase()}: ${unresolvedCount} плейсхолдер(ов) без текста`, 'warning', 5200);
    }
  }
}

function summarizeAllLocalePreflight(entries = [], buildWarnings = [], releaseWeight = null) {
  const normalized = Array.isArray(entries) ? entries : [];
  const warnings = (Array.isArray(buildWarnings) ? buildWarnings : [])
    .map(item => String(item || '').trim())
    .filter(Boolean);
  const failedEntries = normalized.filter(item => item.error);
  const unresolvedEntries = normalized.filter(item => !item.error && Number(item.unresolvedCount || 0) > 0);
  const manualOnlyEntries = normalized.filter(item => item.detached && item.hasCompiled === false);
  const detachedEntries = normalized.filter(item => item.detached);
  const overweightEntries = Array.isArray(releaseWeight?.overweight) ? releaseWeight.overweight : [];
  const ready = normalized.filter(item => !item.error && Number(item.unresolvedCount || 0) === 0).length;
  const issues = [
    ...failedEntries.map(item => `${String(item.locale || '').toUpperCase()}: ${item.error}`),
    ...unresolvedEntries.map(item => `${String(item.locale || '').toUpperCase()}: ${Number(item.unresolvedCount || 0)} плейсхолдер(ов) без текста`),
    ...overweightEntries.map(item => (
      `${String(item.locale || '').toUpperCase()}: ${Number(item.htmlKib || 0).toFixed(1)} KiB — лимит ${Number(releaseWeight.thresholdKib || 102).toFixed(1)} KiB`
    )),
    ...manualOnlyEntries.map(item => `${String(item.locale || '').toUpperCase()}: только ручной HTML, возврат к Pug пока невозможен`),
    ...detachedEntries
      .filter(item => item.hasCompiled !== false)
      .map(item => `${String(item.locale || '').toUpperCase()}: ручной HTML override, Pug не перезапишет эту локаль`),
    ...warnings.map(item => `Сборка: ${item}`),
  ];
  const stateName = failedEntries.length || unresolvedEntries.length || releaseWeight?.ok === false
    ? 'error'
    : (manualOnlyEntries.length || detachedEntries.length || warnings.length ? 'warning' : 'ready');
  return {
    state: stateName,
    checked: normalized.length,
    total: normalized.length,
    ready,
    failed: failedEntries.length,
    unresolved: unresolvedEntries.length,
    overweight: overweightEntries.length,
    detached: detachedEntries.length,
    manualOnly: manualOnlyEntries.length,
    buildWarnings: warnings,
    releaseWeight,
    issues,
    checkedAt: Date.now(),
  };
}

function normalizeReleaseSnapshotLocale(locale) {
  return String(locale || HTML_BASE_LOCALE).trim().toLowerCase() || HTML_BASE_LOCALE;
}

function createImmutableReleaseSnapshot(entries = []) {
  const snapshotByLocale = Object.create(null);
  for (const entry of Array.isArray(entries) ? entries : []) {
    const locale = normalizeReleaseSnapshotLocale(entry?.locale);
    const html = entry?.html;
    const htmlHash = String(entry?.htmlHash || '').trim().toLowerCase();
    if (typeof html !== 'string' || !/^[a-f0-9]{64}$/.test(htmlHash)) {
      throw new Error(`Некорректный release-снимок HTML для локали ${locale.toUpperCase()}`);
    }
    if (Object.prototype.hasOwnProperty.call(snapshotByLocale, locale)) {
      throw new Error(`Дублирующаяся локаль в release-снимке: ${locale.toUpperCase()}`);
    }
    snapshotByLocale[locale] = Object.freeze({
      locale,
      html,
      htmlHash,
    });
  }
  return Object.freeze(snapshotByLocale);
}

function createReleasePreflightResult(report, snapshotEntries = []) {
  return Object.freeze({
    report,
    snapshotByLocale: createImmutableReleaseSnapshot(snapshotEntries),
  });
}

function getReleaseSnapshotHtml(releaseReady, locale = HTML_BASE_LOCALE) {
  const entry = releaseReady?.snapshotByLocale?.[normalizeReleaseSnapshotLocale(locale)];
  return entry && typeof entry.html === 'string' ? entry.html : null;
}

function invalidateLocalePreflight(ctx = state.srcCtx, reason = 'Исходники изменились — повторите проверку', buildWarnings = []) {
  if (!ctx) return;
  ctx.localePreflight = {
    state: 'stale',
    checked: 0,
    total: Array.isArray(ctx.htmlLocales) ? ctx.htmlLocales.length : 0,
    issues: [reason, ...(Array.isArray(buildWarnings) ? buildWarnings : [])].filter(Boolean),
    buildWarnings: Array.isArray(buildWarnings) ? buildWarnings : [],
  };
  if (state.srcCtx === ctx) renderLocalePreflightControls(ctx);
}

function renderLocalePreflightControls(ctx = state.srcCtx) {
  if (!ctx) return;
  const report = ctx.localePreflight || { state: 'idle', checked: 0, total: 0, issues: [] };
  const status = report.state || 'idle';
  if (r.compiledPreflightBtn) {
    r.compiledPreflightBtn.disabled = status === 'checking' || Boolean(ctx.htmlEditMode || ctx.htmlOperation);
    r.compiledPreflightBtn.textContent = status === 'checking' ? 'Проверяю выпуск…' : 'Проверить к выпуску';
    r.compiledPreflightBtn.title = ctx.htmlEditMode || ctx.htmlOperation
      ? 'Сначала завершите сохранение/отмену ручного HTML'
      : 'Строго пересобрать и проверить все локали: плейсхолдеры и лимит compact HTML < 102 KiB';
  }
  if (!r.compiledPreflightStatus) return;
  r.compiledPreflightStatus.dataset.state = status;
  if (status === 'checking') {
    r.compiledPreflightStatus.textContent = `Проверяю 0/${report.total || 0}`;
  } else if (status === 'ready') {
    const largest = report.releaseWeight?.largest?.htmlKib;
    r.compiledPreflightStatus.textContent = `✓ ${report.ready}/${report.total} готовы${Number.isFinite(largest) ? ` · макс. ${largest.toFixed(1)} KiB` : ''}`;
  } else if (status === 'error') {
    const problems = Number(report.failed || 0) + Number(report.unresolved || 0) + Number(report.overweight || 0);
    r.compiledPreflightStatus.textContent = `⚠ ${problems} проблем · ${report.checked}/${report.total}`;
  } else if (status === 'warning') {
    const warnings = Number(report.detached || 0) + (report.buildWarnings?.length || 0);
    r.compiledPreflightStatus.textContent = `⚠ Проверено ${report.checked}/${report.total}${warnings ? ` · ${warnings} предупрежд.` : ''}`;
  } else if (status === 'stale') {
    // Раньше здесь висело «Нужно проверить заново» — требование без повода:
    // проверка к выпуску нужна перед выпуском, а не после каждой правки.
    // Оставляем нейтральную подпись у самой кнопки.
    r.compiledPreflightStatus.textContent = '';
  } else {
    r.compiledPreflightStatus.textContent = 'Не проверено';
  }
  r.compiledPreflightStatus.title = (report.issues || []).join('\n') || 'Release-preflight всех локалей ещё не запускался';
}

async function requestReleasePreflightBuild(ctx) {
  const response = await fetch('/api/wb/build-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      noadapt: isNoadaptOn(),
      brand: ctx.brand,
      mail: ctx.mail,
      namespaces: buildNamespacesForContext(ctx),
      releasePreflight: true,
    }),
  });
  let data = null;
  try { data = await response.json(); } catch { /* handled below */ }
  if (!response.ok || !data?.ok) {
    const error = new Error(data?.error || `Release-preflight failed (HTTP ${response.status})`);
    error.code = data?.code || '';
    error.releasePreflight = data?.releasePreflight || null;
    throw error;
  }
  return data;
}

async function runAllLocalePreflight(ctx = state.srcCtx) {
  if (!ctx) return null;
  if (ctx.htmlEditMode || ctx.htmlOperation) {
    toast('Сначала завершите сохранение или отмените ручной HTML-черновик', 'warning', 3200);
    return null;
  }
  if (ctx.buildState === 'error') {
    const report = summarizeAllLocalePreflight([{
      locale: 'build',
      error: ctx.lastBuildError || 'последняя Pug/Stylus-сборка завершилась ошибкой',
    }], ctx.lastBuildWarnings || []);
    ctx.localePreflight = report;
    renderLocalePreflightControls(ctx);
    toast('Preflight остановлен: сначала исправьте ошибку сборки', 'error', 4200);
    return createReleasePreflightResult(report);
  }
  if (ctx.modified || ctx.buildState === 'queued') {
    toast('Сначала сохраняю и собираю актуальный Pug/Stylus…', 'info', 2200);
    const built = await rebuildCurrentSourceFromUi();
    if (!built || state.srcCtx !== ctx) return null;
  } else if (ctx.buildState === 'building' && _sourceBuildPromise) {
    const built = await _sourceBuildPromise;
    if (!built || state.srcCtx !== ctx) return null;
  }

  ctx.localePreflight = {
    state: 'checking',
    checked: 0,
    total: Array.isArray(ctx.htmlLocales) ? ctx.htmlLocales.length : 0,
    issues: [],
    buildWarnings: [],
  };
  renderLocalePreflightControls(ctx);

  let releaseBuild;
  try {
    releaseBuild = await requestReleasePreflightBuild(ctx);
    if (state.srcCtx !== ctx) return null;
    ctx.lastBuildWarnings = Array.isArray(releaseBuild.buildWarnings) ? releaseBuild.buildWarnings : [];
  } catch (error) {
    const releaseWeight = error.releasePreflight || null;
    const report = summarizeAllLocalePreflight([{
      locale: 'release',
      error: error.message || 'строгая финальная сборка завершилась ошибкой',
    }], [], releaseWeight);
    report.code = error.code || '';
    ctx.localePreflight = report;
    renderLocalePreflightControls(ctx);
    toast('Выпуск заблокирован: ' + error.message, 'error', 7000);
    return createReleasePreflightResult(report);
  }

  let workspace;
  try {
    workspace = await refreshCodeWorkspace(ctx);
  } catch (error) {
    const report = summarizeAllLocalePreflight([{ locale: 'workspace', error: error.message }]);
    ctx.localePreflight = report;
    renderLocalePreflightControls(ctx);
    toast('Preflight локалей не запущен: ' + error.message, 'error');
    return createReleasePreflightResult(report);
  }
  const localeItems = Array.isArray(workspace?.locales) ? workspace.locales : [];
  if (!localeItems.length) {
    const report = summarizeAllLocalePreflight([{ locale: 'HTML', error: 'нет собранных локалей' }]);
    ctx.localePreflight = report;
    renderLocalePreflightControls(ctx);
    toast('Нет собранных HTML-локалей', 'warning');
    return createReleasePreflightResult(report);
  }

  ctx.localePreflight = {
    state: 'checking',
    checked: 0,
    total: localeItems.length,
    issues: [],
    buildWarnings: ctx.lastBuildWarnings || [],
    releaseWeight: releaseBuild.releasePreflight || null,
  };
  renderLocalePreflightControls(ctx);
  const releaseSamplesByLocale = new Map(
    (Array.isArray(releaseBuild.releasePreflight?.samples)
      ? releaseBuild.releasePreflight.samples
      : [])
      .map(sample => [String(sample?.locale || '').toLowerCase(), sample]),
  );
  const queue = [...localeItems];
  const results = [];
  const snapshotEntries = [];
  let checked = 0;
  const worker = async () => {
    while (queue.length) {
      const item = queue.shift();
      if (!item || state.srcCtx !== ctx) return;
      try {
        const res = await fetch(`/api/wb/code-html?brand=${encodeURIComponent(ctx.brand)}&mail=${encodeURIComponent(ctx.mail)}&locale=${encodeURIComponent(item.code)}`);
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || 'HTML не найден');
        if (typeof data.html !== 'string') {
          throw new Error('Сервер вернул некорректный HTML release-снимка');
        }
        const expectedSnapshot = releaseSamplesByLocale.get(String(item.code || '').toLowerCase());
        const expectedHash = String(expectedSnapshot?.htmlHash || '').toLowerCase();
        const responseHash = String(data.htmlHash || '').toLowerCase();
        const fetchedBytesHash = await htmlSha256(data.html);
        if (
          !expectedHash
          || !responseHash
          || expectedHash !== responseHash
          || expectedHash !== fetchedBytesHash
        ) {
          throw new Error(
            'HTML изменился после строгой проверки веса. Повторите release-preflight перед экспортом.',
          );
        }
        snapshotEntries.push({
          locale: item.code,
          html: data.html,
          htmlHash: fetchedBytesHash,
        });
        rememberCompiledHtml(ctx, data);
        const localization = data.localization || {};
        const unresolvedCount = localization.expectedRaw === true
          ? 0
          : Number(localization.unresolvedCount || 0);
        results.push({
          locale: item.code,
          unresolvedCount,
          detached: Boolean(data.detached || item.detached),
          hasCompiled: item.hasCompiled !== false,
        });
      } catch (error) {
        results.push({
          locale: item.code,
          error: error.message || 'Не удалось открыть HTML',
          detached: Boolean(item.detached),
          hasCompiled: item.hasCompiled !== false,
        });
      } finally {
        checked += 1;
        if (state.srcCtx === ctx && ctx.localePreflight?.state === 'checking') {
          ctx.localePreflight.checked = checked;
          if (r.compiledPreflightStatus) {
            r.compiledPreflightStatus.textContent = `Проверяю ${checked}/${localeItems.length}`;
          }
        }
      }
    }
  };
  const workerCount = Math.min(4, localeItems.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  if (state.srcCtx !== ctx) return null;
  const report = summarizeAllLocalePreflight(
    results,
    ctx.localePreflight?.buildWarnings || [],
    ctx.localePreflight?.releaseWeight || null,
  );
  let releaseReady;
  try {
    releaseReady = createReleasePreflightResult(report, snapshotEntries);
  } catch (error) {
    const snapshotReport = summarizeAllLocalePreflight([
      ...results,
      { locale: 'snapshot', error: error.message || 'Не удалось зафиксировать HTML release-снимок' },
    ], report.buildWarnings || [], report.releaseWeight || null);
    ctx.localePreflight = snapshotReport;
    renderLocalePreflightControls(ctx);
    toast('Экспорт заблокирован: ' + error.message, 'error', 5200);
    return createReleasePreflightResult(snapshotReport);
  }
  ctx.localePreflight = report;
  renderCompiledLocaleControls();
  if (report.state === 'ready') {
    toast(`✓ Все HTML-локали готовы: ${report.ready}/${report.total}`, 'success', 3200);
  } else {
    toast(`Preflight: ${report.issues.length} предупреждений/ошибок. Наведи на статус для деталей.`, report.state === 'error' ? 'error' : 'warning', 5200);
  }
  return releaseReady;
}

function htmlUtf8Bytes(html) {
  return new TextEncoder().encode(String(html || '')).byteLength;
}

async function htmlSha256(html) {
  const digest = await globalThis.crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(String(html || '')),
  );
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

async function ensureHtmlReleaseReady(ctx = state.srcCtx, standaloneHtml = '') {
  if (ctx) {
    const releaseReady = await runAllLocalePreflight(ctx);
    const report = releaseReady?.report || null;
    if (!report || report.state === 'error') {
      if (report) toast('Экспорт отменён: исправьте ошибки release-проверки', 'error', 5200);
      return null;
    }
    const snapshotCount = Object.keys(releaseReady.snapshotByLocale || {}).length;
    if (snapshotCount !== Number(report.total || 0)) {
      toast('Экспорт отменён: release-снимок содержит не все локали', 'error', 5200);
      return null;
    }
    return releaseReady;
  }
  const htmlBytes = htmlUtf8Bytes(standaloneHtml);
  if (htmlBytes >= EMAIL_CLIP_LIMIT_BYTES) {
    toast(
      `Экспорт отменён: HTML ${(htmlBytes / 1024).toFixed(1)} KiB, нужен размер меньше 102.0 KiB`,
      'error',
      7000,
    );
    return null;
  }
  // Standalone HTML has no server locale workspace. Keep the exact checked
  // bytes in the same immutable shape so export handlers never re-read an
  // editor/display buffer after the size gate.
  let standaloneHash;
  try {
    standaloneHash = await htmlSha256(standaloneHtml);
  } catch {
    toast('Экспорт отменён: браузер не смог зафиксировать SHA-256 снимок HTML', 'error', 5200);
    return null;
  }
  const report = Object.freeze({
    state: 'ready',
    checked: 1,
    total: 1,
    ready: 1,
    issues: [],
    checkedAt: Date.now(),
  });
  return createReleasePreflightResult(report, [{
    locale: HTML_BASE_LOCALE,
    html: String(standaloneHtml || ''),
    htmlHash: standaloneHash,
  }]);
}

function renderCompiledLocaleControls() {
  const ctx = state.srcCtx;
  if (!ctx) return;
  const locale = ctx.activeHtmlLocale || HTML_BASE_LOCALE;
  const meta = getActiveHtmlLocaleMeta(ctx) || { code: locale, label: locale, detached: Boolean(ctx.compiledHtmlDetached) };
  const editing = Boolean(ctx.htmlEditMode);

  if (r.compiledLocaleSelect) {
    const selected = r.compiledLocaleSelect.value;
    r.compiledLocaleSelect.innerHTML = '';
    const localeItems = [...(ctx.htmlLocales || [])];
    if (locale && !localeItems.some(item => item.code === locale)) {
      localeItems.unshift({ code: locale, label: locale === HTML_BASE_LOCALE ? 'Original' : locale.toUpperCase(), pending: true });
    }
    for (const item of localeItems) {
      const option = document.createElement('option');
      option.value = item.code;
      const suffix = item.detached
        ? ' · ручная'
        : (item.ready === false
          ? ` · ⚠ без текста${item.localization?.unresolvedCount ? ` (${item.localization.unresolvedCount})` : ''}`
          : (item.pending ? ' · сборка…' : ''));
      option.textContent = `${item.label || item.code}${suffix}`;
      r.compiledLocaleSelect.appendChild(option);
    }
    r.compiledLocaleSelect.value = locale || selected;
    r.compiledLocaleSelect.disabled = editing;
  }

  if (r.compiledLocaleStatus) {
    const detached = Boolean(meta.detached || ctx.compiledHtmlDetached);
    const unresolvedCount = Number(ctx.localization?.unresolvedCount ?? meta.localization?.unresolvedCount ?? 0);
    const unresolved = !detached && (meta.ready === false || unresolvedCount > 0);
    r.compiledLocaleStatus.dataset.state = editing ? 'editing' : (detached ? 'detached' : (unresolved ? 'unresolved' : 'linked'));
    // Слова «отвязать / привязать» человеку ничего не объясняют: он пришёл
    // править текст. Показываем состояние делом — правится эта локаль или
    // собирается из Pug.
    r.compiledLocaleStatus.textContent = editing
      ? (ctx.htmlDirty ? 'Сохраняю…' : 'Сохранено')
      : (detached
        ? 'Своя версия'
        : (unresolved ? `Не готова${unresolvedCount ? ` · ${unresolvedCount} без текста` : ''}` : 'Из Pug'));
  }

  const label = r.compiledViewBanner?.querySelector('.compiled-view-label');
  if (label) {
    const shown = meta.label || locale;
    const baseLabel = editing
      ? `HTML · ${shown} · правится`
      : (meta.detached ? `HTML · ${shown} · своя версия` : `HTML · ${shown} · собран из Pug`);
    const refreshing = !editing && (ctx.buildState === 'queued' || ctx.buildState === 'building');
    label.textContent = baseLabel + (refreshing ? ' · обновляется…' : '');
  }

  // Панель над кодом сведена к минимуму: статус правки и одна кнопка «</> Pug».
  //
  // Всё остальное было перегрузом ради перегруза:
  //   • выпадашка «Локаль» дублировала полосу локалей Original/EN/AR сверху;
  //   • «Проверить к выпуску» и его статус — операция перед выпуском, а не
  //     то, что нужно видеть на каждой правке текста;
  //   • «Сохранить» и «Отменить» потеряли смысл, когда появился автосейв;
  //   • отдельная кнопка «разрешить правку» исчезла ещё раньше — HTML и так правится.
  // Элементы остались в разметке (скрытыми), поэтому вернуть любой из них —
  // одна строка, и обработчики не осиротели.
  r.compiledViewEditHtmlBtn?.classList.add('hidden');
  if (r.compiledViewEditHtmlBtn) r.compiledViewEditHtmlBtn.disabled = true;
  r.compiledViewSaveHtmlBtn?.classList.add('hidden');
  r.compiledViewCancelHtmlBtn?.classList.add('hidden');
  r.compiledLocaleSelect?.closest('.compiled-locale-picker')?.classList.add('hidden');
  r.compiledPreflightBtn?.classList.add('hidden');
  r.compiledPreflightStatus?.classList.add('hidden');
  // Показываем всегда, когда локаль отвязана: это единственный способ
  // вернуть её под Pug, а режим правки теперь включён постоянно.
  r.compiledViewResetHtmlBtn?.classList.toggle('hidden', !meta.detached);
  if (r.compiledViewSaveHtmlBtn) r.compiledViewSaveHtmlBtn.disabled = !ctx.htmlDirty;
  if (r.compiledViewResetHtmlBtn) {
    r.compiledViewResetHtmlBtn.disabled = meta.detached && meta.hasCompiled === false;
    r.compiledViewResetHtmlBtn.title = meta.detached && meta.hasCompiled === false
      ? 'Для этой локали нет Pug-сборки. Сначала добавьте/соберите локаль — ручная версия сохранена.'
      : 'Удалить ручную версию и снова взять эту локаль из Pug-сборки';
  }
  if (r.minifyBtn) r.minifyBtn.disabled = editing;
  // Открыли локаль — она сразу редактируемая. Иначе человек снова упирается в
  // read-only без единого сообщения, ради чего всё это и переделывалось.
  if (!editing && ctx.viewingCompiledHtml && ctx.compiledHtml && !ctx.htmlOperation) {
    setTimeout(() => enterHtmlEditMode(ctx, { confirmDetach: false, silent: true }), 0);
  }
  updateCompiledLocalizationStatus(ctx);
  renderLocalePreflightControls(ctx);
}

function applyCompiledHtmlToEditor(ctx, payload, minified = false) {
  const effective = useCompiledHtml(ctx, payload);
  const rawHtml = String(effective.html || '');
  // Чей HTML сейчас в редакторе. activeHtmlLocale при переключении меняется
  // сразу, а текст новой локали приходит позже — сохранять по нему нельзя.
  ctx.editorHtmlLocale = effective.locale || ctx.activeHtmlLocale || HTML_BASE_LOCALE;
  ctx.editorCompiledHtml = rawHtml;
  ctx.htmlEditMode = false;
  ctx.htmlDirty = false;
  ctx.viewingCompiledHtml = true;
  state.activeFileId = null;
  _compiledViewMinified = minified;
  _compiledHtmlSnapshot = rawHtml;

  _suppressSrcModified = true;
  cm?.setOption('mode', 'htmlmixed');
  cm?.setValue(minified ? minifyHtml(rawHtml) : prettyHtml(rawHtml));
  cm?.setOption('readOnly', true);
  ctx.htmlRevisionValue = cm?.getValue() || rawHtml;
  setTimeout(() => { _suppressSrcModified = false; }, 0);

  state.editorType = 'html';
  document.querySelectorAll('.etype-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.etype === 'html')
  );
  r.saveSourceBtn?.classList.add('hidden');
  r.convertBtn?.classList.add('hidden');
  r.minifyBtn?.classList.remove('hidden');
  if (r.minifyBtn) {
    r.minifyBtn.disabled = false;
    r.minifyBtn.textContent = minified ? 'Развернуть' : 'Минифицировать';
    r.minifyBtn.title = 'Минифицировать выбранную HTML-локаль';
  }
  r.compiledViewBanner?.classList.remove('hidden');
  if (r.previewLocaleLabel) {
    r.previewLocaleLabel.textContent = ctx.activeHtmlLocale === HTML_BASE_LOCALE
      ? 'Original'
      : String(ctx.activeHtmlLocale || '').toUpperCase();
  }
  r.previewRtlBadge?.classList.toggle('hidden', !isRtlLocale(ctx.activeHtmlLocale));
  setActiveLocaleUi(ctx.activeHtmlLocale === HTML_BASE_LOCALE ? 'original' : ctx.activeHtmlLocale);
  renderCompiledLocaleControls();
  updateCompiledLocalizationStatus(ctx, { notify: true });
  renderSrcFileTabs();
  updatePreview();
}

async function showCompiledHtml(minified = false, locale = null, options = {}) {
  const ctx = state.srcCtx;
  if (!ctx) return;
  // Never replace an unsaved source editor with compiled HTML. Persist and
  // rebuild the active Pug/Stylus first, while cm still contains source text.
  if (!ctx.viewingCompiledHtml && ctx.modified && ctx.activeFile) {
    try {
      // Switching to HTML is the one place where the current source revision
      // must already be compiled. A normal save itself stays instant and lets
      // this build continue in the background.
      await saveCurrentSourceFile(null, { awaitBuild: true });
    } catch (error) {
      toast('Не удалось подготовить HTML: ' + error.message, 'error');
      return;
    }
  }
  if (!options.force && !confirmDiscardHtmlDraft()) {
    renderCompiledLocaleControls();
    return;
  }

  try {
    if (!ctx.htmlLocales?.length) await refreshCodeWorkspace(ctx);
    if (!ctx.htmlLocales?.length) {
      toast('Собираю HTML-локали из Pug…', 'info', 1500);
      await rebuildSourceEmail({ keepSourceView: true });
      await refreshCodeWorkspace(ctx);
    }
    const requestedLocale = locale || ctx.activeHtmlLocale || ctx.htmlLocales?.[0]?.code || HTML_BASE_LOCALE;
    const lastSuccessful = ctx.compiledHtmlByLocale?.[requestedLocale] || null;
    const canShowLastSuccessful = (ctx.buildState === 'queued' || ctx.buildState === 'building') &&
      Boolean(lastSuccessful);
    if (canShowLastSuccessful) {
      applyCompiledHtmlToEditor(ctx, lastSuccessful, minified);
      toast('Открыт последний успешный HTML · новая сборка идёт в фоне', 'info', 3000);
      return;
    }
    // Reserve the selected locale before the network round-trip. A background
    // build finishing now will then refresh the same locale instead of racing
    // this request and snapping the UI back to the previous one.
    ctx.activeHtmlLocale = requestedLocale;
    renderCompiledLocaleControls();
    const requestId = ++_compiledHtmlRequest;
    // Метаданные локалей уже знают, у какой есть собранный HTML. Спрашивать
    // сервер о заведомо отсутствующей локали — значит гарантированно получить
    // 404 красной строкой в консоли ещё до того, как мы её соберём.
    const knownMeta = (ctx.htmlLocales || []).find(item => item.code === requestedLocale);
    if (knownMeta && knownMeta.hasCompiled === false && !knownMeta.detached && !options.retriedAfterBuild) {
      const label = requestedLocale === HTML_BASE_LOCALE ? 'Original' : requestedLocale.toUpperCase();
      toast(`Локаль ${label} ещё не собрана — собираю…`, 'info', 2500);
      const built = await rebuildSourceEmail({ keepSourceView: true, background: true });
      if (state.srcCtx !== ctx) return;
      if (built) {
        await showCompiledHtml(minified, requestedLocale, { ...options, retriedAfterBuild: true });
        return;
      }
      toast(`Локаль ${label} пока не собрана: добавьте для неё тексты и нажмите пересборку`, 'warning', 4500);
      return;
    }
    const res = await fetch(`/api/wb/code-html?brand=${encodeURIComponent(ctx.brand)}&mail=${encodeURIComponent(ctx.mail)}&locale=${encodeURIComponent(requestedLocale)}`);
    const data = await res.json();
    if (!res.ok || !data.ok) {
      // Локаль ещё не собиралась — это нормальное состояние нового письма, а
      // не поломка. Раньше отсюда прилетало красное «Compiled locale not
      // found», человек видел ошибку на пустом месте и терял нить.
      const notBuilt = res.status === 404 || /not found|не найден/i.test(String(data?.error || ''));
      const label = requestedLocale === HTML_BASE_LOCALE ? 'Original' : requestedLocale.toUpperCase();
      if (notBuilt && !options.retriedAfterBuild) {
        toast(`Локаль ${label} ещё не собрана — собираю…`, 'info', 2500);
        const built = await rebuildSourceEmail({ keepSourceView: true, background: true });
        if (state.srcCtx !== ctx) return;
        if (built) {
          await showCompiledHtml(minified, requestedLocale, { ...options, retriedAfterBuild: true });
          return;
        }
      }
      if (notBuilt) {
        toast(`Локаль ${label} пока не собрана: добавьте для неё тексты и нажмите пересборку`, 'warning', 4500);
        return;
      }
      throw new Error(data.error || 'HTML-локаль не найдена');
    }
    if (requestId !== _compiledHtmlRequest || state.srcCtx !== ctx) return;
    applyCompiledHtmlToEditor(ctx, data, minified);
  } catch (error) {
    toast('Ошибка HTML-локали: ' + error.message, 'error');
  }
}

// Format / Minify toggle
r.minifyBtn?.addEventListener('click', () => {
  if (state.srcCtx) {
    // Compiled HTML mode — toggle minify on the compiled html
    showCompiledHtml(!_compiledViewMinified);
  } else {
    // Plain HTML file — cycle: Format → Minify → Format
    const current = cm?.getValue() || '';
    const label = r.minifyBtn?.textContent?.trim();
    if (label === 'Форматировать' || label === 'Развернуть') {
      // → Prettify
      _compiledViewMinified = false;
      if (r.minifyBtn) r.minifyBtn.textContent = 'Минифицировать';
      const pretty = prettyHtml(current);
      _suppressSrcModified = true;
      cm?.setValue(pretty);
      setTimeout(() => { _suppressSrcModified = false; }, 0);
    } else {
      // → Minify
      _compiledViewMinified = true;
      if (r.minifyBtn) r.minifyBtn.textContent = 'Развернуть';
      const minified = minifyHtml(current);
      _suppressSrcModified = true;
      cm?.setValue(minified);
      setTimeout(() => { _suppressSrcModified = false; }, 0);
    }
  }
});

// "Back to source" button in compiled view banner
r.compiledViewBackBtn?.addEventListener('click', () => {
  const ctx = state.srcCtx;
  if (!ctx) return;
  if (!confirmDiscardHtmlDraft()) return;
  const srcFile = ctx.activeFile ||
    ctx.files?.find(f => /templates\/blocks\/header\.(?:pug|jade)$/.test(f.path))?.path ||
    ctx.files?.find(f => f.ext === 'pug' || f.ext === 'jade')?.path ||
    ctx.files?.[0]?.path;
  if (srcFile) {
    ctx.htmlEditMode = false;
    ctx.htmlDirty = false;
    loadSourceFile(srcFile, { force: true });
  }
});

// Editing HTML creates an explicit, per-locale override. Pug remains the source
// of truth for every linked locale and can restore an override at any time.
/**
 * Включить правку скомпилированного HTML.
 *
 * Вынесено из обработчика кнопки, потому что тем же путём теперь идёт переход
 * из конструктора: менеджер приходит править ТЕКСТЫ, и HTML должен открываться
 * сразу редактируемым. Раньше вкладка открывалась read-only без единого
 * сообщения — со стороны это выглядело как «ничего не работает, не меняется».
 *
 * @param {boolean} confirmDetach — спрашивать ли про отвязку локали от Pug.
 *   Кнопка спрашивает (человек мог зайти посмотреть), автопереход — нет.
 */
function enterHtmlEditMode(ctx = state.srcCtx, { confirmDetach = true, silent = false } = {}) {
  if (!ctx?.viewingCompiledHtml || !ctx.compiledHtml) return false;
  const meta = getActiveHtmlLocaleMeta(ctx);
  const locale = ctx.activeHtmlLocale || HTML_BASE_LOCALE;
  const localeLabel = locale === HTML_BASE_LOCALE ? 'Original' : locale.toUpperCase();
  if (confirmDetach && !meta?.detached && !confirm(
    `${localeLabel} сейчас связана с Pug.\n\n` +
    'После сохранения появится отдельный HTML override только для этой локали. ' +
    'Следующие изменения Pug её не перезапишут, пока вы не нажмёте «Удалить override · вернуть Pug».\n\n' +
    'Отвязать и начать редактирование HTML?'
  )) return false;
  _compiledHtmlSnapshot = cm?.getValue() || ctx.compiledHtml || '';
  ctx.htmlEditMode = true;
  ctx.htmlDirty = false;
  ctx.htmlRevisionValue = _compiledHtmlSnapshot;
  cm?.setOption('readOnly', false);
  try { cm?.refresh(); } catch {}
  renderCompiledLocaleControls();
  cm?.focus();
  if (!silent) toast('Правки сохранятся только для этой HTML-локали', 'info', 2400);
  return true;
}

r.compiledViewEditHtmlBtn?.addEventListener('click', () => {
  const ctx = state.srcCtx;
  if (!ctx?.viewingCompiledHtml || !ctx.compiledHtml) {
    toast('Сначала откройте HTML нужной локали', 'warning');
    return;
  }
  enterHtmlEditMode(ctx, { confirmDetach: true });
});

/**
 * @param {boolean} [options.keepEditing] — сохранить, НЕ трогая редактор.
 *   Ручное сохранение может позволить себе перезалить буфер отформатированным
 *   ответом сервера. Автосохранение — нет: оно срабатывает через 800 мс после
 *   нажатия клавиши, и подмена содержимого выбросила бы курсор в начало файла
 *   прямо посреди набора текста. Поэтому автосейв только фиксирует, что буфер
 *   и сохранённая версия совпали.
 */
/**
 * Правка Original — это правка ИСТОЧНИКА, а не одной локали.
 *
 * Поставил плейсхолдер в Original → он уезжает в Pug → пересборка → каждая
 * локаль подтянула СВОЙ перевод. Именно так работает локализация проекта, и
 * именно этого ждёт человек. Сохранять Original как HTML-override нельзя: тогда
 * правка запирается внутри одной локали, а остальные собираются из нетронутого
 * Pug — «приходится в каждой локали подставлять руками».
 *
 * Переносится только текст; разметку и стили правят в Pug/Stylus.
 */
async function syncOriginalTextToPug(ctx = state.srcCtx) {
  if (!ctx || !cm) return false;
  const after = stripPreviewArtifacts(cm.getValue());
  const before = editorBaseHtml(ctx);
  if (!after.trim() || !before.trim()) return false;
  try {
    const res = await fetch('/api/wb/sync-original-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ brand: ctx.brand, mail: ctx.mail, before, after }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Не удалось перенести текст в Pug');

    if (data.skipped?.length) {
      const first = data.skipped[0];
      toast(`Не перенёс «${String(first.from).slice(0, 40)}»: ${first.reason}`, 'warning', 6000);
    }
    if (!data.changed) {
      if (!data.skipped?.length) toast('В Original нечего переносить — текст не менялся', 'info', 2500);
      return false;
    }

    ctx.htmlDirty = false;
    toast(`Перенёс в Pug: ${data.applied.length} · пересобираю все локали…`, 'info', 3000);
    ctx.syncingOriginalText = true;
    let built;
    try { built = await rebuildSourceEmail({ keepSourceView: true, background: true }); }
    finally { ctx.syncingOriginalText = false; }
    if (state.srcCtx !== ctx) return true;
    if (built === false) {
      // Pug уже сохранён, но HTML не собрался. Перезагрузить сейчас — значит
      // показать СТАРУЮ сборку поверх правок человека («тексты затираются»).
      toast(`Текст в Pug сохранён, но сборка упала: ${ctx.lastBuildError || 'см. сообщение выше'}. HTML не перезагружаю, правки на экране целы`, 'error', 9000);
      return true;
    }
    await refreshCodeWorkspace(ctx);
    await showCompiledHtml(false, ctx.activeHtmlLocale || HTML_BASE_LOCALE, { force: true });
    toast('Готово: текст в Pug, локали пересобраны', 'success', 3000);
    return true;
  } catch (error) {
    toast('Перенос текста в Pug: ' + error.message, 'error');
    return false;
  }
}

function sameLocaleCode(a, b) {
  const norm = value => String(value || '').toLowerCase().replace(/_/g, '-');
  return norm(a) === norm(b);
}

/**
 * Правка текста в HTML локали (EN, ES…) → в TXT этой локали.
 *
 * Раньше такая правка молча сохранялась ручной версией (override): локаль
 * навсегда отвязывалась от Pug и TXT, и следующие плейсхолдеры, переводы и
 * сборки до неё уже не доходили — «не применяется», «откатывается». Теперь
 * изменённый текст ищется в TXT этой локали; нашёлся ровно в одном блоке —
 * правим блок и пересобираем, локаль остаётся связанной.
 *
 * @returns 'synced' | 'unchanged' | { reason }
 */
async function syncLocaleTextToTxt(ctx = state.srcCtx) {
  const api = window.RetkitLocaleTextSync;
  if (!api || !ctx || !cm) return { reason: 'модуль синхронизации не загрузился' };
  const locale = editorHtmlLocale(ctx);
  const localeMeta = (ctx.htmlLocales || []).find(item => item.code === locale);
  if (localeMeta?.detached || (locale === ctx.activeHtmlLocale && ctx.compiledHtmlDetached)) {
    return { reason: 'у локали уже ручная версия', detached: true };
  }
  const afterRaw = cm.getValue();
  const after = stripPreviewArtifacts(afterRaw);
  const before = editorBaseHtml(ctx);
  if (!before.trim() || !after.trim()) return { reason: 'нет собранного HTML для сравнения' };
  const sources = [];
  for (const ns of userNamespaces(state.namespaces)) {
    const key = Object.keys(ns.locales || {}).find(code => sameLocaleCode(code, locale));
    if (key && Array.isArray(ns.locales[key])) sources.push({ ns: ns.name, key, blocks: ns.locales[key] });
  }
  if (!sources.length) return { reason: `у ${locale.toUpperCase()} нет TXT в namespace` };
  const plan = api.planLocaleTextSync({ beforeHtml: before, afterHtml: after, sources });
  if (!plan.ok) return { reason: plan.reason };
  if (!plan.updates.length) {
    ctx.htmlDirty = false;
    return 'unchanged';
  }
  for (const update of plan.updates) {
    const ns = state.namespaces.find(item => item.name === update.ns);
    if (!ns?.locales?.[update.key]) continue;
    ns.locales[update.key][update.index] = update.after;
    syncLocaleRawFromBlocks(ns, update.key);
  }
  persistNamespaceScope(ctx.brand, ctx.mail, state.namespaces);
  try { renderLocalesBar(); } catch { /* панель локалей перерисуется сама */ }
  ctx.htmlDirty = false;
  // Буфер, который уже совпадает с новым TXT: после сборки его можно спокойно
  // заменить собранным HTML — это не «черновик», правки в нём уже в TXT.
  ctx.txtSyncedBuffer = afterRaw;
  const where = plan.updates.map(update => `${update.ns}.block_${PH_NUM(update.index)}`).join(', ');
  toast(`✓ Текст записан в TXT ${locale.toUpperCase()} (${where}) · пересобираю`, 'success', 2600);
  await performSourceEmailBuild(ctx);
  return 'synced';
}

async function saveLocaleHtmlEdit(ctx = state.srcCtx, options = {}) {
  if (!ctx || !cm) return null;
  const locale = editorHtmlLocale(ctx);
  // Снимок берём СИНХРОННО, до первого await: при переключении локали
  // activeHtmlLocale меняется сразу, а редактор ещё держит старый текст.
  // Без снимка правка EN сохранялась как ручная версия ES — «летаю по
  // локалям, и что-то откатывается».
  const captured = { locale, rawBuffer: cm.getValue(), compiled: editorBaseHtml(ctx) };
  const result = await syncLocaleTextToTxt(ctx);
  if (result === 'synced' || result === 'unchanged') return result;
  // Пока человек печатает тег или атрибут, вёрстка временно «не та». Не
  // отвязываем локаль на полуслове: ручную версию делаем только по кнопке
  // «Сохранить локаль» или если она уже ручная.
  if (!options.explicit && !result?.detached) {
    if (!ctx._lastTxtSyncReason || ctx._lastTxtSyncReason !== result?.reason) {
      toast(`Правка ${locale.toUpperCase()} не ушла в TXT: ${result?.reason || 'не распознана'}. Чтобы сохранить как ручную версию локали — «Сохранить локаль»`, 'warning', 6000);
    }
    ctx._lastTxtSyncReason = result?.reason || '';
    return null;
  }
  ctx._lastTxtSyncReason = '';
  if (!result?.detached) {
    toast(`${locale.toUpperCase()} сохранена ручной версией: ${result?.reason}. Pug и TXT её больше не обновляют — вернуть сборку: ↻`, 'warning', 7000);
  }
  return saveDetachedHtmlRevisions(ctx, { keepEditing: true, captured });
}

async function saveDetachedHtmlRevisions(ctx = state.srcCtx, options = {}) {
  const captured = options.captured || null;
  if (!cm || !ctx) return null;
  if (!captured && (!ctx.htmlEditMode || !ctx.htmlDirty)) return null;
  const capturedContent = captured ? stripPreviewArtifacts(captured.rawBuffer) : null;
  if (captured ? !capturedContent.trim() : !htmlBufferIsSavable()) {
    toast('Пустой HTML не сохраняется. Верните код или нажмите «Собрать заново из Pug»', 'warning', 4000);
    return null;
  }
  // Последний рубеж: не создавать override для локали, в которой ничего не
  // меняли. Отвязанная локаль перестаёт пересобираться из Pug навсегда.
  const hasRealEdits = captured
    ? normalizeHtmlForCompare(capturedContent) !== normalizeHtmlForCompare(captured.compiled || '')
    : htmlBufferHasRealEdits(ctx);
  if (!options.force && !hasRealEdits) {
    if (!captured || ctx.activeHtmlLocale === captured.locale) ctx.htmlDirty = false;
    return null;
  }
  ctx.htmlSaveRequested = true;
  if (ctx.htmlSavePromise) return ctx.htmlSavePromise;

  const operation = (async () => {
    let lastData = null;
    let first = true;
    let pinnedLocale = null;
    while (ctx.htmlSaveRequested && (first ? (captured || ctx.htmlEditMode) : ctx.htmlEditMode)) {
      // Повторные круги — только для той же локали: иначе текст редактора
      // (уже другой локали) уехал бы в эту.
      if (!first && ctx.activeHtmlLocale !== pinnedLocale) break;
      ctx.htmlSaveRequested = false;
      const locale = first && captured ? captured.locale : (ctx.activeHtmlLocale || HTML_BASE_LOCALE);
      const rawBuffer = first && captured ? captured.rawBuffer : cm.getValue();
      pinnedLocale = locale;
      first = false;
      const content = stripPreviewArtifacts(rawBuffer);
      const snapshot = captureEditorRevision(ctx, 'htmlRevision', content);
      ++_compiledHtmlRequest;
      ctx.htmlOperation = 'save';
      if (state.srcCtx === ctx) {
        r.compiledViewSaveHtmlBtn.disabled = true;
        r.compiledViewSaveHtmlBtn.textContent = 'Сохраняю…';
      }

      try {
        const res = await fetch('/api/wb/code-html', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ brand: ctx.brand, mail: ctx.mail, locale, content }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || 'Не удалось сохранить HTML');
        lastData = data;
        ctx.htmlLocales = data.locales || ctx.htmlLocales;
        invalidateLocalePreflight(ctx, `HTML ${locale === HTML_BASE_LOCALE ? 'Original' : locale.toUpperCase()} отвязан от Pug — повторите проверку локалей`);

        const currentContent = state.srcCtx === ctx && ctx.htmlEditMode && ctx.activeHtmlLocale === locale
          ? stripPreviewArtifacts(cm.getValue())
          : null;
        const current = isEditorRevisionCurrent(ctx, 'htmlRevision', currentContent, snapshot);
        if (!current) {
          // The response persisted an older buffer. Keep the editor untouched
          // and immediately save the newer revision instead of clearing dirty.
          rememberCompiledHtml(ctx, data);
          if (state.srcCtx === ctx && ctx.htmlEditMode && ctx.activeHtmlLocale === locale) {
            ctx.htmlDirty = true;
            ctx.htmlSaveRequested = true;
            renderCompiledLocaleControls();
          }
          continue;
        }

        ctx.htmlPersistedRevision = snapshot.revision;
        if (options.keepEditing) {
          // Буфер не трогаем: человек продолжает печатать. Просто помечаем,
          // что сохранённое и набранное совпали.
          rememberCompiledHtml(ctx, data);
          _compiledHtmlSnapshot = rawBuffer;
          ctx.htmlRevisionValue = rawBuffer;
          ctx.htmlDirty = cm.getValue() !== rawBuffer;
          if (state.srcCtx === ctx) renderCompiledLocaleControls();
        } else {
          applyCompiledHtmlToEditor(ctx, data, false);
          toast(`HTML ${data.locale === HTML_BASE_LOCALE ? 'Original' : data.locale.toUpperCase()} сохранён`, 'success', 3000);
        }
      } catch (error) {
        ctx.htmlDirty = true;
        ctx.htmlSaveRequested = false;
        if (state.srcCtx === ctx) toast('Ошибка сохранения HTML: ' + error.message, 'error');
        throw error;
      } finally {
        if (ctx.htmlOperation === 'save') ctx.htmlOperation = null;
      }
    }
    return lastData;
  })();

  ctx.htmlSavePromise = operation;
  try {
    return await operation;
  } finally {
    if (ctx.htmlSavePromise === operation) ctx.htmlSavePromise = null;
    if (state.srcCtx === ctx) {
      r.compiledViewSaveHtmlBtn.disabled = !ctx.htmlDirty || Boolean(ctx.htmlOperation);
      r.compiledViewSaveHtmlBtn.textContent = 'Сохранить локаль';
    }
  }
}

r.compiledViewSaveHtmlBtn?.addEventListener('click', () => {
  const ctx = state.srcCtx;
  if (ctx && isOriginalHtmlLocale(ctx)) { syncOriginalTextToPug(ctx).catch(() => {}); return; }
  saveLocaleHtmlEdit(ctx, { explicit: true }).catch(() => {});
});

r.compiledPreflightBtn?.addEventListener('click', () => {
  runAllLocalePreflight().catch(error => {
    toast('Ошибка preflight локалей: ' + error.message, 'error');
  });
});

r.compiledViewCancelHtmlBtn?.addEventListener('click', () => {
  const ctx = state.srcCtx;
  if (!ctx) return;
  ctx.htmlEditMode = false;
  ctx.htmlDirty = false;
  showCompiledHtml(false, ctx.activeHtmlLocale, { force: true });
});

r.compiledViewResetHtmlBtn?.addEventListener('click', async () => {
  const ctx = state.srcCtx;
  if (!ctx) return;
  if (getActiveHtmlLocaleMeta(ctx)?.hasCompiled === false) {
    toast('Нет Pug-сборки этой локали — ручная версия сохранена', 'warning', 2800);
    return;
  }
  const locale = ctx.activeHtmlLocale || HTML_BASE_LOCALE;
  const label = locale === HTML_BASE_LOCALE ? 'Original' : locale.toUpperCase();
  if (!confirm(`Удалить ручную HTML-версию ${label} и заново взять её из Pug-сборки?`)) return;
  const requestId = ++_compiledHtmlRequest;
  ctx.htmlOperation = 'reset';
  r.compiledViewResetHtmlBtn.disabled = true;
  try {
    const res = await fetch('/api/wb/code-html/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ brand: ctx.brand, mail: ctx.mail, locale }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Не удалось восстановить HTML');
    if (state.srcCtx !== ctx || requestId !== _compiledHtmlRequest) return;
    ctx.htmlLocales = data.locales || ctx.htmlLocales;
    invalidateLocalePreflight(ctx, `${label} снова связан с Pug — повторите проверку локалей`);
    applyCompiledHtmlToEditor(ctx, data, false);
    toast(`${label}: снова связана с Pug`, 'success');
  } catch (error) {
    toast('Ошибка восстановления: ' + error.message, 'error');
  } finally {
    if (ctx.htmlOperation === 'reset') ctx.htmlOperation = null;
    r.compiledViewResetHtmlBtn.disabled = false;
  }
});

r.compiledLocaleSelect?.addEventListener('change', event => {
  const ctx = state.srcCtx;
  if (!ctx) return;
  const next = event.target.value;
  if (!confirmDiscardHtmlDraft()) {
    event.target.value = ctx.activeHtmlLocale || HTML_BASE_LOCALE;
    return;
  }
  setActiveLocaleUi(next === HTML_BASE_LOCALE ? 'original' : next);
  showCompiledHtml(false, next, { force: true });
});

function switchEditorType(type) {
  state.editorType = type;
  document.querySelectorAll('.etype-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.etype === type)
  );
  // Convert button: show only for Pug/Stylus source files
  const isPugOrStylus = type === 'pug' || type === 'stylus';
  r.convertBtn.classList.toggle('hidden', !isPugOrStylus);
  // "Save to base" button: show only when editing plain HTML (no source context)
  const canSaveToBase = type === 'html' && !state.srcCtx && (cm?.getValue() || '').trim().length > 0;
  r.saveToBaseBtn?.classList.toggle('hidden', !canSaveToBase);
  r.convertError.classList.add('hidden');
  r.convertError.textContent = '';

  // Update fullscreen mode chip
  const modeNames = { html: 'HTML', pug: 'Pug', stylus: 'Stylus', css: 'CSS' };
  if (r.fsModeChip) r.fsModeChip.textContent = modeNames[type] || type.toUpperCase();

  // Switch CM mode — both main and fullscreen editors
  function applyMode(instance) {
    if (!instance) return;
    if (type === 'html') {
      const isFs = instance === cmFullscreen;
      instance.setOption('mode', isFs ? 'html-with-ph-fs' : 'html-with-placeholders');
    } else if (type === 'pug') {
      instance.setOption('mode', 'pug');
    } else if (type === 'stylus') {
      instance.setOption('mode', { name: 'css' });
    }
    instance.refresh();
  }
  applyMode(cm);
  applyMode(cmFullscreen);
}

r.convertBtn.addEventListener('click', async () => {
  if (!cm) return;
  const code = cm.getValue();
  const from = state.editorType; // 'pug' or 'stylus'
  if (from === 'html') return;

  r.convertBtn.disabled = true;
  r.convertBtn.textContent = 'Конвертирую...';
  r.convertError.classList.add('hidden');

  try {
    const res = await fetch('/api/wb/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, from }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `Ошибка ${res.status}`);

    // Switch to HTML tab and apply result
    switchEditorType('html');
    cm.setValue(data.result);
    updatePreview();
    saveToLocalStorage();
    toast(`${from === 'pug' ? 'Pug' : 'Stylus'} → HTML конвертировано`, 'success');
  } catch(err) {
    r.convertError.textContent = '⚠ ' + err.message;
    r.convertError.classList.remove('hidden');
  } finally {
    r.convertBtn.disabled = false;
    r.convertBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 14 14" fill="none"><path d="M1 7h10M8 4l3 3-3 3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg> → HTML`;
  }
});

// HTML → Pug decompile (available via dropdown "Convert to Pug")
async function decompileHtmlToPug() {
  if (!cm) return;
  const code = cm.getValue();
  if (!code.trim()) { toast('Редактор пустой', 'warning'); return; }
  r.convertError?.classList.add('hidden');
  try {
    const res = await fetch('/api/wb/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, from: 'html2pug' }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `Ошибка ${res.status}`);
    switchEditorType('pug');
    cm.setValue(data.result);
    toast('HTML → Pug декомпилирован', 'success');
  } catch(err) {
    toast('⚠ ' + err.message, 'error');
  }
}

// ═══════════════════════════════════════════════════════════════
// CODEMIRROR — locale edit modal
// ═══════════════════════════════════════════════════════════════

/**
 * Locale blocks CM mode.
 * Only highlights the bracket/marker characters themselves, not the text inside.
 *
 * State:
 *   depth   — nesting depth of {{ blocks (0 = outside)
 *   boldOn  — whether we're inside @@ ... @@
 *
 * Token classes:
 *   ph-bracket  — {{ and }} (cyan)
 *   ph-at       — @@ (cyan/teal #22d3ee)
 *   ph-invalid  — unmatched } or extra @@ (red)
 */
function buildLocaleBlocksMode() {
  return {
    startState: () => ({ depth: 0, boldOn: false }),
    copyState: s => ({ depth: s.depth, boldOn: s.boldOn }),
    token(stream, st) {
      // Opening {{
      if (stream.match('{{')) {
        st.depth++;
        return 'ph-bracket';
      }
      // Closing }}
      if (stream.match('}}')) {
        if (st.depth > 0) { st.depth--; return 'ph-bracket'; }
        return 'ph-invalid'; // unmatched closing
      }
      // @@ toggle
      if (stream.match('@@')) {
        st.boldOn = !st.boldOn;
        return 'ph-at';
      }
      // Skip one char — no highlight for content between markers
      stream.next();
      return null;
    }
  };
}

function initLocaleCM() {
  if (cmLocale) return;
  CodeMirror.defineMode('locale-blocks', () => buildLocaleBlocksMode());

  cmLocale = CodeMirror.fromTextArea(document.getElementById('localeEditTextarea'), {
    mode: 'locale-blocks',
    theme: state.theme === 'dark' ? 'material-darker' : 'default',
    lineNumbers: true,
    lineWrapping: true,
    indentWithTabs: false,
    tabSize: 2,
    autofocus: false,
    scrollbarStyle: 'native',
    extraKeys: {
      'Escape': closeLocaleEditModal,
      'Cmd-F': ed => openFindBar(ed),
      'Ctrl-F': ed => openFindBar(ed),
      'Cmd-H': ed => openFindBar(ed, { focusReplace: true }),
      'Ctrl-H': ed => openFindBar(ed, { focusReplace: true }),
    },
  });

  cmLocale.on('change', debounce(() => {
    const val = cmLocale.getValue();
    const blocks = parseTextareaBlocks(val);
    updateLocaleEditBadge(state._editNsId, state._editLocale, blocks.length);
    renderLocaleKeyList(state._editNsId, state._editLocale, blocks.length);
    validateTextareaBlocks(val);
  }, 200));
}

// ═══════════════════════════════════════════════════════════════
// FULLSCREEN
// ═══════════════════════════════════════════════════════════════

r.fullscreenBtn.addEventListener('click', openFullscreen);
(function setupToolbarMoreMenu() {
  const btn = document.getElementById('toolbarMoreBtn');
  const menu = document.getElementById('toolbarMoreMenu');
  if (!btn || !menu) return;
  const close = () => { menu.classList.add('hidden'); btn.setAttribute('aria-expanded', 'false'); };
  const open  = () => {
    // Reflect current on/off state of proxied toggles into the menu items.
    menu.querySelectorAll('.more-menu-item').forEach(item => {
      const tgt = document.getElementById(item.dataset.proxy);
      if (tgt && tgt.getAttribute('aria-pressed')) item.setAttribute('aria-pressed', tgt.getAttribute('aria-pressed'));
      // Пункт есть только тогда, когда есть его кнопка; «минифицировать» — только
      // когда кнопка доступна в текущем режиме (на скомпилированном HTML).
      item.hidden = !tgt || (item.dataset.whenAvailable === '1' && tgt.classList.contains('hidden'));
    });
    menu.classList.remove('hidden'); btn.setAttribute('aria-expanded', 'true');
  };
  btn.addEventListener('click', e => {
    e.stopPropagation();
    menu.classList.contains('hidden') ? open() : close();
  });
  menu.addEventListener('click', e => {
    const item = e.target.closest('.more-menu-item');
    if (!item) return;
    const tgt = document.getElementById(item.dataset.proxy);
    if (tgt) tgt.click();   // proxy to the real (hidden) button — keeps all existing handlers
    close();
  });
  document.addEventListener('click', e => {
    if (!menu.classList.contains('hidden') && !e.target.closest('.toolbar-more-wrap')) close();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();

function renderBlocksPalette() {
  const inner = document.getElementById('blocksPaletteInner');
  if (!inner) return;
  inner.innerHTML = '';
  EMAIL_BLOCKS.forEach(b => inner.appendChild(_makeBlockCard(b, 'block-card')));
  loadCatalogBlocks().then(items => {
    if (!items || !items.length) return;
    const sep = document.createElement('div');
    sep.className = 'block-card'; sep.style.cssText = 'opacity:.5;pointer-events:none;min-width:40px;justify-content:center;';
    sep.innerHTML = '<span class="block-card-label">из базы →</span>';
    inner.appendChild(sep);
    items.forEach(b => inner.appendChild(_makeBlockCard(b, 'block-card')));
  });
}
(function setupBlocksPalette() {
  const btn = document.getElementById('blocksPaletteToggle');
  const rail = document.getElementById('blocksPaletteRail');
  if (!btn || !rail) return;
  let rendered = false;
  btn.addEventListener('click', () => {
    const show = rail.classList.contains('hidden');
    rail.classList.toggle('hidden', !show);
    btn.setAttribute('aria-pressed', show ? 'true' : 'false');
    if (show && !rendered) { renderBlocksPalette(); rendered = true; }
  });
})();

/* «🎨 В конструктор» — увести открытое письмо обратно в DnD-конструктор.
   Мини-конструктор (палитра блоков) в правом окне убран: доводка структуры
   письма делается в основном конструкторе, здесь остаётся только код+превью. */
function workbenchConstructorReturnBlockReason(data) {
  if (!data?.studioModelStale) return '';
  return 'Переход отменён: модель конструктора устарела после правок Pug/Stylus. Код остаётся открыт в Workbench. Чтобы вернуться к drag-and-drop без потери правок, создайте копию письма и откройте её в конструкторе.';
}

async function requestConstructorReturn(brand, mail) {
  const response = await fetch('/api/constructor/parse-email?brand=' + encodeURIComponent(brand) + '&mail=' + encodeURIComponent(mail));
  let data = null;
  try { data = await response.json(); } catch { /* handled below */ }
  if (!response.ok || !data?.ok) {
    throw new Error(data?.error || ('HTTP ' + response.status));
  }
  const blockedReason = workbenchConstructorReturnBlockReason(data);
  return { canOpen: !blockedReason, blockedReason };
}

async function navigateBackToConstructor(ctx, btn, { skipConfirm = false } = {}) {
  if (!ctx?.brand || !ctx?.mail) {
    toast('Сначала открой письмо из базы — тогда его можно увести в конструктор.', 'warning', 5000);
    return false;
  }
  if (ctx.modified && !skipConfirm && !confirm('Есть несохранённые правки кода — они не попадут в конструктор.\n\nПерейти без сохранения?')) return false;

  if (btn) btn.disabled = true;
  try {
    const availability = await requestConstructorReturn(ctx.brand, ctx.mail);
    if (!availability.canOpen) {
      toast(availability.blockedReason, 'warning', 9000);
      return false;
    }
    window.location.href = '/constructor?brand=' + encodeURIComponent(ctx.brand) + '&mail=' + encodeURIComponent(ctx.mail);
    return true;
  } catch (error) {
    toast('Не удалось безопасно открыть конструктор: ' + error.message + '. Код остаётся открыт в Workbench.', 'error', 8000);
    return false;
  } finally {
    if (btn) btn.disabled = false;
  }
}

(function setupBackToConstructor() {
  const btn = document.getElementById('backToConstructorBtn');
  if (!btn) return;
  btn.addEventListener('click', () => { void navigateBackToConstructor(state.srcCtx, btn); });
})();

function rtlLangForButton() {
  const code = String(state.activeLocale || '').toLowerCase();
  const lang = code.split(/[-_]/)[0];
  return /^(?:ar|ur|fa|he)$/.test(lang) ? lang : 'ar';
}

// ─── Без адаптива в Gmail (--noadapt) ──────────────────────────────────────
// Выкл (по умолчанию): письмо адаптивно везде, <style> лёгкий.
// Вкл: сборка кладёт в <head> весь CSS (>16 КБ) — Gmail его выбрасывает и
// показывает десктоп, браузер и почта iPhone адаптируются, как раньше.
const NOADAPT_KEY = 'retkit.wb.noadapt';
function isNoadaptOn() {
  try { return localStorage.getItem(NOADAPT_KEY) === '1'; } catch { return false; }
}
(function setupNoadaptButton() {
  const btn = document.getElementById('previewNoadaptBtn');
  if (!btn) return;
  const paint = () => {
    const on = isNoadaptOn();
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.classList.toggle('active', on);
    // Коротко: место в панели превью узкое. Смысл — в подсказке.
    btn.textContent = on ? '📱 −G' : '📱';
    btn.title = on
      ? 'Сборка --noadapt: адаптив в браузере и почте iPhone, в Gmail десктоп. Нажмите — адаптив везде.'
      : 'Адаптив везде, включая Gmail. Нажмите — собрать с --noadapt (в Gmail десктоп).';
  };
  paint();
  btn.addEventListener('click', async () => {
    const next = !isNoadaptOn();
    try { localStorage.setItem(NOADAPT_KEY, next ? '1' : '0'); } catch {}
    paint();
    const ctx = state.srcCtx;
    if (ctx && ctx.brand && ctx.mail && typeof performSourceEmailBuild === 'function') {
      toast(next ? 'Пересобираю с --noadapt: в Gmail будет десктоп' : 'Пересобираю: адаптив везде', 'success', 3000);
      await performSourceEmailBuild(ctx);
    } else {
      toast(next ? '--noadapt включён: действует на сборку писем из базы' : 'Адаптив везде', 'success', 3000);
    }
  });
})();

// Снимок письма до арабизации — для обратного нажатия ⇄ RTL.
let _rtlSnapshot = null;
function paintRtlButton(btn, on) {
  if (!btn) return;
  btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  btn.classList.toggle('active', on);
  btn.title = on
    ? 'Письмо в RTL. Нажми ещё раз — вернётся слева направо, как было.'
    : 'Сделать письмо RTL (справа налево). Повторное нажатие вернёт как было.';
}

(function setupPreviewRtlButton() {
  const btn = document.getElementById('previewRtlBtn');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    if (!cm) return;
    // Pug source can't be RTL'd as HTML — on base emails RTL is applied per-locale at build.
    if (state.editorType && state.editorType !== 'html') {
      toast('RTL-кнопка для HTML-писем. Для писем из базы RTL применяется сам на локалях AR/UR.', 'warning', 6000);
      return;
    }
    const html = cm.getValue();
    if (!html || !/<\w/.test(html)) { toast('Нет HTML для RTL', 'warning'); return; }
    // Повторное нажатие возвращает письмо, каким оно было до арабизации.
    // Движок не умеет «разарабизировать», поэтому храним снимок до RTL и
    // возвращаем его, только если код с тех пор не трогали.
    if (_rtlSnapshot && html === _rtlSnapshot.after) {
      pushUndoSnapshot('RTL → обратно');
      cm.setValue(_rtlSnapshot.before);
      _rtlSnapshot = null;
      if (typeof updateEditorStats === 'function') updateEditorStats();
      updatePreview();
      paintRtlButton(btn, false);
      toast('Вернул письмо слева направо, как до RTL. Ctrl+Z — снова RTL.', 'success', 3500);
      return;
    }
    if (/<!--\s*retkit-rtl:v2:/i.test(html)) {
      toast('Письмо уже арабизировано, а исходной версии в этой сессии нет — верни её через Ctrl+Z или открой исходный HTML.', 'warning', 6000);
      return;
    }
    try {
      btn.disabled = true;
      pushUndoSnapshot('RTL письма');
      // Use the SAME server-side transform AR/UR locales use at build (src/rtl.js).
      const res = await fetch('/api/wb/rtl', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        // Полная арабизация: dir/lang на документе, dir="rtl" на блоках,
        // зеркальные стороны inline и в <style>. Эталон —
        // email-base/tools/rtl.js, режим document.
        body: JSON.stringify({ html, locale: rtlLangForButton(), mode: 'document' }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || ('HTTP ' + res.status));
      if (json.html === html) {
        toast('Письмо уже арабизировано — ничего не менял.', 'success', 3500);
        return;
      }
      cm.setValue(json.html);
      _rtlSnapshot = { before: html, after: cm.getValue() };
      if (typeof updateEditorStats === 'function') updateEditorStats();
      updatePreview();
      paintRtlButton(btn, true);
      toast('Письмо арабизировано: справа налево, стороны отзеркалены. Нажми ⇄ RTL ещё раз — вернётся как было.', 'success', 3500);
    } catch (e) {
      const msg = String(e.message || e);
      if (/already transformed|RETKIT_RTL_MODE_CONFLICT/i.test(msg)) {
        toast('Это письмо уже переведено в RTL другим способом — откройте исходный HTML и примените ещё раз.', 'warning', 6000);
      } else {
        toast('RTL: ' + msg, 'error', 5000);
      }
    }
    finally { btn.disabled = false; }
  });
})();

(function setupPreviewMaximize() {
  const btn = r.previewMaxBtn;
  const ws = $('workspace');
  if (!btn || !ws) return;
  const setState = on => {
    ws.classList.toggle('preview-maximized', on);
    // Robust: hide the editor COLUMN (#editorPane) + divider directly, so this
    // works even if the CSS rule didn't load. previewPane (flex:1) then fills.
    if (r.editorPane)   r.editorPane.style.display   = on ? 'none' : '';
    if (r.resizeHandle) r.resizeHandle.style.display = on ? 'none' : '';
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.title = on ? 'Свернуть (показать код)' : 'Развернуть письмо на весь экран (скрыть код)';
    try { if (cm) cm.refresh(); } catch {}
    try { if (cmSplit) cmSplit.refresh(); } catch {}
    try { updatePreview(); } catch {}
  };
  btn.addEventListener('click', () => setState(!ws.classList.contains('preview-maximized')));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && ws.classList.contains('preview-maximized')) setState(false);
  });
})();

r.fullscreenClose.addEventListener('click', closeFullscreen);

// Fullscreen toolbar buttons
$('fsWrapBtn')?.addEventListener('click', () => {
  state.wrapMode = !state.wrapMode;
  if (cm) { cm.setOption('lineWrapping', state.wrapMode); applyWrapRenderLine(cm); }
  if (cmFullscreen) { cmFullscreen.setOption('lineWrapping', state.wrapMode); applyWrapRenderLine(cmFullscreen); }
  r.wrapToggleBtn.classList.toggle('wrap-active', state.wrapMode);
  $('fsWrapBtn')?.classList.toggle('wrap-active', state.wrapMode);
});
$('fsCopyBtn')?.addEventListener('click', async () => {
  if (!cmFullscreen) return;
  const ctx = state.srcCtx;
  const copyingFinalHtml = !ctx || Boolean(ctx.viewingCompiledHtml);
  let releaseReady = null;
  if (copyingFinalHtml) {
    const standaloneHtml = ctx ? '' : cmFullscreen.getValue();
    releaseReady = await ensureHtmlReleaseReady(ctx, standaloneHtml);
    if (!releaseReady) return;
    if (ctx && state.srcCtx !== ctx) return;
  }
  const locale = ctx?.activeHtmlLocale || HTML_BASE_LOCALE;
  const content = copyingFinalHtml
    ? getReleaseSnapshotHtml(releaseReady, locale)
    : cmFullscreen.getValue();
  if (typeof content !== 'string') {
    toast('Экспорт отменён: проверенный HTML выбранной локали отсутствует', 'error', 5200);
    return;
  }
  try { await navigator.clipboard.writeText(content); toast('Скопировано!', 'success'); }
  catch { toast('Ошибка', 'error'); }
});
$('fsDownloadBtn')?.addEventListener('click', async () => {
  if (!cmFullscreen) return;
  const ctx = state.srcCtx;
  const exportingFinalHtml = !ctx || Boolean(ctx.viewingCompiledHtml);
  let releaseReady = null;
  if (exportingFinalHtml) {
    const standaloneHtml = ctx ? '' : cmFullscreen.getValue();
    releaseReady = await ensureHtmlReleaseReady(ctx, standaloneHtml);
    if (!releaseReady) return;
    if (ctx && state.srcCtx !== ctx) return;
  }
  const locale = ctx?.activeHtmlLocale || HTML_BASE_LOCALE;
  const content = exportingFinalHtml
    ? getReleaseSnapshotHtml(releaseReady, locale)
    : cmFullscreen.getValue();
  if (typeof content !== 'string') {
    toast('Экспорт отменён: проверенный HTML выбранной локали отсутствует', 'error', 5200);
    return;
  }
  const blob = new Blob([content], { type: exportingFinalHtml ? 'text/html' : 'text/plain' });
  const url = URL.createObjectURL(blob);
  const sourceName = state.files.find(f => f.id === state.activeFileId)?.name || ctx?.activeFile || 'email.html';
  const downloadName = ctx?.viewingCompiledHtml
    ? (locale === HTML_BASE_LOCALE ? `${ctx.mail}.html` : `${ctx.mail}_${locale}.html`)
    : sourceName;
  Object.assign(document.createElement('a'), {
    href: url,
    download: downloadName,
  }).click();
  URL.revokeObjectURL(url);
});

// Source panes outside the primary editor (split/fullscreen) used to POST
// directly. Two debounced requests for the same file could then finish out of
// order and an older response would overwrite newer Pug/Stylus. Keep one
// latest-value queue per mail/file and rebuild only after its newest revision
// is safely persisted.
const _auxSourceSaveQueues = new Map();

function auxiliarySourceSaveKey(ctx, file) {
  return `${ctx?.brand || ''}/${ctx?.mail || ''}/${file || ''}`;
}

async function saveAuxiliarySourceFile(ctx, file, content, options = {}) {
  if (!ctx?.brand || !ctx?.mail || !file) return { ok: false };
  const rawContent = stripPreviewArtifacts(String(content ?? ''));
  const safeContent = /\.(?:pug|jade)$/i.test(file)
    ? repairInvalidNamespaceTokens(rawContent)
    : rawContent;
  ensureValidNamespaceNames(state.srcCtx === ctx ? state.namespaces : readNamespaceScope(ctx.brand, ctx.mail));
  if (state.srcCtx === ctx) persistNamespaceScope(ctx.brand, ctx.mail, state.namespaces);
  const key = auxiliarySourceSaveKey(ctx, file);
  let queue = _auxSourceSaveQueues.get(key);
  if (!queue) {
    queue = { pending: null, promise: null };
    _auxSourceSaveQueues.set(key, queue);
  }
  queue.pending = {
    ctx,
    file,
    content: safeContent,
    rebuild: options.rebuild !== false || Boolean(queue.pending?.rebuild),
  };
  if (queue.promise) return queue.promise;

  const operation = (async () => {
    let lastResult = { ok: true };
    while (queue.pending) {
      const request = queue.pending;
      queue.pending = null;
      const res = await fetch('/api/wb/email-file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand: request.ctx.brand,
          mail: request.ctx.mail,
          file: request.file,
          content: request.content,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Не удалось сохранить исходник');
      lastResult = data;

      // If another edit arrived during POST, persist it first and compile only
      // the final bytes. The global build coordinator serializes different
      // source files of the same mail.
      if (!queue.pending && request.rebuild && state.srcCtx === request.ctx) {
        await rebuildSourceEmail({ keepSourceView: true, background: true });
      }
    }
    return lastResult;
  })();
  queue.promise = operation;
  try {
    return await operation;
  } finally {
    if (queue.promise === operation) queue.promise = null;
    if (!queue.pending && !queue.promise) _auxSourceSaveQueues.delete(key);
  }
}

// ── Fullscreen Split ───────────────────────────────────────────────
$('fsSplitBtn')?.addEventListener('click', toggleFsSplit);

async function toggleFsSplit() {
  fsSplitActive = !fsSplitActive;
  localStorage.setItem(LS_FS_SPLIT_ACTIVE, fsSplitActive ? '1' : '0');
  const btn = $('fsSplitBtn');
  btn?.classList.toggle('fsSplitBtn-active', fsSplitActive);

  const divider = r.fsSplitDivider;
  const splitWrap = r.fullscreenCmWrapSplit;

  if (!fsSplitActive) {
    // Close split
    divider?.classList.add('hidden');
    splitWrap?.classList.add('hidden');
    if (r.fullscreenCmWrap) r.fullscreenCmWrap.style.flex = '';
    if (splitWrap) splitWrap.style.flex = '';
    hideFsPaneMenus();
    renderFsPaneFileMenus();
    setTimeout(() => { cmFullscreen?.refresh(); }, 0);
    return;
  }

  // Open split — init cmFullscreenSplit if needed
  if (!cmFullscreenSplit) {
    cmFullscreenSplit = CodeMirror.fromTextArea($('fullscreenEditorSplit'), {
      theme: state.theme === 'dark' ? 'material-darker' : 'default',
      lineNumbers: true,
      lineWrapping: state.wrapMode,
      tabSize: 2, indentUnit: 2, indentWithTabs: false,
      scrollbarStyle: 'native',
      gutters: ['CodeMirror-linenumbers'],
      extraKeys: {
        'Tab': ed => ed.replaceSelection('  '),
        'Cmd-F': ed => openFindBar(ed),
        'Ctrl-F': ed => openFindBar(ed),
        'Cmd-H': ed => openFindBar(ed, { focusReplace: true }),
        'Ctrl-H': ed => openFindBar(ed, { focusReplace: true }),
      },
    });
    cmFullscreenSplit.on('change', debounce(async () => {
      if (!_fsSplitActiveFile || !state.srcCtx) return;
      try { await saveAuxiliarySourceFile(state.srcCtx, _fsSplitActiveFile, cmFullscreenSplit.getValue()); }
      catch (e) { warnSaveFailed('файл', e); }
    }, 1200));
  }

  // Choose which file to show in second pane
  const ctx = state.srcCtx;
  let splitFile = null;

  // If main pane has a pug file, show styl in split and vice versa
  if (ctx) {
    const mainExt = (_fsActiveFile || ctx.activeFile)?.split('.').pop();
    if (mainExt === 'pug' || mainExt === 'jade') {
      splitFile = ctx.files?.find(f => f.ext === 'styl' || f.ext === 'css')?.path;
    } else {
      splitFile = ctx.files?.find(f => f.ext === 'pug' || f.ext === 'jade')?.path;
    }
    splitFile = splitFile || ctx.openedFiles?.find(p => p !== (_fsActiveFile || ctx.activeFile));
  }

  divider?.classList.remove('hidden');
  splitWrap?.classList.remove('hidden');
  restoreFullscreenSplitRatio();

  if (splitFile && ctx) {
    _fsSplitActiveFile = splitFile;
    const fname = splitFile.split('/').pop();
    $('fsSplitLabel').textContent = fname;
    try {
      const res = await fetch(`/api/wb/email-file?brand=${encodeURIComponent(ctx.brand)}&mail=${encodeURIComponent(ctx.mail)}&file=${encodeURIComponent(splitFile)}`);
      const data = await res.json();
      if (data.ok) {
        const ext = splitFile.split('.').pop();
        const modeMap = { pug: 'pug-with-placeholders', jade: 'pug-with-placeholders', styl: 'css-with-placeholders', css: 'css-with-placeholders', html: 'html-with-placeholders', htm: 'html-with-placeholders' };
        cmFullscreenSplit.setOption('mode', modeMap[ext] || 'htmlmixed');
        cmFullscreenSplit.setValue(data.content || '');
        cmFullscreenSplit.setOption('readOnly', false);
      }
    } catch {}
  } else if (!ctx && cmSplit && cmFullscreenSplit) {
    cmFullscreenSplit.setOption('mode', cmSplit.getOption('mode') || 'htmlmixed');
    cmFullscreenSplit.setValue(cmSplit.getValue());
    cmFullscreenSplit.setOption('readOnly', false);
    $('fsSplitLabel').textContent = r.cmSplitLabel?.textContent || 'Копия';
  }

  cmFullscreenSplit.setOption('lineWrapping', state.wrapMode);
  cmFullscreenSplit.setOption('theme', state.theme === 'dark' ? 'material-darker' : 'default');
  setTimeout(() => {
    restoreFullscreenSplitRatio();
    cmFullscreen?.refresh();
    cmFullscreenSplit.refresh();
  }, 50);
  renderFsPaneFileMenus();
}

function updateFullscreenStats() {
  const el = $('fullscreenStats');
  if (!el || !cmFullscreen) return;
  const val = cmFullscreen.getValue();
  const lines = val.split('\n').length;
  const blocks = (val.match(/\$\{\{[^}]*?\}\}\$/g) || []).length;
  el.textContent = `${lines} строк · ${blocks} блоков`;
}

function refreshFullscreenSplitEditors() {
  cmFullscreen?.refresh();
  cmFullscreenSplit?.refresh();
}

function setFullscreenSplitRatio(ratio, persist = false) {
  const body = $('fsEditorBody');
  const leftWrap = r.fullscreenCmWrap;
  const rightWrap = r.fullscreenCmWrapSplit;
  const divider = r.fsSplitDivider;
  if (!body || !leftWrap || !rightWrap || !divider || !fsSplitActive) return;
  if (rightWrap.classList.contains('hidden')) return;

  const total = body.clientWidth - divider.offsetWidth;
  if (total <= 0) return;

  const minPane = Math.min(total / 2 - 1, Math.min(360, Math.max(140, total * 0.16)));
  const safeRatio = Number.isFinite(ratio) ? ratio : 0.5;
  const leftWidth = Math.max(minPane, Math.min(total - minPane, total * safeRatio));
  const rightWidth = total - leftWidth;

  leftWrap.style.flex = `0 0 ${leftWidth}px`;
  rightWrap.style.flex = `0 0 ${rightWidth}px`;

  requestAnimationFrame(refreshFullscreenSplitEditors);
  if (persist) localStorage.setItem(LS_FULLSCREEN_SPLIT, String(leftWidth / total));
}

function restoreFullscreenSplitRatio() {
  const saved = Number(localStorage.getItem(LS_FULLSCREEN_SPLIT));
  const ratio = Number.isFinite(saved) && saved > 0.12 && saved < 0.88 ? saved : 0.5;
  setFullscreenSplitRatio(ratio);
}

(function initFullscreenSplitResize() {
  const divider = r.fsSplitDivider;
  if (!divider) return;

  let dragging = false;
  let startX = 0;
  let startLeftWidth = 0;

  const finishDrag = () => {
    if (!dragging) return;
    dragging = false;
    divider.classList.remove('dragging');
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    const body = $('fsEditorBody');
    const total = body ? body.clientWidth - divider.offsetWidth : 0;
    if (total > 0 && r.fullscreenCmWrap) {
      localStorage.setItem(LS_FULLSCREEN_SPLIT, String(r.fullscreenCmWrap.offsetWidth / total));
    }
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', finishDrag);
    window.removeEventListener('blur', finishDrag);
    refreshFullscreenSplitEditors();
  };

  function onMove(ev) {
    if (!dragging) return;
    const body = $('fsEditorBody');
    if (!body) return;
    const total = body.clientWidth - divider.offsetWidth;
    if (total <= 0) return;
    setFullscreenSplitRatio((startLeftWidth + ev.clientX - startX) / total);
  }

  divider.addEventListener('mousedown', e => {
    if (!fsSplitActive || r.fullscreenCmWrapSplit?.classList.contains('hidden')) return;
    dragging = true;
    startX = e.clientX;
    startLeftWidth = r.fullscreenCmWrap?.getBoundingClientRect().width || 0;
    divider.classList.add('dragging');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', finishDrag);
    window.addEventListener('blur', finishDrag);
    e.preventDefault();
  });

  divider.addEventListener('dblclick', () => {
    if (!fsSplitActive || r.fullscreenCmWrapSplit?.classList.contains('hidden')) return;
    setFullscreenSplitRatio(0.5, true);
    toast('Ширина fullscreen split сброшена 50/50', 'info', 1400);
  });

  window.addEventListener('resize', debounce(() => {
    if (fsSplitActive && !r.fullscreenOverlay?.classList.contains('hidden')) {
      restoreFullscreenSplitRatio();
    }
  }, 120));
})();

// ── Fullscreen file tabs ───────────────────────────────────────────
let _fsActiveFile = null;  // Track which file is active in fullscreen

function fsFileName(filePath, fallback = 'Файл') {
  return filePath ? filePath.split('/').pop() : fallback;
}

function fsFileDotColor(filePathOrExt) {
  const ext = (filePathOrExt || '').includes('.')
    ? filePathOrExt.split('.').pop().toLowerCase()
    : String(filePathOrExt || '').toLowerCase();
  if (ext === 'pug' || ext === 'jade') return '#f97316';
  if (ext === 'styl' || ext === 'css') return '#22c55e';
  return '#3b82f6';
}

function hideFsPaneMenus() {
  r.fsLeftFileMenu?.classList.add('hidden');
  r.fsRightFileMenu?.classList.add('hidden');
}

async function saveFullscreenLeftFileIfNeeded(nextFilePath = null) {
  const ctx = state.srcCtx;
  if (!ctx || !cmFullscreen || !_fsActiveFile || _fsActiveFile === nextFilePath) return;
  try { await saveAuxiliarySourceFile(ctx, _fsActiveFile, cmFullscreen.getValue()); }
  catch (e) { warnSaveFailed('файл', e); }
}

async function saveFullscreenSplitFileIfNeeded(nextFilePath = null) {
  const ctx = state.srcCtx;
  if (!ctx || !cmFullscreenSplit || !_fsSplitActiveFile || _fsSplitActiveFile === nextFilePath) return;
  try { await saveAuxiliarySourceFile(ctx, _fsSplitActiveFile, cmFullscreenSplit.getValue()); }
  catch (e) { warnSaveFailed('файл', e); }
}

function renderFsPaneFileMenus() {
  const ctx = state.srcCtx;
  const plainFiles = state.files || [];
  const hasFiles = !!ctx || plainFiles.length > 0;
  const showLeft = hasFiles;
  const showRight = hasFiles && fsSplitActive && !r.fullscreenCmWrapSplit?.classList.contains('hidden');

  if (r.fsLeftPaneToolbar) r.fsLeftPaneToolbar.style.display = showLeft ? '' : 'none';
  if (r.fsRightPaneToolbar) r.fsRightPaneToolbar.style.display = showRight ? '' : 'none';
  if (!hasFiles) {
    hideFsPaneMenus();
    return;
  }

  if (r.fsLeftFileLabel) {
    const plain = plainFiles.find(f => f.id === state.activeFileId);
    const label = ctx
      ? ((!_fsActiveFile && ctx.viewingCompiledHtml) ? 'Compiled HTML' : fsFileName(_fsActiveFile || ctx.activeFile))
      : (plain?.name || 'Файл');
    r.fsLeftFileLabel.textContent = label;
  }
  if ($('fsSplitLabel')) {
    const plainRight = splitState.rightFile?.kind === 'plain'
      ? state.files.find(f => f.id === splitState.rightFile.id)
      : null;
    $('fsSplitLabel').textContent = _fsSplitActiveFile
      ? fsFileName(_fsSplitActiveFile)
      : (plainRight?.name || 'Выбрать файл');
  }

  const buildMenu = (menu, pane) => {
    if (!menu) return;
    menu.innerHTML = '';
    const activePath = pane === 'left' ? (_fsActiveFile || ctx?.activeFile || state.activeFileId) : (_fsSplitActiveFile || splitState.rightFile?.id);
    const options = ctx
      ? (ctx.files || []).map(f => ({ ...f, kind: 'source', label: fsFileName(f.path), key: f.path }))
      : plainFiles.map(f => ({ kind: 'plain', id: f.id, label: f.name || 'email.html', ext: 'html', key: f.id }));
    options.forEach(f => {
      const row = document.createElement('button');
      const fname = f.label;
      row.className = 'fs-pane-menu-item' + (f.key === activePath ? ' active' : '');
      row.title = f.path || f.label;
      row.innerHTML = `<span class="fs-tab-dot" style="background:${fsFileDotColor(f.ext || f.path)}"></span><span>${escapeHtml(fname)}</span>`;
      row.addEventListener('click', () => {
        hideFsPaneMenus();
        if (f.kind === 'source') {
          if (pane === 'left') loadFileIntoFullscreen(f.path);
          else loadFileIntoFsSplit(f.path);
        } else {
          const file = state.files.find(x => x.id === f.id);
          if (!file) return;
          if (pane === 'left') {
            activateFile(file.id);
            cmFullscreen?.setOption('mode', 'htmlmixed');
            cmFullscreen?.setOption('readOnly', false);
            cmFullscreen?.setValue(file.html || '');
            if (r.fullscreenFilename) r.fullscreenFilename.textContent = file.name || 'email.html';
          } else if (cmFullscreenSplit) {
            cmFullscreenSplit.setOption('mode', 'htmlmixed');
            cmFullscreenSplit.setOption('readOnly', false);
            cmFullscreenSplit.setValue(file.html || '');
            splitState.rightFile = { kind: 'plain', id: file.id };
            if ($('fsSplitLabel')) $('fsSplitLabel').textContent = file.name || 'email.html';
          }
          renderFsPaneFileMenus();
        }
      });
      menu.appendChild(row);
    });

    if (pane === 'left' && ctx?.compiledHtml) {
      const htmlRow = document.createElement('button');
      htmlRow.className = 'fs-pane-menu-item fs-pane-menu-html' + (!_fsActiveFile && ctx.viewingCompiledHtml ? ' active' : '');
      htmlRow.innerHTML = `<span class="fs-tab-dot" style="background:var(--accent, #2563eb)"></span><span>Compiled HTML</span>`;
      htmlRow.addEventListener('click', async () => {
        await saveFullscreenLeftFileIfNeeded(null);
        hideFsPaneMenus();
        _fsActiveFile = null;
        cmFullscreen?.setValue(ctx.compiledHtml);
        cmFullscreen?.setOption('readOnly', !ctx.htmlEditMode);
        cmFullscreen?.setOption('mode', 'htmlmixed');
        if (r.fullscreenFilename) r.fullscreenFilename.textContent = `${ctx.mail.replace(/^mail-/,'')} / Compiled HTML`;
        if (r.fsModeChip) r.fsModeChip.textContent = 'HTML';
        renderFsFileTabs();
      });
      menu.appendChild(htmlRow);
    }
  };

  buildMenu(r.fsLeftFileMenu, 'left');
  buildMenu(r.fsRightFileMenu, 'right');
}

function toggleFsPaneMenu(pane, e) {
  e?.stopPropagation();
  const menu = pane === 'left' ? r.fsLeftFileMenu : r.fsRightFileMenu;
  if (!menu || (!state.srcCtx && !state.files.length)) return;
  const wasHidden = menu.classList.contains('hidden');
  hideFsPaneMenus();
  if (wasHidden) menu.classList.remove('hidden');
}

r.fsLeftFileBtn?.addEventListener('click', e => toggleFsPaneMenu('left', e));
r.fsRightFileBtn?.addEventListener('click', e => toggleFsPaneMenu('right', e));
r.fsLeftCloseBtn?.addEventListener('click', () => { if (fsSplitActive) toggleFsSplit(); else closeFullscreen(); });
r.fsRightCloseBtn?.addEventListener('click', () => { if (fsSplitActive) toggleFsSplit(); });
document.addEventListener('click', e => {
  if (!e.target.closest?.('.fs-pane-toolbar')) hideFsPaneMenus();
});

function renderFsFileTabs() {
  const ft = r.fsFileTabs;
  if (!ft) return;
  ft.innerHTML = '';
  const ctx = state.srcCtx;

  // Show/hide file picker based on context
  if (r.fsFilePickerWrap) {
    r.fsFilePickerWrap.style.display = ctx ? '' : 'none';
  }
  renderFsPaneFileMenus();

  if (!ctx) return;

  // Populate dropdown with ALL source files
  if (r.fsFilePickerDropdown && ctx.files) {
    r.fsFilePickerDropdown.innerHTML = '';
    const curFile = _fsActiveFile || ctx.activeFile;

    const makePickerRow = (label, dotColor, onMain, onSplit, isActive) => {
      const row = document.createElement('div');
      row.className = 'fs-picker-row' + (isActive ? ' active' : '');
      // Main click area (filename)
      const mainBtn = document.createElement('button');
      mainBtn.className = 'fs-picker-item-label';
      mainBtn.innerHTML = dotColor
        ? `<span class="fs-tab-dot" style="background:${dotColor}"></span>${escapeHtml(label)}`
        : escapeHtml(label);
      mainBtn.addEventListener('click', () => {
        r.fsFilePickerDropdown.classList.add('hidden');
        onMain();
      });
      row.appendChild(mainBtn);
      // Split button
      const splitBtn = document.createElement('button');
      splitBtn.className = 'fs-picker-split-btn';
      splitBtn.title = 'Открыть во втором редакторе (Split)';
      splitBtn.innerHTML = `<svg width="11" height="11" viewBox="0 0 14 14" fill="none"><rect x="1" y="1" width="5" height="12" rx="1" stroke="currentColor" stroke-width="1.3"/><rect x="8" y="1" width="5" height="12" rx="1" stroke="currentColor" stroke-width="1.3"/></svg>`;
      splitBtn.addEventListener('click', e => {
        e.stopPropagation();
        r.fsFilePickerDropdown.classList.add('hidden');
        onSplit();
      });
      row.appendChild(splitBtn);
      return row;
    };

    ctx.files.forEach(f => {
      const fname = f.path.split('/').pop();
      const ext = f.ext || fname.split('.').pop();
      const dotColor = (ext === 'pug' || ext === 'jade') ? '#f97316' : ext === 'styl' ? '#22c55e' : '#3b82f6';
      const row = makePickerRow(
        fname, dotColor,
        () => loadFileIntoFullscreen(f.path),
        () => loadFileIntoFsSplit(f.path),
        f.path === curFile
      );
      r.fsFilePickerDropdown.appendChild(row);
    });

    // HTML option
    if (ctx.compiledHtml) {
      const row = makePickerRow(
        'Compiled HTML', null,
        () => {
          _fsActiveFile = null;
          cmFullscreen?.setValue(ctx.compiledHtml);
          cmFullscreen?.setOption('readOnly', !ctx.htmlEditMode);
          cmFullscreen?.setOption('mode', 'htmlmixed');
          renderFsFileTabs();
        },
        () => { /* compiled HTML in split — read-only preview */ },
        !_fsActiveFile && ctx.viewingCompiledHtml
      );
      row.querySelector('.fs-picker-item-label').style.color = 'var(--accent, #2563eb)';
      r.fsFilePickerDropdown.appendChild(row);
    }
  }


  (ctx.openedFiles || []).forEach(filePath => {
    const f = ctx.files.find(ff => ff.path === filePath);
    if (!f) return;
    const fname = filePath.split('/').pop();
    const isActive = (_fsActiveFile || ctx.activeFile) === filePath;
    const ext = f.ext || fname.split('.').pop();
    const dotColor = (ext === 'pug' || ext === 'jade') ? '#f97316' : ext === 'styl' ? '#22c55e' : '#3b82f6';
    const tabWrap = document.createElement('div');
    tabWrap.className = 'fs-tab-wrap';
    const tab = document.createElement('button');
    tab.className = 'fs-tab' + (isActive ? ' active' : '');
    tab.innerHTML = `<span class="fs-tab-dot" style="background:${dotColor}"></span>${escapeHtml(fname)}`;
    tab.title = filePath + ' (клик = открыть в главном редакторе)';
    tab.addEventListener('click', () => loadFileIntoFullscreen(filePath));
    tabWrap.appendChild(tab);
    // Split button on each tab
    const splitTabBtn = document.createElement('button');
    splitTabBtn.className = 'fs-tab-split-btn' + (_fsSplitActiveFile === filePath ? ' active' : '');
    splitTabBtn.title = 'Открыть в правом редакторе (Split)';
    splitTabBtn.innerHTML = `<svg width="10" height="10" viewBox="0 0 14 14" fill="none"><rect x="1" y="1" width="5" height="12" rx="1" stroke="currentColor" stroke-width="1.3"/><rect x="8" y="1" width="5" height="12" rx="1" stroke="currentColor" stroke-width="1.3"/></svg>`;
    splitTabBtn.addEventListener('click', e => { e.stopPropagation(); loadFileIntoFsSplit(filePath); });
    tabWrap.appendChild(splitTabBtn);
    ft.appendChild(tabWrap);
  });

  // HTML badge
  if (ctx.compiledHtml) {
    const htmlBadge = document.createElement('button');
    const isHtmlActive = state.srcCtx?.viewingCompiledHtml;
    htmlBadge.className = 'fs-tab fs-tab-html' + (isHtmlActive ? ' active' : '');
    htmlBadge.innerHTML = `<svg width="8" height="8" viewBox="0 0 12 12" fill="none"><path d="M1 1l4 5-4 5h2l4-5-4-5z" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 1l4 5-4 5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg> HTML`;
    htmlBadge.addEventListener('click', () => {
      if (ctx.compiledHtml) {
        _fsActiveFile = null;
        cmFullscreen?.setValue(ctx.compiledHtml);
        cmFullscreen?.setOption('readOnly', !ctx.htmlEditMode);
        renderFsFileTabs();
      }
    });
    ft.appendChild(htmlBadge);
  }
}

async function loadFileIntoFullscreen(filePath) {
  const ctx = state.srcCtx;
  if (!ctx || !cmFullscreen) return;
  try {
    await saveFullscreenLeftFileIfNeeded(filePath);
    const res = await fetch(`/api/wb/email-file?brand=${encodeURIComponent(ctx.brand)}&mail=${encodeURIComponent(ctx.mail)}&file=${encodeURIComponent(filePath)}`);
    const data = await res.json();
    if (!data.ok) return;
    _fsActiveFile = filePath;
    const ext = filePath.split('.').pop().toLowerCase();
    const modeMap = { pug: 'pug-with-placeholders', jade: 'pug-with-placeholders', styl: 'css-with-placeholders', css: 'css-with-placeholders', html: 'html-with-placeholders', htm: 'html-with-placeholders' };
    cmFullscreen.setOption('mode', modeMap[ext] || 'htmlmixed');
    cmFullscreen.setOption('readOnly', false);
    cmFullscreen.setValue(data.content || '');
    if (r.fullscreenFilename) r.fullscreenFilename.textContent = `${ctx.mail.replace(/^mail-/, '')} / ${filePath.split('/').pop()}`;
    const chipMap = { pug: 'Pug', jade: 'Pug', styl: 'Stylus', css: 'CSS', html: 'HTML' };
    if (r.fsModeChip) r.fsModeChip.textContent = chipMap[ext] || 'HTML';
    renderFsFileTabs();
    updateFullscreenStats();
    cmFullscreen.focus();
  } catch {}
}

async function loadFileIntoFsSplit(filePath) {
  await saveFullscreenSplitFileIfNeeded(filePath);
  // Open the split pane if not already open
  if (!fsSplitActive) {
    fsSplitActive = true;
    $('fsSplitBtn')?.classList.add('fsSplitBtn-active');
    r.fsSplitDivider?.classList.remove('hidden');
    r.fullscreenCmWrapSplit?.classList.remove('hidden');
    restoreFullscreenSplitRatio();
  }
  const ctx = state.srcCtx;

  // Init cmFullscreenSplit if needed
  if (!cmFullscreenSplit) {
    cmFullscreenSplit = CodeMirror.fromTextArea($('fullscreenEditorSplit'), {
      theme: state.theme === 'dark' ? 'material-darker' : 'default',
      lineNumbers: true,
      lineWrapping: state.wrapMode,
      tabSize: 2, indentUnit: 2, indentWithTabs: false,
      scrollbarStyle: 'native',
      gutters: ['CodeMirror-linenumbers'],
      extraKeys: {
        'Tab': ed => ed.replaceSelection('  '),
        'Cmd-F': ed => openFindBar(ed),
        'Ctrl-F': ed => openFindBar(ed),
        'Cmd-H': ed => openFindBar(ed, { focusReplace: true }),
        'Ctrl-H': ed => openFindBar(ed, { focusReplace: true }),
      },
    });
    cmFullscreenSplit.on('change', debounce(async () => {
      if (!_fsSplitActiveFile || !state.srcCtx) return;
      try { await saveAuxiliarySourceFile(state.srcCtx, _fsSplitActiveFile, cmFullscreenSplit.getValue()); }
      catch (e) { warnSaveFailed('файл', e); }
    }, 1200));
  }

  // Load file into split
  try {
    const source = ctx
      ? await fetch(`/api/wb/email-file?brand=${encodeURIComponent(ctx.brand)}&mail=${encodeURIComponent(ctx.mail)}&file=${encodeURIComponent(filePath)}`).then(r => r.json())
      : await fetch(`/api/wb/source-file?path=${encodeURIComponent(filePath)}`).then(r => r.json());
    if (!source.ok) return;
    _fsSplitActiveFile = filePath;
    const ext = filePath.split('.').pop().toLowerCase();
    const modeMap = { pug: 'pug-with-placeholders', jade: 'pug-with-placeholders', styl: 'css-with-placeholders', css: 'css-with-placeholders', html: 'html-with-placeholders', htm: 'html-with-placeholders' };
    cmFullscreenSplit.setOption('mode', modeMap[ext] || 'htmlmixed');
    cmFullscreenSplit.setOption('readOnly', false);
    cmFullscreenSplit.setValue(source.content || '');
    $('fsSplitLabel').textContent = filePath.split('/').pop();
    renderFsFileTabs();
    setTimeout(() => {
      restoreFullscreenSplitRatio();
      cmFullscreen?.refresh();
      cmFullscreenSplit.refresh();
      cmFullscreenSplit.focus();
    }, 30);
  } catch(e) { toast('Ошибка открытия файла в Split', 'error'); }
}

function openFullscreen() {
  if (!cmFullscreen) {
    CodeMirror.defineMode('ph-overlay-fs', () => buildHtmlPhOverlay());
    CodeMirror.defineMode('html-with-ph-fs', cfg =>
      CodeMirror.overlayMode(CodeMirror.getMode(cfg,'htmlmixed'), CodeMirror.getMode(cfg,'ph-overlay-fs'), true)
    );
    cmFullscreen = CodeMirror.fromTextArea(document.getElementById('fullscreenEditor'), {
      mode: 'html-with-ph-fs',
      theme: state.theme === 'dark' ? 'material-darker' : 'default',
      lineNumbers: true,
      lineWrapping: state.wrapMode,
      tabSize: 2, indentUnit: 2, indentWithTabs: false,
      autofocus: true,
      scrollbarStyle: 'native',
      gutters: ['CodeMirror-linenumbers', 'cm-left-pad'],
      extraKeys: {
        'Tab': ed => ed.replaceSelection('  '),
        'Escape': closeFullscreen,
        'Cmd-F': ed => openFindBar(ed),
        'Ctrl-F': ed => openFindBar(ed),
        'Cmd-H': ed => openFindBar(ed, { focusReplace: true }),
        'Ctrl-H': ed => openFindBar(ed, { focusReplace: true }),
      },
    });
    cmFullscreen.on('change', debounce(() => {
      if (cmFullscreen?.getOption('readOnly')) return;
      if (state.srcCtx?.viewingCompiledHtml && state.srcCtx.htmlEditMode) {
        if (cm) {
          _suppressSrcModified = true;
          cm.setValue(cmFullscreen.getValue());
          setTimeout(() => { _suppressSrcModified = false; }, 0);
        }
        markDetachedHtmlBuffer(state.srcCtx, cmFullscreen.getValue());
        renderCompiledLocaleControls();
        updateEditorStats();
        updateFullscreenStats();
        updatePreview();
        return;
      }
      if (_fsActiveFile && state.srcCtx && _fsActiveFile !== state.srcCtx.activeFile) {
        saveAuxiliarySourceFile(state.srcCtx, _fsActiveFile, cmFullscreen.getValue()).catch(() => {});
        updateFullscreenStats();
        return;
      }
      if (cm) {
        _suppressSrcModified = true;
        cm.setValue(cmFullscreen.getValue());
        setTimeout(() => { _suppressSrcModified = false; }, 0);
      }
      if (state.srcCtx?.activeFile && !state.srcCtx.viewingCompiledHtml) {
        // Editing the opened mail is the normal path. A copy is created only
        // through the explicit Clone/Create version action in the mail base.
        markSourceModified(state.srcCtx);
      }
      updateEditorStats();
      updateFullscreenStats();
      updatePreview();
      saveToLocalStorage();
    }, 350));
    // Minimap for fullscreen — wider since there's more screen real estate
    const fsCmWrap = $('fullscreenCmWrap');
    if (fsCmWrap) createMinimap(cmFullscreen, fsCmWrap, { width: 72 });
  }
  const file = state.files.find(f => f.id === state.activeFileId);
  const srcCtx = state.activeFileId ? null : state.srcCtx;
  const fsName = srcCtx?.activeFile
    ? `${srcCtx.mail.replace(/^mail-/,'')} / ${srcCtx.activeFile.split('/').pop()}`
    : (file ? file.name : 'editor');
  r.fullscreenFilename.textContent = fsName;
  // Set mode chip
  const modeChipMap = { pug: 'Pug', jade: 'Pug', styl: 'Stylus', css: 'CSS', html: 'HTML' };
  const activeExt = srcCtx?.activeFile?.split('.').pop() || 'html';
  if (r.fsModeChip) {
    r.fsModeChip.textContent = modeChipMap[activeExt] || state.editorType?.toUpperCase() || 'HTML';
    // Color chip based on type
    const chipColors = { Pug: '#f97316', Stylus: '#22c55e', CSS: '#22c55e', HTML: 'var(--accent)' };
    r.fsModeChip.style.color = chipColors[r.fsModeChip.textContent] || 'var(--text-3)';
  }
  r.fullscreenOverlay.classList.remove('hidden');
  // sync wrap state
  $('fsWrapBtn')?.classList.toggle('wrap-active', state.wrapMode);
  setTimeout(() => {
    if (cm) {
      cmFullscreen.setValue(cm.getValue());
      // Match mode from main editor (Pug, CSS, HTML etc.)
      const mainMode = cm.getOption('mode');
      // Map pug mode to correct fullscreen mode definition
      if (typeof mainMode === 'string' && mainMode !== 'html-with-ph-fs' && mainMode !== 'html-with-placeholders') {
        cmFullscreen.setOption('mode', mainMode);
      } else if (typeof mainMode === 'object' && mainMode?.name) {
        cmFullscreen.setOption('mode', mainMode);
      }
    }
    cmFullscreen.setOption('lineWrapping', state.wrapMode);
    cmFullscreen.setOption('readOnly', state.srcCtx?.viewingCompiledHtml && !state.srcCtx?.htmlEditMode);
    cmFullscreen.refresh();
    cmFullscreen.focus();
    updateFullscreenStats();
    _fsActiveFile = state.srcCtx?.activeFile || null;
    renderFsFileTabs();
    const shouldKeepSplit = splitState.active || localStorage.getItem(LS_FS_SPLIT_ACTIVE) === '1';
    if (shouldKeepSplit && !fsSplitActive) toggleFsSplit();
    else renderFsPaneFileMenus();
  }, 30);
}

function closeFullscreen() {
  const keepNormalSplit = fsSplitActive && !splitState.active;
  const restoreRightFile = keepNormalSplit ? _fsSplitActiveFile : null;
  if (fsSplitActive && _fsSplitActiveFile) saveFullscreenSplitFileIfNeeded(null);
  if (fsSplitActive && cmFullscreenSplit && cmSplit && splitState.active && splitState.rightFile?.kind === 'plain') {
    _suppressSplitChange = true;
    cmSplit.setValue(cmFullscreenSplit.getValue());
    setTimeout(() => { _suppressSplitChange = false; }, 0);
  }
  if (fsSplitActive && cmFullscreenSplit && cmSplit && splitState.active && _fsSplitActiveFile && state.srcCtx) {
    const ext = _fsSplitActiveFile.split('.').pop().toLowerCase();
    _suppressSplitChange = true;
    cmSplit.setOption('mode', EXT_MODE[ext] || 'htmlmixed');
    cmSplit.setValue(cmFullscreenSplit.getValue());
    splitState.rightFile = { kind: 'source', path: _fsSplitActiveFile };
    if (r.cmSplitLabel) r.cmSplitLabel.textContent = _fsSplitActiveFile.split('/').pop();
    setTimeout(() => { _suppressSplitChange = false; cmSplit?.refresh(); }, 0);
  }
  if (cmFullscreen && cm && state.srcCtx?.viewingCompiledHtml && state.srcCtx?.htmlEditMode) {
    _suppressSrcModified = true;
    cm.setValue(cmFullscreen.getValue());
    setTimeout(() => { _suppressSrcModified = false; }, 0);
    markDetachedHtmlBuffer(state.srcCtx, cmFullscreen.getValue());
    renderCompiledLocaleControls();
    updatePreview();
  } else if (cmFullscreen && cm && !state.srcCtx?.viewingCompiledHtml) {
    // If a different file was loaded into fullscreen, save it first
    if (_fsActiveFile && state.srcCtx && _fsActiveFile !== state.srcCtx.activeFile) {
      // Save the fullscreen content back to the fs-active file via API, then reload main editor
      const fsContent = cmFullscreen.getValue();
      const ctx = state.srcCtx;
      const ext = _fsActiveFile.split('.').pop().toLowerCase();
      const mode = EXT_MODE[ext] || 'htmlmixed';
      ctx.activeFile = _fsActiveFile;
      ctx.modified = false;
      ctx.viewingCompiledHtml = false;
      state.activeFileId = null;
      state.editorType = ext === 'styl' ? 'stylus' : (ext === 'pug' || ext === 'jade' ? 'pug' : 'html');
      _suppressSrcModified = true;
      cm.setOption('readOnly', false);
      cm.setValue(fsContent);
      cm.setOption('mode', mode);
      setTimeout(() => { _suppressSrcModified = false; }, 0);
      document.querySelectorAll('.etype-tab').forEach(t =>
        t.classList.toggle('active', t.dataset.etype === state.editorType)
      );
      r.saveSourceBtn?.classList.remove('hidden');
      r.compiledViewBanner?.classList.add('hidden');
      renderSrcFileTabs();
      renderEtypeFilesDropdown();
      renderSplitPaneControls();
      saveToLocalStorage();
      saveAuxiliarySourceFile(ctx, _fsActiveFile, fsContent).catch(() => {});
    } else {
      // Same file — sync back normally
      _suppressSrcModified = true;
      cm.setValue(cmFullscreen.getValue());
      setTimeout(() => { _suppressSrcModified = false; }, 0);
      updatePreview();
      saveToLocalStorage();
    }
  }
  _fsActiveFile = null;
  r.fullscreenOverlay.classList.add('hidden');
  $('findBar')?.classList.remove('find-floating');
  if (keepNormalSplit) setTimeout(() => {
    toggleSplitView();
    if (restoreRightFile && state.srcCtx) {
      const opt = getSplitFileOptions().find(o => o.kind === 'source' && o.path === restoreRightFile);
      if (opt) setTimeout(() => loadSplitFileIntoPane('right', opt), 80);
    }
  }, 0);
}

// ═══════════════════════════════════════════════════════════════
// FILE LOADING (HTML)
// ═══════════════════════════════════════════════════════════════

function openFiles(fileList) {
  [...fileList].forEach(file => {
    const reader = new FileReader();
    reader.onload = e => {
      const id = `f-${uid()}`;
      const fo = { id, name: file.name, html: e.target.result };
      state.files.push(fo);
      renderFileTab(fo);
      activateFile(id);
      saveToLocalStorage();
    };
    reader.readAsText(file);
  });
}

function renderFileTab(fo) {
  r.fileTabs.querySelector('[data-file-id="__empty__"]')?.remove();
  const tab = document.createElement('div');
  tab.className = 'file-tab';
  tab.dataset.fileId = fo.id;
  tab.innerHTML = `
    <span class="file-tab-name">${escapeHtml(fo.name)}</span>
    <button class="file-tab-close" title="Закрыть">
      <svg width="10" height="10" viewBox="0 0 10 10">
        <path d="M2 2l6 6M8 2L2 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
    </button>`;
  tab.addEventListener('click', e => {
    if (e.target.closest('.file-tab-close')) closeFile(fo.id);
    else activateFile(fo.id);
  });
  r.fileTabs.appendChild(tab);
}

function activateFile(id) {
  state.activeFileId = id;
  const file = state.files.find(f => f.id === id);
  if (!file) return;
  if (state.srcCtx) state.srcCtx.viewingCompiledHtml = true;
  r.fileTabs.querySelectorAll('.file-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.fileId === id)
  );
  if (cm) {
    cm.setOption('readOnly', false);
    cm.setValue(file.html);
    cm.setOption('mode', 'htmlmixed');
    cm.refresh();
  }
  r.previewEmpty.classList.add('hidden');
  // Show minify button for plain HTML files
  if (!state.srcCtx) {
    r.minifyBtn?.classList.remove('hidden');
    if (r.minifyBtn) {
      r.minifyBtn.textContent = 'Форматировать';
      r.minifyBtn.title = 'Форматировать / минифицировать HTML';
    }
    _compiledViewMinified = false;
    r.compiledViewBanner?.classList.add('hidden');
    r.saveSourceBtn?.classList.add('hidden');
    r.convertBtn?.classList.add('hidden');
  }
  updateEditorStats();
  updatePreview();
  renderSplitPaneControls();
}

// Двусторонняя синхронизация код↔вкладка: если редактор очищен полностью
// (для обычного HTML-файла, не для исходников email-base), закрываем его
// вкладку и показываем «Без файла» — зеркально к закрытию вкладки крестиком,
// которое очищает редактор.
function maybeCloseTabOnEmptyEditor() {
  if (!cm) return;
  if (state.srcCtx) return;                 // режим исходников email-base — не трогаем
  if (state.activeLocale && state.activeLocale !== 'original') return; // показан перевод, не источник
  if (!state.activeFileId) return;          // вкладки нет — нечего закрывать
  const val = cm.getValue();
  if (val.trim() !== '') return;            // ещё есть содержимое — вкладку не трогаем
  const id = state.activeFileId;
  closeFile(id);
}

function closeFile(id) {
  state.files = state.files.filter(f => f.id !== id);
  r.fileTabs.querySelector(`[data-file-id="${id}"]`)?.remove();
  if (state.activeFileId === id) {
    // Закрываем активный файл — сбрасываем локаль на Original и бэкап источника,
    // чтобы стэйл-бэкап другого/закрытого файла не «возвращался» в редактор.
    state.activeLocale = 'original';
    _originalEditorBackup = null;
    if (state.files.length) {
      activateFile(state.files[state.files.length - 1].id);
      renderLocalesBar();
    } else {
      state.activeFileId = null;
      if (state.srcCtx) {
        // Email base context still active — restore its view (compiled HTML or active source file)
        if (state.srcCtx.viewingCompiledHtml && state.srcCtx.compiledHtml) {
          showCompiledHtml();
        } else if (state.srcCtx.activeFile) {
          loadSourceFile(state.srcCtx.activeFile);
        } else if (state.srcCtx.compiledHtml) {
          showCompiledHtml();
        }
      } else {
        // Локаль/бэкап уже сброшены выше — теперь чистим редактор без «возврата».
        if (cm) { cm.setOption('readOnly', false); cm.setValue(''); }
        r.compiledViewBanner?.classList.add('hidden');
        r.previewEmpty.classList.remove('hidden');
        renderLocalesBar();
        // Clear preview iframe
        try {
          const doc = r.previewFrame.contentDocument || r.previewFrame.contentWindow?.document;
          if (doc) { doc.open(); doc.write(''); doc.close(); }
        } catch {}
      }
      renderSrcFileTabs?.();
      updateEditorStats();
      const tab = document.createElement('div');
      tab.className = 'file-tab active';
      tab.dataset.fileId = '__empty__';
      tab.innerHTML = '<span class="file-tab-name">Без файла</span>';
      r.fileTabs.appendChild(tab);
    }
  }
  saveToLocalStorage();
}

r.openFileBtn.addEventListener('click', () => r.fileInput.click());
r.openFileBtn2?.addEventListener('click', () => r.fileInput.click());
r.fileInput.addEventListener('change', e => {
  if (e.target.files.length) { openFiles(e.target.files); e.target.value = ''; }
});

// ═══════════════════════════════════════════════════════════════
// LOCALE CODE EXTRACTION
// ═══════════════════════════════════════════════════════════════

// Known language codes (2-letter ISO + some 3-letter)
const LANG_CODES = [
  'ar','az','bg','bn','cs','da','de','el','en','es','et','fa','fi','fr',
  'he','hi','hl','hr','hu','id','it','ja','ka','kk','ko','lt','lv','mk','ms',
  'nl','no','pl','pt','ro','ru','sk','sl','sq','sr','sv','th','tl','tr',
  'uk','ur','uz','vi','zh',
  // так их называет email-base/vendor/data
  'cn','ge','se',
];

/**
 * Extract a short locale code from a filename like:
 *   10651_TR_TR_APPROVED.txt → tr
 *   10651_ZH_CN_APPROVED.txt → zh_cn
 *   en_US.txt → en
 *   email_DE.txt → de
 */
function extractLocaleCode(filename) {
  const base = filename.replace(/\.txt$/i, '').toLowerCase();

  // Pattern: {number}_{LANG}_{COUNTRY}_{STATUS} e.g. 10587_ar_KW_approved
  // Take ONLY the language part (first 2-letter group after the number)
  const m1 = base.match(/^\d+_([a-z]{2})_[a-z]{2,3}(?:_|$)/);
  if (m1 && LANG_CODES.includes(m1[1])) return m1[1];

  // Pattern: starts with lang-country or lang_country
  const m2 = base.match(/^([a-z]{2})[-_][a-z]{2,3}(?:[-_]|$)/);
  if (m2 && LANG_CODES.includes(m2[1])) return m2[1];

  // Look for a known 2-letter code surrounded by separators
  for (const code of LANG_CODES) {
    const re = new RegExp(`(?:^|[_\\-])${code}(?:[_\\-]|$)`, 'i');
    if (re.test(base)) return code;
  }

  // Fallback: everything before first underscore/dash or full base
  const m3 = base.match(/^([a-z]+)/);
  return m3 ? m3[1] : base;
}

// ═══════════════════════════════════════════════════════════════
// TXT PARSING
// ═══════════════════════════════════════════════════════════════

function textLineCol(text, index) {
  const head = String(text || '').slice(0, Math.max(0, index));
  const lines = head.split('\n');
  return { line: lines.length, col: (lines[lines.length - 1] || '').length + 1 };
}

function findTxtDelimiterIssues(text) {
  const source = String(text || '');
  const issues = [];
  const stack = [];
  const re = /\{\{|\}\}/g;
  let m;
  while ((m = re.exec(source))) {
    if (m[0] === '{{') {
      stack.push(m.index);
    } else if (stack.length) {
      stack.pop();
    } else {
      const pos = textLineCol(source, m.index);
      issues.push({ type: 'extra_close', severity: 'error', line: pos.line, col: pos.col, message: 'Лишний закрывающий }} без открывающего {{' });
    }
  }
  stack.forEach(index => {
    const pos = textLineCol(source, index);
    issues.push({ type: 'unclosed_open', severity: 'error', line: pos.line, col: pos.col, message: 'Незакрытый блок {{ без }}' });
  });
  return issues;
}

// Подпись в txt локали: «Subject: …», «Assunto: …», «Preheader: {{…}}» — короткое слово(а) и двоеточие.
const TXT_LABEL_LINE_RE = /^\s*[\p{L}][\p{L}\p{M} ]{0,29}:(\s|$)/u;
/** Тема письма из txt локали: первая подпись вида «Слово: текст» вне {{}} (Subject/Assunto/Тема…). */
function subjectFromTxt(raw) {
  const text = String(raw || '').replace(/\r\n?/g, '\n');
  for (const line of text.split('\n')) {
    if (line.includes('{{')) continue;
    const m = line.match(/^\s*[\p{L}][\p{L}\p{M} ]{0,29}:\s*(.+?)\s*$/u);
    if (m && m[1]) return m[1];
  }
  return '';
}

function parseTxtDetailed(text) {
  const normalized = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const issues = findTxtDelimiterIssues(normalized);
  const blocks = [];
  const re = /\{\{([\s\S]*?)\}\}/g;
  let m;
  let blockIndex = 0;
  while ((m = re.exec(normalized)) !== null) {
    const rawInner = m[1];
    const b = rawInner.trim();
    const pos = textLineCol(normalized, m.index);
    blocks.push(b);
    if (b) {
      // Конвенция: системные переменные ({{embedded.x}}, {{user_name}}) не живут
      // ВНУТРИ текстовых блоков. После ленивого парса вложенная переменная
      // выглядит как незакрытая "{{name" внутри текста блока.
      if (/\{\{/.test(b)) {
        issues.push({
          type: 'nested_variable',
          severity: 'error',
          block: blockIndex,
          line: pos.line,
          col: pos.col,
          message: `Переменная {{...}} находится внутри block_${PH_NUM(blockIndex)}; вынесите переменную между текстовыми блоками вручную`,
        });
      }
      const boldMarkers = (b.match(/@@/g) || []).length;
      if (boldMarkers % 2 !== 0) {
        issues.push({
          type: 'unbalanced_bold',
          severity: 'warn',
          block: blockIndex,
          line: pos.line,
          col: pos.col,
          message: `Нечётное количество @@ в block_${PH_NUM(blockIndex)}`,
        });
      }
    }
    // Empty blocks are intentional spacers (used to align block counts across
    // locales). We do NOT push a warning — only the block index advances.
    blockIndex += 1;
  }

  // Конвенция: строка "Subject: ..." — служебная (для админки), живёт вне блоков.
  const outsideRaw = normalized.replace(/\{\{[\s\S]*?\}\}/g, '');
  const outside = outsideRaw
    .split('\n')
    // «Subject:» на любом языке (Assunto:, Тема:, Asunto:…) и «Preheader:» перед блоком — служебные подписи.
    .filter(line => !TXT_LABEL_LINE_RE.test(line))
    .join('\n')
    .trim();
  if (outside) {
    const firstOutside = normalized.indexOf(outside.slice(0, Math.min(outside.length, 24)));
    const pos = textLineCol(normalized, firstOutside >= 0 ? firstOutside : 0);
    issues.push({
      type: 'text_outside_blocks',
      severity: blocks.length ? 'warn' : 'info',
      line: pos.line,
      col: pos.col,
      message: blocks.length ? 'Есть текст вне {{}} блоков' : 'Не найдено закрытых {{}} блоков, текст сохранён как внеблочный',
    });
  }

  if (!blocks.length) {
    return { raw: normalized, blocks: [], issues, fallback: true };
  }

  return { raw: normalized, blocks, issues, fallback: false };
}

function parseTxt(text) {
  return parseTxtDetailed(text).blocks;
}

function serializeTxt(blocks) {
  return blocks.map(b => `{{${b}}}`).join('\n\n');
}

function parseTextareaBlocks(text) { return parseTxt(text); }

function ensureLocaleMeta(ns) {
  if (!ns) return;
  if (!ns.localeRaw || typeof ns.localeRaw !== 'object') ns.localeRaw = {};
  if (!ns.localeIssues || typeof ns.localeIssues !== 'object') ns.localeIssues = {};
}

function setLocaleRawContent(ns, localeCode, rawText) {
  ensureLocaleMeta(ns);
  const parsed = parseTxtDetailed(rawText);
  ns.locales[localeCode] = parsed.blocks;
  ns.localeRaw[localeCode] = parsed.raw;
  ns.localeIssues[localeCode] = parsed.issues;
  return parsed;
}

function syncLocaleRawFromBlocks(ns, localeCode) {
  ensureLocaleMeta(ns);
  const raw = serializeTxt(ns.locales[localeCode] || []);
  ns.localeRaw[localeCode] = raw;
  ns.localeIssues[localeCode] = parseTxtDetailed(raw).issues;
}

// ═══════════════════════════════════════════════════════════════
// NAMESPACE MANAGEMENT
// ═══════════════════════════════════════════════════════════════

function getNs(id) { return state.namespaces.find(n => n.id === id); }

function importFilesIntoNamespace(fileList, nsName) {
  const requestedName = String(nsName || '').trim();
  const safeName = normalizeWorkbenchNamespaceName(requestedName);
  if (requestedName && requestedName !== safeName) {
    toast(`Namespace «${requestedName}» исправлен на «${safeName}»`, 'warning', 3500);
  }
  nsName = safeName;
  let ns = state.namespaces.find(n => n.name === nsName);
  if (!ns) {
    ns = { id: `ns-${uid()}`, name: nsName, locales: {} };
    state.namespaces.push(ns);
  }

  let loaded = 0;
  const total = [...fileList].filter(f => /\.txt$/i.test(f.name)).length;
  if (!total) return;

  let rejected = 0;
  [...fileList].filter(f => /\.txt$/i.test(f.name)).forEach(file => {
    const localeCode = extractLocaleCode(file.name);
    const reader = new FileReader();
    reader.onload = e => {
      const content = e.target.result;
      // STRICT VALIDATION — reject garbage uploads with a clear reason.
      // Falls back to permissive behavior if validator script isn't loaded.
      if (typeof window.LocaleValidator !== 'undefined') {
        const v = window.LocaleValidator.validate(content, file.name);
        if (!v.ok) {
          rejected++;
          toast(`✗ ${file.name}: ${v.reason}`, 'error', 4500);
          loaded++;
          if (loaded === total) finishImport();
          return;
        }
        if (v.note) toast(`⚠ ${file.name}: ${v.note}`, 'warning', 4500);
      }
      setLocaleRawContent(ns, localeCode, content);
      loaded++;
      if (loaded === total) finishImport();
    };

    function finishImport() {
      renderLocalesBar();
      renderNamespaceBar();
      const mismatches = checkBlockMismatches(ns);
      if (mismatches.length) showMismatchModal(mismatches, ns.name);
      else validateLocales();
      saveToLocalStorage();
      const ok = total - rejected;
      if (ok > 0 && rejected === 0) {
        toast(`"${nsName}" — ${ok} файлов загружено`, 'success');
      } else if (ok > 0 && rejected > 0) {
        toast(`"${nsName}" — ${ok} загружено, ${rejected} отвергнуто`, 'warning', 4000);
      } else {
        toast(`"${nsName}" — все ${rejected} файлов отвергнуты валидатором`, 'error', 4500);
      }
      if (ok > 0) scheduleRebuildAfterTxtChange();
    }
    reader.readAsText(file, 'utf-8');
  });
}

// ─── Load menu ──────────────────────────────────────────────────
let loadMenuOpen = false;

r.loadLocalesBtn.addEventListener('click', e => {
  e.stopPropagation();
  loadMenuOpen = !loadMenuOpen;
  r.loadMenu.classList.toggle('hidden', !loadMenuOpen);
});
document.addEventListener('click', () => {
  if (loadMenuOpen) { loadMenuOpen = false; r.loadMenu.classList.add('hidden'); }
});
r.loadFolderBtn.addEventListener('click', () => {
  r.loadMenu.classList.add('hidden'); loadMenuOpen = false; r.folderInput.click();
});
r.loadFilesBtn.addEventListener('click', () => {
  r.loadMenu.classList.add('hidden'); loadMenuOpen = false; r.filesInput.click();
});

r.folderInput.addEventListener('change', e => {
  const files = [...e.target.files].filter(f => /\.txt$/i.test(f.name));
  if (!files.length) return;
  const firstPath = files[0].webkitRelativePath || files[0].name;
  const nsName = firstPath.includes('/') ? firstPath.split('/')[0] : firstPath.replace(/\.txt$/i,'');
  importFilesIntoNamespace(files, nsName);
  e.target.value = '';
});

r.filesInput.addEventListener('change', e => {
  const files = [...e.target.files].filter(f => /\.txt$/i.test(f.name));
  if (!files.length) return;
  const nsName = files.length === 1 ? files[0].name.replace(/\.txt$/i,'') : 'locales';
  importFilesIntoNamespace(files, nsName);
  e.target.value = '';
});

function deleteNamespace(nsId) {
  const ns = state.namespaces.find(n => n.id === nsId);
  if (ns && ns.builtin) {
    toast('Встроенный namespace нельзя удалить', 'warning', 2500);
    return;
  }
  if (!confirm('Удалить namespace и все его локали?')) return;
  state.namespaces = state.namespaces.filter(n => n.id !== nsId);
  renderLocalesBar();
  renderNamespaceBar();
  validateLocales();
  saveToLocalStorage();
  toast('Namespace удалён', 'success');
}

// ═══════════════════════════════════════════════════════════════
// BLOCK MISMATCH CHECK & MODAL
// ═══════════════════════════════════════════════════════════════

function checkBlockMismatches(ns) {
  const codes = Object.keys(ns.locales);
  if (codes.length < 2) return [];
  const refCode = codes.find(c => c.startsWith('en')) || codes[0];
  const refN = ns.locales[refCode].length;
  const issues = [];
  codes.forEach(code => {
    if (code === refCode) return;
    const n = ns.locales[code].length;
    if (n !== refN) {
      issues.push({ code, n, refCode, refN, diff: n - refN });
    }
  });
  return issues;
}

function localeTextStats(block) {
  const text = String(block || '');
  return {
    boldMarkers: (text.match(/@@/g) || []).length,
    urls: (text.match(/https?:\/\/[^\s<>"')]+/g) || []).length,
    htmlTags: (text.match(/<\/?[a-z][^>]*>/gi) || []).length,
    placeholders: (text.match(/\$\{\{[^}]+?\}\}\$/g) || []).length,
  };
}

function collectLocaleAuditDiagnostics(ns) {
  if (!ns) return [];
  ensureLocaleMeta(ns);
  const refCode = getReferenceLocaleCode(ns);
  const refBlocks = refCode ? (ns.locales[refCode] || []) : [];
  const issues = [];

  Object.keys(ns.locales || {}).forEach(code => {
    const raw = ns.localeRaw?.[code] ?? serializeTxt(ns.locales[code] || []);
    const parsed = parseTxtDetailed(raw);
    ns.localeIssues[code] = parsed.issues;
    parsed.issues.forEach(issue => {
      issues.push({
        namespace: ns.name,
        locale: code,
        block: issue.block,
        severity: issue.severity || 'warn',
        line: issue.line,
        message: issue.message,
      });
    });

    const blocks = ns.locales[code] || [];
    if (refCode && code !== refCode && blocks.length !== refBlocks.length) {
      issues.push({
        namespace: ns.name,
        locale: code,
        severity: 'error',
        message: `Количество блоков ${blocks.length}, в ${refCode.toUpperCase()} ${refBlocks.length}`,
      });
    }

    if (!refCode || code === refCode) return;
    const max = Math.max(blocks.length, refBlocks.length);
    for (let i = 0; i < max; i += 1) {
      if (blocks[i] == null || refBlocks[i] == null) continue;
      const cur = localeTextStats(blocks[i]);
      const ref = localeTextStats(refBlocks[i]);
      ['boldMarkers', 'urls', 'htmlTags', 'placeholders'].forEach(key => {
        if (cur[key] !== ref[key]) {
          issues.push({
            namespace: ns.name,
            locale: code,
            block: i,
            severity: key === 'urls' || key === 'htmlTags' ? 'error' : 'warn',
            message: `block_${PH_NUM(i)}: ${key} = ${cur[key]}, в ${refCode.toUpperCase()} ${ref[key]}`,
          });
        }
      });
    }
  });

  return issues;
}

function getReferenceLocaleCode(ns) {
  const codes = Object.keys(ns?.locales || {});
  return codes.find(c => c === 'en') || codes.find(c => c.startsWith('en')) || codes[0] || null;
}

function makeMissingLocaleBlock(refBlock, refCode, index) {
  const ref = String(refBlock || '').trim();
  const label = `TODO ${String(refCode || 'ref').toUpperCase()} block_${PH_NUM(index)}`;
  return ref ? `@@${label}@@\n${ref}` : `@@${label}@@`;
}

function normalizeLocaleStructure(ns) {
  if (!ns) return 0;
  const refCode = getReferenceLocaleCode(ns);
  const refBlocks = refCode ? (ns.locales[refCode] || []) : [];
  if (!refCode || !refBlocks.length) return 0;

  let changed = 0;
  Object.keys(ns.locales).forEach(code => {
    if (code === refCode) return;
    const blocks = Array.isArray(ns.locales[code]) ? [...ns.locales[code]] : [];
    if (blocks.length === refBlocks.length) return;

    if (blocks.length < refBlocks.length) {
      for (let i = blocks.length; i < refBlocks.length; i += 1) {
        blocks.push(makeMissingLocaleBlock(refBlocks[i], refCode, i));
      }
    } else if (refBlocks.length > 0) {
      const head = blocks.slice(0, refBlocks.length - 1);
      const tail = blocks.slice(refBlocks.length - 1).join('\n\n').trim();
      blocks.splice(0, blocks.length, ...head, tail || makeMissingLocaleBlock(refBlocks[refBlocks.length - 1], refCode, refBlocks.length - 1));
    }

    ns.locales[code] = blocks;
    syncLocaleRawFromBlocks(ns, code);
    changed += 1;
  });
  return changed;
}

function refreshLocaleUiAfterStructureChange() {
  validateLocales();
  renderLocalesBar();
  renderNamespaceBar();
  updatePreview();
  saveToLocalStorage();
}

function flushLocaleEditorToState() {
  if (!state._editNsId || !state._editLocale) return null;
  const ns = getNs(state._editNsId);
  if (!ns) return null;
  const text = cmLocale ? cmLocale.getValue() : r.localeEditTextarea.value;
  setLocaleRawContent(ns, state._editLocale, text);
  return ns;
}

function autoFixLocaleStructures(targetNsId = null) {
  const targets = targetNsId
    ? state.namespaces.filter(ns => ns.id === targetNsId)
    : state.namespaces;
  let changed = 0;
  targets.forEach(ns => { changed += normalizeLocaleStructure(ns); });
  if (changed) refreshLocaleUiAfterStructureChange();
  return changed;
}

function splitAtNearestWord(text, startRatio, endRatio) {
  const source = String(text || '');
  if (!source.trim()) return ['', '', ''];
  const len = source.length;
  const clamp = n => Math.max(1, Math.min(len - 1, n));
  const snap = (idx, direction) => {
    const radius = 18;
    for (let d = 0; d <= radius; d += 1) {
      const probe = idx + d * direction;
      if (probe > 0 && probe < len && /\s/.test(source[probe])) return probe;
    }
    for (let d = 0; d <= radius; d += 1) {
      const probe = idx - d * direction;
      if (probe > 0 && probe < len && /\s/.test(source[probe])) return probe;
    }
    return idx;
  };
  let start = snap(clamp(Math.round(len * startRatio)), -1);
  let end = snap(clamp(Math.round(len * endRatio)), 1);
  if (end <= start) end = clamp(start + Math.max(1, Math.round(len * 0.18)));
  return [
    source.slice(0, start).trim(),
    source.slice(start, end).trim(),
    source.slice(end).trim(),
  ];
}

function shiftPlaceholdersInActiveEditor(nsName, afterIndex, delta) {
  if (!cm || cm.getOption('readOnly')) return false;
  const esc = nsName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\$\\{\\{\\s*${esc}\\.block_(\\d+)\\s*\\}\\}\\$`, 'g');
  const current = cm.getValue();
  const next = current.replace(re, (match, nStr) => {
    const idx = parseInt(nStr, 10);
    return idx > afterIndex ? PH_STR(nsName, idx + delta) : match;
  });
  if (next === current) return false;
  _suppressSrcModified = true;
  cm.setValue(next);
  setTimeout(() => { _suppressSrcModified = false; }, 0);
  updateEditorStats();
  if (state.srcCtx?.activeFile && !state.activeFileId) {
    state.srcCtx.modified = true;
    r.saveSourceBtn?.classList.remove('hidden');
    renderSrcFileTabs();
  }
  saveToLocalStorage();
  return true;
}

function splitSelectedLocaleBlockAcrossLocales() {
  const ns = flushLocaleEditorToState();
  if (!ns || !state._editLocale || !cmLocale) return;

  const selected = cmLocale.getSelection();
  if (!selected || !selected.trim()) {
    toast('Выделите фразу внутри одного {{блока}}, которую нужно вынести под ссылку', 'warning');
    return;
  }

  const text = cmLocale.getValue();
  const selStart = cmLocale.indexFromPos(cmLocale.getCursor('from'));
  const selEnd = cmLocale.indexFromPos(cmLocale.getCursor('to'));
  const blockRe = /\{\{([\s\S]*?)\}\}/g;
  let match;
  let blockIndex = -1;
  let activeBlock = null;
  while ((match = blockRe.exec(text)) !== null) {
    const innerStart = match.index + 2;
    const innerEnd = blockRe.lastIndex - 2;
    blockIndex += 1;
    if (selStart >= innerStart && selEnd <= innerEnd) {
      activeBlock = { index: blockIndex, raw: match[1], innerStart };
      break;
    }
  }

  if (!activeBlock) {
    toast('Выделение должно быть внутри одного {{блока}}', 'warning');
    return;
  }

  const startOffset = selStart - activeBlock.innerStart;
  const endOffset = selEnd - activeBlock.innerStart;
  const before = activeBlock.raw.slice(0, startOffset).trim();
  const middle = activeBlock.raw.slice(startOffset, endOffset).trim();
  const after = activeBlock.raw.slice(endOffset).trim();
  if (!before || !middle || !after) {
    toast('Для ссылки нужен текст до выделения, само выделение и текст после него', 'warning');
    return;
  }

  const startRatio = startOffset / Math.max(activeBlock.raw.length, 1);
  const endRatio = endOffset / Math.max(activeBlock.raw.length, 1);
  const pending = [];

  Object.keys(ns.locales).forEach(code => {
    const blocks = ns.locales[code] || [];
    const sourceBlock = String(blocks[activeBlock.index] || '');
    if (!sourceBlock.trim()) return;
    const parts = code === state._editLocale
      ? [before, middle, after]
      : splitAtNearestWord(sourceBlock, startRatio, endRatio);
    if (parts.some(part => !part)) return;
    pending.push({ code, parts });
  });

  const expectedLocales = Object.keys(ns.locales).filter(code => (ns.locales[code] || []).length > activeBlock.index);
  if (!pending.length || pending.length !== expectedLocales.length) {
    toast('Не удалось разрезать блоки: слишком короткие тексты в локалях', 'error');
    return;
  }

  pending.forEach(({ code, parts }) => {
    ns.locales[code].splice(activeBlock.index, 1, parts[0], parts[1], parts[2]);
    syncLocaleRawFromBlocks(ns, code);
  });

  const shifted = shiftPlaceholdersInActiveEditor(ns.name, activeBlock.index, 2);
  loadLocaleIntoLocaleCM(ns.id, state._editLocale);
  refreshLocaleUiAfterStructureChange();
  toast(`Блок_${PH_NUM(activeBlock.index)} разбит во всех локалях${shifted ? ', следующие плейсхолдеры сдвинуты' : ''}`, 'success');
}

function showMismatchModal(issues, nsName) {
  r.mismatchBody.innerHTML = `
    <div style="font-size:13px;color:var(--text-2);margin-bottom:8px">
      Namespace <strong>${escapeHtml(nsName)}</strong> — найдены расхождения в количестве блоков:
    </div>` +
    issues.map(i => {
      const icon = i.diff < 0 ? '❌' : '⚠️';
      const msg  = i.diff < 0
        ? `не хватает ${Math.abs(i.diff)} блоков (${i.n} вместо ${i.refN})`
        : `лишних ${i.diff} блоков (${i.n} вместо ${i.refN})`;
      return `<div class="validate-item ${i.diff < 0 ? 'error' : 'warn'}" style="font-size:12.5px">
        <span class="validate-icon">${icon}</span>
        <div class="validate-text">
          <strong>${escapeHtml(i.code.toUpperCase())}</strong>
          <span style="color:var(--text-2)"> vs ${i.refCode.toUpperCase()} — ${msg}</span>
        </div>
      </div>`;
    }).join('') + `
    <div style="font-size:12px;color:var(--text-2);margin-top:10px;line-height:1.45">
      Автоматические исправления отключены. В чате можно попросить сравнить проблемную локаль с EN — анализ ничего не изменит.
    </div>`;
  r.mismatchBackdrop.classList.remove('hidden');
  r.mismatchModal.classList.remove('hidden');
  validateLocales();
}

function closeMismatchModal() {
  r.mismatchBackdrop.classList.add('hidden');
  r.mismatchModal.classList.add('hidden');
}

r.closeMismatchBtn.addEventListener('click', closeMismatchModal);
r.closeMismatchOkBtn.addEventListener('click', closeMismatchModal);
r.mismatchBackdrop.addEventListener('click', closeMismatchModal);
// ═══════════════════════════════════════════════════════════════
// LOCALE TABS
// ═══════════════════════════════════════════════════════════════

function getAllLocaleCodes() {
  const codes = new Set();
  // Skip built-in namespaces — their locales (e.g. footer_upload with 23
  // languages) shouldn't pollute the locale tab bar. They resolve silently
  // when an active locale matches.
  state.namespaces.forEach(ns => {
    if (ns.builtin) return;
    // Defensive: ns.locales can be undefined / null after a broken save.
    // Try ns.locales → ns.localeRaw → empty, in that order.
    if (!ns.locales || typeof ns.locales !== 'object') {
      if (ns.localeRaw && typeof ns.localeRaw === 'object') {
        ns.locales = {};
        for (const c of Object.keys(ns.localeRaw)) {
          try { ns.locales[c] = parseTxt(ns.localeRaw[c]); } catch { ns.locales[c] = []; }
        }
        console.warn(`[locales] rebuilt ns.locales for "${ns.name}" from localeRaw — ${Object.keys(ns.locales).length} codes`);
      } else {
        ns.locales = {};
        console.warn(`[locales] namespace "${ns.name}" has neither locales nor localeRaw — treating as empty`);
      }
    }
    Object.keys(ns.locales).forEach(c => codes.add(c));
  });
  const all = [...codes];
  // Order: en first, ru second, then alphabetical
  const PRIORITY = { en: 0, ru: 1 };
  return all.sort((a, b) => {
    const pa = PRIORITY[a] ?? 2;
    const pb = PRIORITY[b] ?? 2;
    if (pa !== pb) return pa - pb;
    return a.localeCompare(b);
  });
}

function deleteLocaleEverywhere(code, opts = {}) {
  const affected = state.namespaces.filter(ns => !ns.builtin && ns.locales && ns.locales[code] !== undefined);
  if (!affected.length) { toast(`Локаль ${code} не найдена`, 'warning'); return false; }
  if (!opts.skipConfirm) {
    const names = affected.map(n => n.name).join(', ');
    if (!confirm(`Удалить локаль ${code.toUpperCase()} из: ${names}? Действие необратимо.`)) return false;
  }
  affected.forEach(ns => {
    delete ns.locales[code];
    if (ns.localeRaw) delete ns.localeRaw[code];
    if (ns.localeIssues) delete ns.localeIssues[code];
  });
  if (state.activeLocale === code) activateLocale('original');
  renderLocalesBar();
  renderNamespaceBar();
  saveToLocalStorage();
  toast(`Локаль ${code.toUpperCase()} удалена`, 'success');
  return true;
}

function deleteLocaleInNamespace(nsName, code, opts = {}) {
  const ns = state.namespaces.find(n => n.name === nsName);
  if (!ns || !ns.locales || ns.locales[code] === undefined) {
    toast(`Локаль ${nsName}/${code} не найдена`, 'warning'); return false;
  }
  if (!opts.skipConfirm && !confirm(`Удалить локаль ${code.toUpperCase()} из namespace «${ns.name}»?`)) return false;
  delete ns.locales[code];
  if (ns.localeRaw) delete ns.localeRaw[code];
  if (ns.localeIssues) delete ns.localeIssues[code];
  if (state.activeLocale === code && !getAllLocaleCodes().includes(code)) activateLocale('original');
  renderLocalesBar();
  renderNamespaceBar();
  saveToLocalStorage();
  toast(`Локаль ${ns.name}/${code} удалена`, 'success');
  return true;
}

function renderLocalesBar() {
  r.localeTabs.innerHTML = '';
  const origBtn = document.createElement('button');
  origBtn.className = 'locale-tab' + (state.activeLocale === 'original' ? ' active' : '');
  origBtn.dataset.locale = 'original';
  origBtn.textContent = 'Original';
  origBtn.addEventListener('click', () => activateLocale('original'));
  r.localeTabs.appendChild(origBtn);

  getAllLocaleCodes().forEach(code => {
    const btn = document.createElement('button');
    btn.className = 'locale-tab' + (state.activeLocale === code ? ' active' : '');
    btn.dataset.locale = code;

    const label = document.createElement('span');
    label.textContent = code.toUpperCase();

    const editBtn = document.createElement('span');
    editBtn.className = 'tab-edit';
    editBtn.title = 'Редактировать блоки';
    editBtn.textContent = '✎';
    editBtn.addEventListener('click', e => { e.stopPropagation(); openLocaleEdit(code); });

    const delBtn = document.createElement('span');
    delBtn.className = 'tab-edit tab-delete';
    delBtn.title = 'Удалить локаль';
    delBtn.textContent = '✕';
    delBtn.addEventListener('click', e => { e.stopPropagation(); deleteLocaleEverywhere(code); });

    btn.appendChild(label);
    btn.appendChild(editBtn);
    btn.appendChild(delBtn);
    btn.addEventListener('click', () => activateLocale(code));
    r.localeTabs.appendChild(btn);
  });

  applyLocaleValidationStyles();
}

function setActiveLocaleUi(code) {
  state.activeLocale = code;
  r.localeTabs.querySelectorAll('.locale-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.locale === code)
  );
}

function setSourcePreviewLocaleChrome(ctx, htmlLocale, loading = false) {
  if (!ctx) return;
  ctx.activeHtmlLocale = htmlLocale;
  const shown = htmlLocale === HTML_BASE_LOCALE ? 'Original' : htmlLocale.toUpperCase();
  r.previewLocaleLabel.textContent = loading ? `${shown} · загрузка…` : shown;
  r.previewRtlBadge.classList.toggle('hidden', !isRtlLocale(htmlLocale));
  renderCompiledLocaleControls();
}

async function syncSourcePreviewToLocale(code, previousTopLocale) {
  const ctx = state.srcCtx;
  if (!ctx) return;
  const htmlLocale = code === 'original' ? HTML_BASE_LOCALE : String(code || '').toLowerCase();
  const previousHtmlLocale = ctx.activeHtmlLocale || (previousTopLocale === 'original' ? HTML_BASE_LOCALE : previousTopLocale);
  const previousPayload = ctx.compiledHtml ? {
    locale: previousHtmlLocale,
    html: ctx.compiledHtml,
    detached: ctx.compiledHtmlDetached,
    localization: ctx.localization,
  } : null;

  if (ctx.viewingCompiledHtml) {
    if (!confirmDiscardHtmlDraft()) {
      setActiveLocaleUi(previousTopLocale);
      setSourcePreviewLocaleChrome(ctx, previousHtmlLocale);
      return;
    }
    setSourcePreviewLocaleChrome(ctx, htmlLocale, true);
    await showCompiledHtml(false, htmlLocale, { force: true });
    return;
  }

  const selectionId = ++_sourcePreviewLocaleRequest;
  const hadDirtySource = Boolean(ctx.modified && ctx.activeFile);
  const cached = ctx.compiledHtmlByLocale?.[htmlLocale] || null;
  setSourcePreviewLocaleChrome(ctx, htmlLocale, !cached || hadDirtySource);
  // Cancel an older code-html fetch that may have been started by the build
  // loop for the previously selected preview locale.
  ++_compiledHtmlRequest;
  if (cached) {
    useCompiledHtml(ctx, cached);
    setSourcePreviewLocaleChrome(ctx, htmlLocale, hadDirtySource);
    updatePreview();
  } else {
    // Never render the previously selected locale under the newly selected
    // label. Pug stays in the editor while the preview shows its loading state.
    ctx.compiledHtml = null;
    ctx.compiledHtmlDetached = false;
    ctx.localization = null;
    updatePreview();
  }

  try {
    // A locale click often happens immediately after inserting a placeholder,
    // before the 2s autosave fires. Persist and compile that exact Pug/Stylus
    // revision first; otherwise code-html would legitimately return old dist.
    if (hadDirtySource) {
      await saveCurrentSourceFile(null, { awaitBuild: true });
    }
    if (selectionId !== _sourcePreviewLocaleRequest || state.srcCtx !== ctx || ctx.activeHtmlLocale !== htmlLocale) return;
    // If a source build is already running, keep the cached last-successful
    // preview visible and read the requested locale only after dist is stable.
    const runningBuild = _sourceBuildPromise;
    if (runningBuild) await runningBuild;
    if (selectionId !== _sourcePreviewLocaleRequest || state.srcCtx !== ctx || ctx.activeHtmlLocale !== htmlLocale) return;

    let workspace = await refreshCodeWorkspace(ctx);
    let hasLocale = workspace.locales?.some(item => item.code === htmlLocale);
    if (!hasLocale) {
      const built = await rebuildSourceEmail({ keepSourceView: true, background: true });
      if (!built) throw new Error(ctx.lastBuildError || `Локаль ${htmlLocale} не собрана`);
      if (selectionId !== _sourcePreviewLocaleRequest || state.srcCtx !== ctx || ctx.activeHtmlLocale !== htmlLocale) return;
      workspace = await refreshCodeWorkspace(ctx);
      hasLocale = workspace.locales?.some(item => item.code === htmlLocale);
    }
    if (!hasLocale) throw new Error(`HTML-локаль ${htmlLocale.toUpperCase()} не найдена после сборки`);

    const res = await fetch(`/api/wb/code-html?brand=${encodeURIComponent(ctx.brand)}&mail=${encodeURIComponent(ctx.mail)}&locale=${encodeURIComponent(htmlLocale)}`);
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Не удалось загрузить HTML-локаль');
    if (selectionId !== _sourcePreviewLocaleRequest || state.srcCtx !== ctx || ctx.activeHtmlLocale !== htmlLocale) return;

    useCompiledHtml(ctx, data);
    setSourcePreviewLocaleChrome(ctx, htmlLocale);
    renderSrcFileTabs();
    updatePreview();
    updateCompiledLocalizationStatus(ctx, { notify: true });
  } catch (error) {
    if (selectionId !== _sourcePreviewLocaleRequest || state.srcCtx !== ctx) return;
    toast(`Не удалось открыть ${htmlLocale === HTML_BASE_LOCALE ? 'Original' : htmlLocale.toUpperCase()}: ${error.message}`, 'error');
    if (!cached) {
      setActiveLocaleUi(previousTopLocale);
      if (previousPayload) {
        useCompiledHtml(ctx, previousPayload);
        setSourcePreviewLocaleChrome(ctx, previousHtmlLocale);
      }
      updatePreview();
    }
  }
}

function activateLocale(code) {
  const prev = state.activeLocale;
  setActiveLocaleUi(code);
  if (state.srcCtx) {
    // Source Pug/Stylus remains editable. Only the compiled preview and its
    // locale selector follow the top locale tabs.
    syncEditorToLocale(code, prev);
    void syncSourcePreviewToLocale(code, prev);
    return;
  }
  const previewLocale = code;
  r.previewLocaleLabel.textContent = previewLocale === 'original' || previewLocale === HTML_BASE_LOCALE
    ? 'Original'
    : previewLocale.toUpperCase();
  r.previewRtlBadge.classList.toggle('hidden', !isRtlLocale(previewLocale));
  updatePreview();
  // ── Sync the HTML editor with the active locale ─────────────────────────
  // Original: edit the source (with ${{ ns.block_NN }}$ placeholders).
  // Any other locale: editor shows the localized HTML in read-only mode.
  syncEditorToLocale(code, prev);
}

let _originalEditorBackup = null;
function syncEditorToLocale(code, prev) {
  if (!cm) return;
  // Source-context uses its own built-locale selector. Its HTML is already
  // localized by build-mail and source Pug/Stylus must never be substituted.
  if (state.srcCtx) return;
  if (code === 'original') {
    if (_originalEditorBackup !== null) {
      cm.operation(() => {
        const last = cm.lastLine();
        const lastCh = cm.getLine(last)?.length ?? 0;
        cm.replaceRange(_originalEditorBackup, { line: 0, ch: 0 }, { line: last, ch: lastCh });
      });
      cm.setOption('readOnly', false);
      _originalEditorBackup = null;
      try { cm.refresh(); } catch {}
    }
    return;
  }
  // Switching FROM original → save the current source so we can restore it later.
  if (_originalEditorBackup === null) {
    _originalEditorBackup = cm.getValue();
  } else {
    // Already had a backup — we're switching locale-to-locale (e.g. UR → TL).
    // Editor currently holds the PREVIOUS locale's substituted HTML, not source.
    // Temporarily restore the source so getRenderedHtml(true) sees placeholders.
    cm.operation(() => {
      const last = cm.lastLine();
      const lastCh = cm.getLine(last)?.length ?? 0;
      cm.replaceRange(_originalEditorBackup, { line: 0, ch: 0 }, { line: last, ch: lastCh });
    });
  }
  // Build localized HTML and put it in the editor read-only.
  const localized = getRenderedHtml(true);
  if (localized && localized.trim()) {
    cm.operation(() => {
      const last = cm.lastLine();
      const lastCh = cm.getLine(last)?.length ?? 0;
      cm.replaceRange(localized, { line: 0, ch: 0 }, { line: last, ch: lastCh });
    });
    cm.setOption('readOnly', true);
    try { cm.refresh(); } catch {}
  }
}

// ═══════════════════════════════════════════════════════════════
// NAMESPACE BAR
// ═══════════════════════════════════════════════════════════════

function ensureBuiltinNamespacesLast() {
  // footer_upload / soc-block-2 и прочие builtin всегда в конце списка,
  // чтобы рабочие namespace письма не приходилось искать за ними.
  const arr = state.namespaces || [];
  if (!arr.some(ns => ns?.builtin)) return;
  const user = arr.filter(ns => !ns?.builtin);
  const builtins = arr.filter(ns => ns?.builtin);
  state.namespaces = [...user, ...builtins];
}

function renderNamespaceBar() {
  ensureBuiltinNamespacesLast();
  if (!state.namespaces.length) { r.namespaceBar.classList.add('hidden'); return; }
  r.namespaceBar.classList.remove('hidden');
  r.namespaceBar.innerHTML = '';

  const label = document.createElement('span');
  label.className = 'ns-label';
  label.textContent = 'Namespaces:';
  r.namespaceBar.appendChild(label);

  // Встроенные namespace (footer_upload 🔒) — служебные, всегда в КОНЦЕ строки.
  // Обычные namespace идут первыми в своём порядке.
  const orderedNs = [
    ...state.namespaces.filter(ns => !ns.builtin),
    ...state.namespaces.filter(ns => ns.builtin),
  ];
  orderedNs.forEach(ns => {
    const blockCount = maxBlockCount(ns);
    const btn = document.createElement('button');
    btn.className = 'ns-btn';
    btn.title = ns.builtin
      ? `Встроенный namespace — нельзя удалить — ${ns.name}\n${ns.description || ''}`
      : `Скопировать плейсхолдеры — ${ns.name}`;
    if (ns.builtin) btn.classList.add('ns-btn-builtin');
    btn.innerHTML = ns.builtin
      ? `<span class="ns-builtin-icon" title="Встроенный, нельзя удалить">🔒</span>
         <span>${escapeHtml(ns.name)}</span>
         <span class="ns-count">${blockCount} блоков</span>`
      : `<span>${escapeHtml(ns.name)}</span>
         <span class="ns-count">${blockCount} блоков</span>
         <span class="ns-btn-delete" title="Удалить namespace">✕</span>`;
    const delBtn = btn.querySelector('.ns-btn-delete');
    if (delBtn) delBtn.addEventListener('click', e => {
      e.stopPropagation(); deleteNamespace(ns.id);
    });
    btn.addEventListener('click', e => {
      if (e.target.closest('.ns-btn-delete')) return;
      openPhPicker(ns, btn);
    });
    r.namespaceBar.appendChild(btn);
  });
}

function maxBlockCount(ns) {
  return Object.values(ns.locales).reduce((m, b) => Math.max(m, b.length), 0);
}

// ═══════════════════════════════════════════════════════════════
// PLACEHOLDER PICKER
// ═══════════════════════════════════════════════════════════════

r.phPickerClose.addEventListener('click', () => r.phPicker.classList.add('hidden'));
document.addEventListener('click', e => {
  if (!r.phPicker.classList.contains('hidden') &&
      !r.phPicker.contains(e.target) && !e.target.closest('.ns-btn')) {
    r.phPicker.classList.add('hidden');
  }
});

function openPhPicker(ns, anchorEl) {
  const count = maxBlockCount(ns);
  r.phPickerTitle.textContent = ns.name;
  r.phPickerList.innerHTML = '';

  const previewBlocks = ns.locales['en'] || ns.locales[Object.keys(ns.locales)[0]] || [];

  for (let i = 0; i < count; i++) {
    // Format: ${{ ns.block_00 }}$ — 0-indexed, 2-digit
    const ph = PH_STR(ns.name, i);
    const preview = previewBlocks[i]
      ? previewBlocks[i].replace(/@@(.*?)@@/g,'$1').slice(0,40) + (previewBlocks[i].length > 40 ? '…' : '')
      : '';

    const item = document.createElement('div');
    item.className = 'ph-item';
    // Short label — namespace is already shown in the dropdown header.
    // Tooltip carries the full key for the curious.
    item.title = ph;
    item.innerHTML = `
      <span class="ph-item-code">block_${PH_NUM(i)}</span>
      <span class="ph-item-preview">${escapeHtml(preview)}</span>
      <span class="ph-item-copy">копировать</span>`;
    item.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(ph);
        toast(`✓ Скопировано block_${PH_NUM(i)}. Cmd+V вставит → следующий уйдёт в буфер`, 'success', 2200);
        // Auto-advance: after paste into editor, copy next placeholder.
        // FIX: previously used out-of-scope variables (nsName/blocks).
        armNextPlaceholder(ns.name, i, count);
        // Auto-close the picker after copy.
        try { r.phPicker.classList.add('hidden'); } catch {}
      } catch { toast('Буфер недоступен', 'error'); }
    });
    r.phPickerList.appendChild(item);
  }

  const rect = anchorEl.getBoundingClientRect();
  r.phPicker.style.top  = (rect.bottom + 4) + 'px';
  r.phPicker.style.left = rect.left + 'px';
  r.phPicker.classList.remove('hidden');
}


// ─── Placeholder clipboard cycling ────────────────────────────────────────
// After user copies a placeholder for a block, remember it. When they paste it
// into the editor (Cmd/Ctrl+V), automatically copy the NEXT placeholder of the
// same namespace into the clipboard, so they can keep pasting one after another.
let _lastCopiedPh = null; // { nsName, index, total }

function armNextPlaceholder(nsName, currentIndex, total) {
  _lastCopiedPh = { nsName, index: currentIndex, total };
}

document.addEventListener('paste', async (e) => {
  if (!_lastCopiedPh) return;
  // Defer the check: paste fires synchronously, focus may settle after.
  setTimeout(async () => {
    if (!_lastCopiedPh || !cm) return;
    // Also accept if the paste target was inside the editor's DOM, not just
    // strictly hasFocus().
    const target = e.target;
    const inEditor = (cm.getWrapperElement && cm.getWrapperElement().contains(target)) || (cm.hasFocus && cm.hasFocus());
    if (!inEditor) return;
    const { nsName, index, total } = _lastCopiedPh;
    const next = index + 1;
    if (next >= total) { _lastCopiedPh = null; return; }
    const nextPh = '${{ ' + nsName + '.block_' + String(next).padStart(2,'0') + ' }}$';
    try {
      await navigator.clipboard.writeText(nextPh);
      _lastCopiedPh = { nsName, index: next, total };
      toast(`В буфере: block_${String(next).padStart(2,'0')} (Cmd+V)`, 'info', 2000);
    } catch {}
  }, 50);
}, true);

// ═══════════════════════════════════════════════════════════════
// LOCALE EDIT MODAL
// ═══════════════════════════════════════════════════════════════

function openLocaleEdit(localeCode) {
  state._editLocale = localeCode;
  const nsWithLocale = state.namespaces.filter(ns => ns.locales[localeCode] !== undefined);
  if (!nsWithLocale.length) { toast('Локаль не найдена ни в одном namespace', 'error'); return; }
  state._editNsId = nsWithLocale[0].id;

  r.localeEditTitle.textContent = `${localeCode.toUpperCase()} — редактирование`;
  renderNsSwitcher(nsWithLocale);
  loadLocaleIntoLocaleCM(state._editNsId, localeCode);

  r.localeEditBackdrop.classList.remove('hidden');
  r.localeEditModal.classList.remove('hidden');

  initLocaleCM();
  // refresh after modal becomes visible
  setTimeout(() => {
    cmLocale?.refresh();
    cmLocale?.focus();
  }, 50);
}

function renderNsSwitcher(nsWithLocale) {
  r.nsSwitcher.innerHTML = '';
  if (nsWithLocale.length <= 1) return;
  nsWithLocale.forEach(ns => {
    const btn = document.createElement('button');
    btn.className = 'ns-switch-btn' + (ns.id === state._editNsId ? ' active' : '');
    btn.textContent = ns.name;
    btn.dataset.nsId = ns.id;
    btn.addEventListener('click', () => {
      state._editNsId = ns.id;
      r.nsSwitcher.querySelectorAll('.ns-switch-btn').forEach(b =>
        b.classList.toggle('active', b.dataset.nsId === ns.id)
      );
      loadLocaleIntoLocaleCM(ns.id, state._editLocale);
    });
    r.nsSwitcher.appendChild(btn);
  });
}

function loadLocaleIntoLocaleCM(nsId, localeCode) {
  const ns = getNs(nsId);
  if (!ns) return;
  const blocks = ns.locales[localeCode] || [];
  ensureLocaleMeta(ns);
  const text = ns.localeRaw?.[localeCode] ?? serializeTxt(blocks);

  if (cmLocale) {
    cmLocale.setValue(text);
    setTimeout(() => cmLocale.refresh(), 30);
  } else {
    // cmLocale not initialized yet — textarea fallback (initLocaleCM will read it)
    r.localeEditTextarea.value = text;
  }

  updateLocaleEditBadge(nsId, localeCode, blocks.length);
  updateLocaleEditHint(nsId, localeCode, blocks.length);
  renderLocaleKeyList(nsId, localeCode, blocks.length);
  validateTextareaBlocks(text);
}

function updateLocaleEditBadge(nsId, localeCode, count) {
  const ns = getNs(nsId);
  const codes = ns ? Object.keys(ns.locales) : [];
  const refCode = codes.find(c => c.startsWith('en')) || codes[0];
  const refCount = (refCode && ns?.locales[refCode]) ? ns.locales[refCode].length : null;

  if (refCount === null) {
    r.localeBlockBadge.textContent = `${count} блоков`;
    r.localeBlockBadge.className = 'block-count-badge';
  } else if (count === refCount) {
    r.localeBlockBadge.textContent = `✓ ${count} блоков`;
    r.localeBlockBadge.className = 'block-count-badge ok';
  } else if (count < refCount) {
    r.localeBlockBadge.textContent = `${count}/${refCount} — не хватает ${refCount - count}`;
    r.localeBlockBadge.className = 'block-count-badge error';
  } else {
    r.localeBlockBadge.textContent = `${count}/${refCount} — лишних ${count - refCount}`;
    r.localeBlockBadge.className = 'block-count-badge warning';
  }
}

function updateLocaleEditHint(nsId, localeCode, count) {
  if (!r.localeEditHintBlocks) return;
  const ns = getNs(nsId);
  const codes = ns ? Object.keys(ns.locales) : [];
  const refCode = codes.find(c => c.startsWith('en')) || codes[0];
  const refCount = refCode ? ns?.locales[refCode]?.length : null;
  r.localeEditHintBlocks.textContent = refCount != null
    ? `Всего блоков: ${count} / ${refCount} (ref: ${refCode?.toUpperCase()})`
    : `${count} блоков`;
}

function renderLocaleKeyList(nsId, localeCode, count) {
  if (!r.localeKeyList) return;
  const ns = getNs(nsId);
  if (!ns || !localeCode || !count) {
    r.localeKeyList.innerHTML = '';
    return;
  }
  r.localeKeyList.innerHTML = '';
  for (let i = 0; i < count; i += 1) {
    const ph = PH_STR(ns.name, i);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'locale-key-chip';
    btn.title = `Скопировать ключ ${ph}`;
    btn.innerHTML = `<span>block_${PH_NUM(i)}</span>`;
    const lintHit = (state.localeLint?.[localeCode] || []).filter(x => x.ns === ns.name && x.block === i);
    if (lintHit.length) {
      btn.dataset.lint = lintHit.some(x => x.severity === 'error') ? 'error' : 'warn';
      btn.title = `${lintHit.map(x => `${x.code}: ${x.message}`).join('\n')}\n— ${btn.title}`;
    }
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(ph);
        toast(`✓ block_${PH_NUM(i)} в буфере. Cmd+V → следующий уйдёт автоматически`, 'success', 2000);
        // FIX: previously used out-of-scope `blocks`. count is the right total.
        armNextPlaceholder(ns.name, i, count);
      } catch {
        toast('Буфер недоступен', 'error');
      }
    });
    r.localeKeyList.appendChild(btn);
  }
}

function validateTextareaBlocks(text) {
  const parsed = parseTxtDetailed(text);
  const hard = parsed.issues.filter(i => i.severity === 'error');
  const warns = parsed.issues.filter(i => i.severity !== 'error');
  if (!hard.length && !warns.length) {
    r.localeEditValidation.textContent = parsed.blocks.length ? `${parsed.blocks.length} блоков — всё ОК` : '';
    r.localeEditValidation.className = 'locale-edit-validation ok';
    return;
  }
  const first = [...hard, ...warns][0];
  const suffix = first?.line ? ` · строка ${first.line}` : '';
  r.localeEditValidation.textContent = `⚠ ${hard.length ? 'ошибки' : 'предупреждения'}: ${first?.message || 'проверьте TXT'}${suffix}`;
  r.localeEditValidation.className = `locale-edit-validation ${hard.length ? 'error' : 'warning'}`;
}

function closeLocaleEditModal() {
  r.localeEditBackdrop.classList.add('hidden');
  r.localeEditModal.classList.add('hidden');
  state._editNsId = null;
  state._editLocale = null;
}

r.closeLocaleEditBtn.addEventListener('click', closeLocaleEditModal);
r.cancelLocaleEditBtn.addEventListener('click', closeLocaleEditModal);
r.localeEditBackdrop.addEventListener('click', closeLocaleEditModal);

// TXT локали поменялся (сохранили, загрузили, удалили) → письмо из базы надо
// ПЕРЕСОБРАТЬ: его HTML уже содержит старые тексты, одной перерисовки превью
// мало. Раньше так и было: «поменял блок в EN — в письме не подтянулось».
let _txtRebuildTimer = null;
function scheduleRebuildAfterTxtChange(reason = '') {
  if (!state.srcCtx) return;
  clearTimeout(_txtRebuildTimer);
  _txtRebuildTimer = setTimeout(() => {
    if (!state.srcCtx) return;
    if (reason) toast(`${reason} · пересобираю письмо`, 'info', 1800);
    rebuildSourceEmail({ keepSourceView: true, background: true }).catch?.(() => {});
  }, 350);
}

r.saveLocaleEditBtn.addEventListener('click', () => {
  const text = cmLocale ? cmLocale.getValue() : r.localeEditTextarea.value;
  const ns = getNs(state._editNsId);
  if (!ns) return;
  const parsed = setLocaleRawContent(ns, state._editLocale, text);
  validateLocales();
  renderLocalesBar();
  updatePreview();
  saveToLocalStorage();
  toast(`${state._editLocale.toUpperCase()} сохранено — ${parsed.blocks.length} блоков`, parsed.issues.some(i => i.severity === 'error') ? 'warning' : 'success');
  closeLocaleEditModal();
  scheduleRebuildAfterTxtChange();
});

r.deleteLocaleBtn.addEventListener('click', () => {
  if (!confirm(`Удалить локаль ${state._editLocale?.toUpperCase()}?`)) return;
  const ns = getNs(state._editNsId);
  if (ns) {
    delete ns.locales[state._editLocale];
    if (ns.localeRaw) delete ns.localeRaw[state._editLocale];
    if (ns.localeIssues) delete ns.localeIssues[state._editLocale];
  }
  renderLocalesBar();
  renderNamespaceBar();
  validateLocales();
  if (state.activeLocale === state._editLocale) activateLocale('original');
  saveToLocalStorage();
  toast(`Локаль ${state._editLocale?.toUpperCase()} удалена`, 'success');
  closeLocaleEditModal();
  scheduleRebuildAfterTxtChange();
});

r.splitLocaleSelectionBtn?.addEventListener('click', splitSelectedLocaleBlockAcrossLocales);

// ═══════════════════════════════════════════════════════════════
// ADD LOCALE MANUALLY
// ═══════════════════════════════════════════════════════════════

r.addLocaleManualBtn.addEventListener('click', openAddLocaleModal);

function openAddLocaleModal() {
  r.newLocaleCode.value = '';
  r.newNsName.value = '';
  populateNsSelect();
  r.addLocaleBackdrop.classList.remove('hidden');
  r.addLocaleModal.classList.remove('hidden');
  r.newLocaleCode.focus();
}

function populateNsSelect() {
  r.newLocaleNs.innerHTML = '';
  const opt0 = document.createElement('option');
  opt0.value = '__new__'; opt0.textContent = '+ Новый namespace…';
  r.newLocaleNs.appendChild(opt0);
  state.namespaces.forEach(ns => {
    const opt = document.createElement('option');
    opt.value = ns.id; opt.textContent = ns.name;
    r.newLocaleNs.appendChild(opt);
  });
  if (state.namespaces.length) r.newLocaleNs.value = state.namespaces[0].id;
  updateNewNsRow();
}

r.newLocaleNs.addEventListener('change', updateNewNsRow);
function updateNewNsRow() {
  r.newNsRow.classList.toggle('hidden', r.newLocaleNs.value !== '__new__');
}

function closeAddLocaleModal() {
  r.addLocaleBackdrop.classList.add('hidden');
  r.addLocaleModal.classList.add('hidden');
}

r.closeAddLocaleBtn.addEventListener('click', closeAddLocaleModal);
r.cancelAddLocaleBtn.addEventListener('click', closeAddLocaleModal);
r.addLocaleBackdrop.addEventListener('click', closeAddLocaleModal);

r.confirmAddLocaleBtn.addEventListener('click', async () => {
  const code = r.newLocaleCode.value.trim().toLowerCase();
  if (!code) { r.newLocaleCode.focus(); toast('Введите код локали', 'warning'); return; }
  let ns;
  if (r.newLocaleNs.value === '__new__') {
    const requestedName = r.newNsName.value.trim() || code;
    const nsName = normalizeWorkbenchNamespaceName(requestedName, code);
    if (requestedName !== nsName) {
      toast(`Namespace «${requestedName}» исправлен на «${nsName}»`, 'warning', 3500);
    }
    ns = { id: `ns-${uid()}`, name: nsName, locales: {} };
    state.namespaces.push(ns);
  } else {
    ns = getNs(r.newLocaleNs.value);
  }
  if (!ns) return;
  if (!ns.locales[code]) {
    ns.locales[code] = [];
    syncLocaleRawFromBlocks(ns, code);
  }
  renderLocalesBar();
  renderNamespaceBar();
  saveToLocalStorage();
  closeAddLocaleModal();
  openLocaleEdit(code);
  toast(`Локаль ${code.toUpperCase()} создана`, 'success');
});

// ═══════════════════════════════════════════════════════════════
// EDITOR STATS
// ═══════════════════════════════════════════════════════════════

function updateEditorStats() {
  if (!cm) return;
  const val = cm.getValue();
  const lines = val ? val.split('\n').length : 0;
  // Count ${{...}}$ placeholders
  const blocks = (val.match(/\$\{\{[^}]*?\}\}\$/g) || []).length;
  r.statLines.textContent = `${lines} строк`;
  r.statBlocks.textContent = `${blocks} блоков`;
}

// ═══════════════════════════════════════════════════════════════
// PREVIEW
// ═══════════════════════════════════════════════════════════════

/**
 * Build the final rendered HTML for the current editor content + active locale + brand.
 * forExport=true  → clean HTML, no click scripts, no retkit spans (ready to copy/download)
 * forExport=false → preview HTML with clickable spans + interaction script
 */
// Remove preview-only artifacts the studio injects for editing (placeholder
// click-spans, pencil/inspector debug <style>/<script>). Used to keep the
// source clean when the inspector patches it and before saving — so a
// pencil edit can never persist debug markup into the email.
function stripPreviewArtifacts(html) {
  let s = String(html || '');
  s = s.replace(/<span\s+data-retkit-ph="[^"]*"[^>]*>([\s\S]*?)<\/span>/gi, '$1');
  s = s.replace(/<style>[\s\S]*?__retkit[\s\S]*?<\/style>/gi, '');
  s = s.replace(/<script>[\s\S]*?__retkit[\s\S]*?<\/script>/gi, '');
  s = s.replace(/<script>[\s\S]*?retkit-inspect-click[\s\S]*?<\/script>/gi, '');
  s = s.replace(/<div class="__retkit-edit-badge"[\s\S]*?<\/div>/gi, '');
  s = s.replace(/\s*class="__retkit-edit-hover-outline"/gi, '');
  s = s.replace(/\s*__retkit-edit-hover-outline/g, '');
  return s;
}

const TRANSPARENT_PREVIEW_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

function isUnsafePreviewUrl(url) {
  const v = String(url || '').trim();
  if (!v || v[0] === '#') return false;
  if (/^(?:data:|blob:|cid:|mailto:|tel:)/i.test(v)) return false;
  if (/^https?:\/\//i.test(v)) {
    try {
      return new URL(v).origin === window.location.origin;
    } catch {
      return true;
    }
  }
  if (v.startsWith('//')) return false;
  return true;
}

function sanitizeHtmlForPassivePreview(html) {
  let s = String(html || '');
  // The browser Basic Auth dialog is native and can be triggered by email HTML
  // running/loading same-origin relative resources inside the preview iframe.
  // Keep the visual email body, but remove executable/embed runtime and neutralize
  // relative resources. RetKit inspector scripts are added later by getRenderedHtml().
  s = s.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
  s = s.replace(/<script\b[^>]*\/?>/gi, '');
  s = s.replace(/<\s*(iframe|object|embed)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '');
  s = s.replace(/<\s*(iframe|object|embed)\b[^>]*\/?>/gi, '');
  s = s.replace(/<base\b[^>]*>/gi, '');
  s = s.replace(/<link\b(?=[^>]*\bhref\s*=\s*(['"])(.*?)\1)[^>]*>/gi, (tag, _q, href) => {
    return isUnsafePreviewUrl(href) ? '' : tag;
  });
  s = s.replace(/\s+on[a-z][\w:-]*\s*=\s*"[^"]*"/gi, '');
  s = s.replace(/\s+on[a-z][\w:-]*\s*=\s*'[^']*'/gi, '');
  s = s.replace(/\s+on[a-z][\w:-]*\s*=\s*[^\s>]+/gi, '');
  s = s.replace(/\s(src|poster|background)\s*=\s*(['"])(.*?)\2/gi, (m, attr, q, url) => {
    return isUnsafePreviewUrl(url) ? ` ${attr}=${q}${TRANSPARENT_PREVIEW_PIXEL}${q}` : m;
  });
  s = s.replace(/\ssrcset\s*=\s*(['"])(.*?)\1/gi, (m, q, value) => {
    const parts = String(value || '').split(',').map(x => x.trim()).filter(Boolean);
    const safe = parts.filter((part) => {
      const url = part.split(/\s+/)[0];
      return !isUnsafePreviewUrl(url);
    });
    return safe.length ? ` srcset=${q}${safe.join(', ')}${q}` : '';
  });
  return s;
}

function getRenderedHtml(forExport = false) {
  if (!cm) return '';
  let rawHtml;
  if (state.srcCtx?.viewingCompiledHtml) {
    rawHtml = cm.getValue().trim();
  } else if (state.srcCtx?.compiledHtml) {
    rawHtml = state.srcCtx.compiledHtml.trim();
  } else if (state.srcCtx) {
    // Source Pug/Stylus is not HTML. Wait for the background build instead of
    // writing source text into the preview iframe as if it were a document.
    rawHtml = '';
  } else {
    rawHtml = cm.getValue().trim();
  }
  if (!rawHtml) return '';

  let html = forExport ? rawHtml : sanitizeHtmlForPassivePreview(rawHtml);
  // Source-context HTML already came from build-mail for activeHtmlLocale.
  // The legacy top locale bar belongs to raw/imported HTML and must not apply a
  // second token substitution or RTL transform over a finished built locale.
  const isBuiltWorkspaceHtml = Boolean(state.srcCtx?.compiledHtml);
  const isLocale = !isBuiltWorkspaceHtml && state.activeLocale !== 'original';

  if (isLocale) {
    // Substitute placeholders — no click-wrap in export mode
    state.namespaces.forEach(ns => {
      const blocks = ns.locales[state.activeLocale];
      if (blocks) html = applyNamespaceLocale(html, ns.name, blocks, !forExport);
    });
  } else if (!forExport) {
    // Original mode: wrap raw ${{ }}$ placeholders in clickable spans (preview only).
    // ВАЖНО: токен внутри атрибута (href="${{ soc-block-2.block_00 }}$" и т.п.)
    // оборачивать нельзя — <span> внутри href разрывает якоря, и, например,
    // соцсети в Original рассыпались в столбик. Такие токены оставляем как есть.
    const phSource = html;
    html = html.replace(/\$\{\{\s*([a-zA-Z0-9_\-]+)\.block_(\d+)\s*\}\}\$/g, (match, ns, n, offset) => {
      if (!htmlOffsetIsTextPosition(phSource, offset)) return match;
      return `<span data-retkit-ph="${escapeHtml(ns)}.block_${n}" style="cursor:pointer;border-bottom:1px dashed rgba(96,165,250,.5);background:rgba(96,165,250,.06)">${escapeHtml(match)}</span>`;
    });
  }

  // Apply active brand tokens
  if (state.activeBrandId) {
    const brand = state.brands.find(b => b.id === state.activeBrandId);
    if (brand) html = applyBrandTokens(html, brand);
  }

  if (!forExport) {
    // Inject click → editor highlight listener
    const clickScript = `<script>
document.addEventListener('click',function(e){
  var link=e.target.closest('a[href]');
  if(link){ e.preventDefault(); e.stopPropagation(); }
  var el=e.target.closest('[data-retkit-ph]');
  if(el){window.parent.postMessage({type:'retkit-ph-click',ph:el.dataset.retkitPh},'*');return;}
  try{ if(window.parent&&window.parent.__retkitPreviewPick&&window.parent.__retkitPreviewPick(e)) return; }catch(_){}
  var block=e.target.closest('p,h1,h2,h3,h4,h5,h6,li,a')||e.target.closest('span,td,th,div');
  var blockHtml=block?(block.innerHTML||'').trim():'';
  var text='';
  var sel=window.getSelection&&window.getSelection();
  if(sel&&sel.toString().trim()) text=sel.toString().trim();
  if(!text){
    if(block){ text=(block.innerText||block.textContent||'').trim().replace(/\\s+/g,' '); }
    if(link){ text=(link.innerText||link.textContent||'').trim().replace(/\\s+/g,' '); }
    if(!text){
      var node=e.target;
      while(node&&node!==document.body){
        var t=(node.innerText||'').trim().replace(/\\s+/g,' ');
        if(t&&t.length>=2&&t.length<=300){text=t;break;}
        node=node.parentElement;
      }
    }
  }
  if(text) window.parent.postMessage({type:'retkit-text-click',text:text.slice(0,500),html:blockHtml.slice(0,4000)},'*');

},true);<\/script>`;
    // ── Pencil-mode overlay: opens parent-side inspector on click.
    // Triggers when EITHER the parent has flipped pencil mode ON (sent via
    // postMessage), OR the user holds Cmd/Ctrl (legacy alt-trigger).
    const editorOverlayScript = `<script>(function(){
      var pencilOn = false;
      window.addEventListener('message', function(ev){
        if(!ev||!ev.data)return;
        if(ev.data.type==='retkit-set-pencil'){ pencilOn = !!ev.data.on; document.documentElement.classList.toggle('__retkit-pencil-on', pencilOn); if(!pencilOn)__rkClearBox(); return; }
        if(ev.data.type==='retkit-highlight'){ var el=document.querySelector('[data-rk-chain="'+ev.data.depth+'"]'); __rkBox(el); return; }
        if(ev.data.type==='retkit-clear-highlight'){ __rkClearBox(); return; }
      }, false);
      function __snap(node){var cs=window.getComputedStyle(node);var bw=cs.borderTopWidth,bd=(bw==='0px'||cs.borderTopStyle==='none')?'':(bw+' '+cs.borderTopStyle+' '+cs.borderTopColor);return{tag:node.tagName.toLowerCase(),text:node.tagName==='IMG'?'':(node.innerText||node.textContent||'').trim().slice(0,500),outerHtml:node.outerHTML.slice(0,12000),computed:{color:cs.color,backgroundColor:cs.backgroundColor,fontSize:cs.fontSize,fontWeight:cs.fontWeight,textAlign:cs.textAlign,padding:cs.padding,borderRadius:cs.borderRadius,border:bd,lineHeight:cs.lineHeight,backgroundImage:cs.backgroundImage,bgAttr:(node.getAttribute&&node.getAttribute('background'))||''},src:node.tagName==='IMG'?node.getAttribute('src'):null,alt:node.tagName==='IMG'?node.getAttribute('alt'):null,href:node.tagName==='A'?node.getAttribute('href'):null};}
      function __rkClearBox(){var o=document.getElementById('__rk_box');if(o)o.remove();}
      function __px(v){return parseFloat(v)||0;}
      function __rkBox(el){
        __rkClearBox(); if(!el||!el.getBoundingClientRect) return;
        var r=el.getBoundingClientRect(), cs=window.getComputedStyle(el), sx=window.scrollX, sy=window.scrollY;
        var pt=__px(cs.paddingTop),pr=__px(cs.paddingRight),pb=__px(cs.paddingBottom),pl=__px(cs.paddingLeft);
        var mt=__px(cs.marginTop),mr=__px(cs.marginRight),mb=__px(cs.marginBottom),ml=__px(cs.marginLeft);
        var bt=__px(cs.borderTopWidth),brr=__px(cs.borderRightWidth),bb=__px(cs.borderBottomWidth),bl=__px(cs.borderLeftWidth);
        var L=r.left+sx,T=r.top+sy,W=r.width,H=r.height;
        var box=document.createElement('div'); box.id='__rk_box'; box.style.cssText='position:absolute;top:0;left:0;z-index:2147483646;pointer-events:none;';
        function rc(x,y,w,h,c){ if(w<=0||h<=0)return; var d=document.createElement('div'); d.style.cssText='position:absolute;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;background:'+c+';'; box.appendChild(d); }
        // margin (red)
        rc(L-ml,T-mt,W+ml+mr,mt,'rgba(255,60,60,.18)'); rc(L-ml,T+H,W+ml+mr,mb,'rgba(255,60,60,.18)');
        rc(L-ml,T,ml,H,'rgba(255,60,60,.18)'); rc(L+W,T,mr,H,'rgba(255,60,60,.18)');
        // border (blue)
        rc(L,T,W,bt,'rgba(40,110,255,.32)'); rc(L,T+H-bb,W,bb,'rgba(40,110,255,.32)');
        rc(L,T,bl,H,'rgba(40,110,255,.32)'); rc(L+W-brr,T,brr,H,'rgba(40,110,255,.32)');
        // padding (green)
        rc(L+bl,T+bt,W-bl-brr,pt,'rgba(0,200,90,.22)'); rc(L+bl,T+H-bb-pb,W-bl-brr,pb,'rgba(0,200,90,.22)');
        rc(L+bl,T+bt+pt,pl,H-bt-bb-pt-pb,'rgba(0,200,90,.22)'); rc(L+W-brr-pr,T+bt+pt,pr,H-bt-bb-pt-pb,'rgba(0,200,90,.22)');
        // content outline
        var c=document.createElement('div'); c.style.cssText='position:absolute;left:'+(L+bl+pl)+'px;top:'+(T+bt+pt)+'px;width:'+(W-bl-brr-pl-pr)+'px;height:'+(H-bt-bb-pt-pb)+'px;outline:1px dashed #ff7700;'; box.appendChild(c);
        document.body.appendChild(box);
      }
      document.addEventListener('click',function(e){
        var altKey = e.metaKey||e.ctrlKey;
        if(!pencilOn && !altKey) return;
        var t=e.target.closest('p,h1,h2,h3,h4,h5,h6,li,a,img,td,div');
        if(!t||t===document.body||t===document.documentElement)return;
        e.preventDefault();e.stopPropagation();
        Array.prototype.forEach.call(document.querySelectorAll('[data-rk-chain]'),function(x){x.removeAttribute('data-rk-chain');});
        var __chain=[];var __n=t;var __g=0;
        while(__n&&__n!==document.body&&__g<10){ __n.setAttribute('data-rk-chain',__g); __chain.push(__snap(__n)); __n=__n.parentElement; __g++; }
        __rkBox(t);
        window.parent.postMessage(Object.assign({type:'retkit-inspect-click',chain:__chain,depth:0,wasAltKey:altKey},__chain[0]),'*');
      },true);
    })();<\/script>`;
    // CSS injected so when pencil mode is on, hovering elements shows an outline.
    const pencilStyleScript = `<style>
      html.__retkit-pencil-on body { cursor: crosshair !important; }
      html.__retkit-pencil-on p:hover, html.__retkit-pencil-on h1:hover, html.__retkit-pencil-on h2:hover,
      html.__retkit-pencil-on h3:hover, html.__retkit-pencil-on h4:hover, html.__retkit-pencil-on h5:hover,
      html.__retkit-pencil-on h6:hover, html.__retkit-pencil-on li:hover, html.__retkit-pencil-on a:hover,
      html.__retkit-pencil-on img:hover, html.__retkit-pencil-on td:hover, html.__retkit-pencil-on div:hover {
        outline: 2px dashed #ff7700 !important; outline-offset: 1px !important;
      }
    </style>`;
    const __unusedOldOverlay = `<style>
      .__retkit-edit-badge{position:absolute;z-index:9999;width:22px;height:22px;border-radius:50%;background:#2563eb;color:#fff;display:flex;align-items:center;justify-content:center;font:600 13px/1 -apple-system,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(37,99,235,.45);user-select:none;pointer-events:auto;}
      .__retkit-edit-hover-outline{outline:2px dashed rgba(37,99,235,.55);outline-offset:1px;}
    </style><script>(function(){
      var badge=null,hoverEl=null,abs=function(el){var b=el.getBoundingClientRect();return{top:b.top+window.scrollY,left:b.left+window.scrollX,width:b.width};};
      var EDITABLE='p,h1,h2,h3,h4,h5,h6,li,a,img,td,div';var hideTimer=null;
      function cancelHide(){if(hideTimer){clearTimeout(hideTimer);hideTimer=null;}}
      function scheduleHide(){cancelHide();hideTimer=setTimeout(function(){if(badge){badge.remove();badge=null;}if(hoverEl){hoverEl.classList.remove('__retkit-edit-hover-outline');hoverEl=null;}},250);}
      function showBadge(el){if(badge)badge.remove();if(hoverEl)hoverEl.classList.remove('__retkit-edit-hover-outline');hoverEl=el;el.classList.add('__retkit-edit-hover-outline');var pos=abs(el);badge=document.createElement('div');badge.className='__retkit-edit-badge';badge.textContent='✎';badge.style.top=(pos.top-9)+'px';badge.style.left=(pos.left+pos.width-11)+'px';badge.title='Редактировать';badge.addEventListener('mouseenter',cancelHide);badge.addEventListener('mouseleave',scheduleHide);badge.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();cancelHide();var __snap=function(node){var cs=window.getComputedStyle(node);return{tag:node.tagName.toLowerCase(),text:node.tagName==='IMG'?'':(node.innerText||node.textContent||'').trim().slice(0,500),outerHtml:node.outerHTML.slice(0,12000),computed:{color:cs.color,backgroundColor:cs.backgroundColor,fontSize:cs.fontSize,fontWeight:cs.fontWeight,textAlign:cs.textAlign,padding:cs.padding,borderRadius:cs.borderRadius},src:node.tagName==='IMG'?node.getAttribute('src'):null,alt:node.tagName==='IMG'?node.getAttribute('alt'):null};};var __chain=[];var __n=el;var __g=0;while(__n&&__n!==document.body&&__g<8){__chain.push(__snap(__n));__n=__n.parentElement;__g++;}window.parent.postMessage(Object.assign({type:'retkit-inspect-click',chain:__chain,depth:0},__chain[0]),'*');});document.body.appendChild(badge);}
      document.addEventListener('mouseover',function(e){var t=e.target.closest(EDITABLE);if(t){cancelHide();showBadge(t);return;}if(!e.target.closest('.__retkit-edit-badge'))scheduleHide();},true);
      document.addEventListener('mouseout',function(e){if(e.relatedTarget&&(e.relatedTarget.closest&&e.relatedTarget.closest('.__retkit-edit-badge')))return;scheduleHide();},true);
    })();<\/script>`;
    if (/<\/body>/i.test(html)) {
      html = html.replace(/<\/body>/i, clickScript + editorOverlayScript + pencilStyleScript + '</body>');
    } else {
      html += clickScript + editorOverlayScript + pencilStyleScript;
    }
  }

  if (!isBuiltWorkspaceHtml && isRtlLocale(state.activeLocale)) html = applyRtl(html);

  return html;
}

function updatePreview() {
  if (!cm) return;
  const html = getRenderedHtml(false);
  if (!html) {
    // Editor cleared — bounce locale back to Original so user isn't stuck on a
    // stale localized read-only view of nothing.
    if (!state.srcCtx && state.activeLocale && state.activeLocale !== 'original') {
      try { activateLocale('original'); } catch {}
    }
    r.previewEmpty.classList.remove('hidden');
    r.previewEmpty.style.display = '';
    updateWeightBadge();
    hideBlocksCarousel();
    r.blocksCarouselToggleBtn?.classList.remove('active');
    r.blocksCarouselToggleBtn?.classList.add('hidden');
    return;
  }
  r.previewEmpty.classList.add('hidden');
  r.blocksCarouselToggleBtn?.classList.remove('hidden');
  const doc = r.previewFrame.contentDocument || r.previewFrame.contentWindow.document;
  doc.open(); doc.write(html); doc.close();
  wirePreviewFrameDragDrop();
  updateWeightBadge();
}

// Весы: вес готового письма текущей локали (без служебной разметки превью).
function updateWeightBadge() {
  const el = document.getElementById('statWeight');
  if (!el || !window.RetkitEmailWeight) return;
  let html = '';
  try { html = getRenderedHtml(true); } catch { html = ''; }
  window.RetkitEmailWeight.paint(el, html);
}

/**
 * Replace ${{nsName.block_N}}$ with actual block text.
 * wrapForClick=true: wrap in a span for click→highlight.
 * @@text@@ → <b>text</b>
 */
function applyNamespaceLocale(html, nsName, blocks, wrapForClick) {
  const esc = nsName.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const re = new RegExp(`\\$\\{\\{\\s*${esc}\\.block_(\\d+)\\s*\\}\\}\\$`, 'g');
  const sourceHtml = html;
  return html.replace(re, (match, nStr, offset) => {
    // 0-indexed: block_00 → blocks[0], block_01 → blocks[1] …
    const idx = parseInt(nStr, 10);
    if (idx >= 0 && idx < blocks.length) {
      const raw = blocks[idx];
      // Empty block → &nbsp; so the surrounding container keeps its dimensions.
      const text = (raw == null || raw === '') ? '&nbsp;' : boldify(raw);
      // Внутри атрибутов (href и т.п.) подставляем голое значение без <span> —
      // иначе разметка ломается. &nbsp;-заглушку в атрибут тоже не пишем.
      if (!htmlOffsetIsTextPosition(sourceHtml, offset)) return String(raw ?? '');
      return wrapForClick
        ? `<span data-retkit-ph="${escapeHtml(nsName)}.block_${PH_NUM(idx)}">${text}</span>`
        : text;
    }
    return match;
  });
}

/** true, если offset в html находится в текстовой позиции (не внутри тега/атрибута). */
function htmlOffsetIsTextPosition(html, offset) {
  return html.lastIndexOf('>', offset) >= html.lastIndexOf('<', offset);
}

function boldify(text) {
  return text.replace(/@@([\s\S]*?)@@/g, '<b>$1</b>');
}

// ─── RTL transform ─────────────────────────────────────────────────────────
// Один движок на студию, сборку базы и расширение RetKit: email-base/tools/rtl.js.
// В браузер он приходит как /rtl-core.js (сервер оборачивает тот же файл),
// поэтому превью арабской локали совпадает с тем, что сделает сборка и RTL Fix.
// Режим по умолчанию — document (полная арабизация).
function applyRtl(html, opts = {}) {
  if (!html || typeof html !== 'string') return html;
  const engine = window.RetKitRtlCore;
  if (!engine || typeof engine.applyRtl !== 'function') {
    console.warn('[rtl] /rtl-core.js не загрузился — превью без RTL');
    return html;
  }
  const lang = (typeof rtlLangForButton === 'function') ? rtlLangForButton() : 'ar';
  try {
    return engine.applyRtl(html, { mode: 'document', lang, ...opts });
  } catch (err) {
    if (err && err.code === 'RETKIT_RTL_MODE_CONFLICT') {
      // явный режим — вызывающий сам решает, что показать
      if (opts && opts.mode) throw err;
      // превью: письмо уже переведено в RTL другим режимом — показываем как есть
      return html;
    }
    console.warn('[rtl] apply failed:', err && err.message ? err.message : err);
    return html;
  }
}

// ─── Preview click → editor highlight ──────────────────────────
function cmHighlight(pos, posEnd, targetCm) {
  // Use the active editor (fullscreen or main)
  const activeCm = targetCm || getActiveCm() || cm;
  if (!activeCm) return;
  activeCm.setSelection(pos, posEnd);
  activeCm.scrollIntoView({ from: pos, to: posEnd }, 80);
  // Flash the editor pane border
  const paneEl = isFullscreenOpen() ? r.fullscreenCmWrap : r.editorPane;
  if (paneEl) {
    paneEl.style.boxShadow = '0 0 0 2px var(--accent)';
    setTimeout(() => { if (paneEl) paneEl.style.boxShadow = ''; }, 900);
  }
  activeCm.focus();
}

// ─── Preview click → exact source element (shared RetKit matcher) ─────────
// The preview script calls this first. It describes the clicked element (tag,
// its ordinal, img src, link href, background url, the exact text node) and
// resolves it with the same matcher RetKit for MoEngage uses. Returns true when
// it selected something; false lets the legacy text search run as before.
// Visual feedback is drawn in the parent page, never inside the preview DOM:
// PDF export and the pencil inspector read the preview DOM / outerHTML, so the
// preview document must stay byte-identical to what was rendered.
function markPreviewElement(el) {
  try {
    const frame = r.previewFrame;
    if (!el || !frame || typeof el.getBoundingClientRect !== 'function') return;
    const box = el.getBoundingClientRect();
    const frameBox = frame.getBoundingClientRect();
    let flash = document.getElementById('rkPreviewPickFlash');
    if (!flash) {
      flash = document.createElement('div');
      flash.id = 'rkPreviewPickFlash';
      flash.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483000;border:2px solid #4f7cff;border-radius:3px;box-shadow:0 0 0 3px rgba(79,124,255,.18);transition:opacity .35s ease;';
      document.body.appendChild(flash);
    }
    Object.assign(flash.style, {
      left: `${frameBox.left + box.left - 2}px`,
      top: `${frameBox.top + box.top - 2}px`,
      width: `${Math.max(4, box.width + 4)}px`,
      height: `${Math.max(4, box.height + 4)}px`,
      opacity: '1',
      display: 'block',
    });
    clearTimeout(markPreviewElement.timer);
    markPreviewElement.timer = setTimeout(() => {
      flash.style.opacity = '0';
      setTimeout(() => { flash.style.display = 'none'; }, 380);
    }, 1100);
  } catch {}
}

function resolvePreviewPickInSource(event, doc, code, sourceIsHtml) {
  const matcher = window.RetKitClickToSource;
  if (!matcher) return null;
  if (sourceIsHtml) return matcher.resolveClick(event, doc, code);

  // Pug/Stylus source: element ordinals do not exist, but literal URLs and
  // copy do. Try img src, link href, then the exact text node occurrence.
  const target = event.target?.nodeType === 1 ? event.target : event.target?.parentElement;
  if (!target) return null;
  const point = matcher.getPointTextFromClick(event, doc);
  const d = matcher.descriptorFromElement(target, doc, point);
  const literal = (needle, occurrence) => {
    if (!needle) return null;
    let start = matcher.findOccurrenceIndex(code, needle, occurrence || 0);
    if (start === -1 && occurrence) start = matcher.findOccurrenceIndex(code, needle, 0);
    return start === -1 ? null : { start, end: start + needle.length };
  };
  if (d.tag === 'IMG' && d.src) {
    const hit = literal(d.src, d.srcOccurrence);
    if (hit) return { kind: 'src', ...hit, descriptor: d };
  }
  const text = String(d.pointText || '').trim();
  if (text) {
    const hit = matcher.findTextOccurrenceRange(code, text, d.pointTextGlobalOccurrence || 0)
      || matcher.findTextOccurrenceRange(code, text, 0);
    if (hit) return { kind: 'pointText', ...hit, descriptor: d };
  }
  if (d.href) {
    const hit = literal(d.href, d.hrefOccurrence);
    if (hit) return { kind: 'href', ...hit, descriptor: d };
  }
  for (const url of d.backgroundUrls || []) {
    const hit = literal(url, 0);
    if (hit) return { kind: 'background', ...hit, descriptor: d };
  }
  return null;
}

window.__retkitPreviewPick = function retkitPreviewPick(event) {
  try {
    const doc = event?.target?.ownerDocument || event?.view?.document;
    const activeCm = getActiveCm() || cm;
    if (!doc || !activeCm) return false;
    const code = activeCm.getValue();
    if (!code) return false;
    // A text selection in the preview means "find this text": keep legacy flow.
    const selection = doc.getSelection?.();
    if (selection && String(selection).trim()) return false;
    const sourceIsHtml = !(state.srcCtx && !state.srcCtx.viewingCompiledHtml);
    const result = resolvePreviewPickInSource(event, doc, code, sourceIsHtml);
    if (!result) return false;
    const target = event.target?.nodeType === 1 ? event.target : event.target?.parentElement;
    markPreviewElement(target);
    cmHighlight(activeCm.posFromIndex(result.start), activeCm.posFromIndex(result.end), activeCm);
    return true;
  } catch (error) {
    console.warn('[RetKit] preview pick failed, falling back to text search', error);
    return false;
  }
};
// ─── end preview pick ───

window.addEventListener('message', e => {
  if (!e.data || !cm) return;

  // ── Placeholder click ─────────────────────────────────────────
  if (e.data.type === 'retkit-ph-click') {
    const ph = e.data.ph; // e.g. "nsName.block_3"
    if (!ph) return;
    const esc = ph.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const phRe = new RegExp('\\$\\{\\{\\s*' + esc + '\\s*\\}\\}\\$');
    const activeCm = getActiveCm() || cm;
    const code = activeCm.getValue();
    const match = phRe.exec(code);
    if (!match) return;
    const pos    = activeCm.posFromIndex(match.index);
    const posEnd = activeCm.posFromIndex(match.index + match[0].length);
    cmHighlight(pos, posEnd, activeCm);
    return;
  }

  // ── General text click ────────────────────────────────────────
  if (e.data.type === 'retkit-text-click') {
    const text = (e.data.text || '').trim();
    const activeCm = getActiveCm() || cm;
    const code = activeCm.getValue();
    const html = (e.data.html || '').trim();

    if (html && html.length >= 3) {
      const htmlCandidates = [
        html,
        html.replace(/&nbsp;/g, '\u00a0'),
        html.replace(/\s+/g, ' '),
      ].filter(Boolean);
      for (const candidate of htmlCandidates) {
        const htmlIdx = code.indexOf(candidate);
        if (htmlIdx !== -1) {
          const pos = activeCm.posFromIndex(htmlIdx);
          const posEnd = activeCm.posFromIndex(htmlIdx + candidate.length);
          cmHighlight(pos, posEnd, activeCm);
          return;
        }
      }
    }

    if (!text || text.length < 3) return;

    // Try exact match first
    let idx = code.indexOf(text);
    if (idx === -1) {
      // Try first 40 chars of the text (element may have child nodes)
      const short = text.slice(0, 40).trim();
      idx = code.indexOf(short);
    }
    if (idx === -1) {
      // Try a 5-word snippet from the middle of the text
      const words = text.split(/\s+/).filter(Boolean);
      const snippet = words.slice(0, Math.min(5, words.length)).join(' ');
      idx = code.indexOf(snippet);
    }
    if (idx === -1) {
      // Last resort: search in main cm if fullscreen active
      if (activeCm !== cm) {
        const mainCode = cm.getValue();
        let mainIdx = mainCode.indexOf(text);
        if (mainIdx === -1) mainIdx = mainCode.indexOf(text.slice(0, 40).trim());
        if (mainIdx !== -1) {
          const mLen = Math.min(text.length, mainCode.length - mainIdx);
          cmHighlight(cm.posFromIndex(mainIdx), cm.posFromIndex(mainIdx + mLen), cm);
          return;
        }
      }
      return; // not found anywhere
    }

    const matchLen = Math.min(text.length, code.length - idx);
    const pos    = activeCm.posFromIndex(idx);
    const posEnd = activeCm.posFromIndex(idx + matchLen);
    cmHighlight(pos, posEnd, activeCm);
  }
});

// Viewport buttons
document.querySelectorAll('.vp-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const vp = btn.dataset.vp;
    state.viewport = vp;
    document.querySelectorAll('.vp-btn').forEach(b => b.classList.toggle('active', b.dataset.vp === vp));
    r.previewFrame.className = vp === 'mobile' ? 'viewport-mobile' : 'viewport-desktop';
    Object.assign(r.previewFrameWrap.style, vp === 'mobile'
      ? { display:'flex', justifyContent:'center', alignItems:'flex-start', background:'var(--bg)' }
      : { display:'', justifyContent:'', alignItems:'', background:'' }
    );
  });
});

// ═══════════════════════════════════════════════════════════════
// COPY / DOWNLOAD HTML
// ═══════════════════════════════════════════════════════════════

r.copyHtmlBtn.addEventListener('click', async () => {
  if (!cm) return;
  const ctx = state.srcCtx;
  let releaseReady = null;
  if (ctx) {
    releaseReady = await ensureHtmlReleaseReady(ctx);
    if (!releaseReady) return;
    if (state.srcCtx !== ctx) return;
  }
  // If a locale is active — copy the rendered (substituted) HTML, not raw placeholders
  const isLocale = state.activeLocale !== 'original';
  const codeLocale = ctx ? (ctx.activeHtmlLocale || HTML_BASE_LOCALE) : null;
  // Built locale HTML is already localized by the Pug pipeline. Do not run the
  // separately loaded TXT namespace substitution over it a second time.
  let text = codeLocale
    ? getReleaseSnapshotHtml(releaseReady, codeLocale)
    : (isLocale ? getRenderedHtml(true) : cm.getValue());
  if (!ctx) {
    releaseReady = await ensureHtmlReleaseReady(null, text);
    if (!releaseReady) return;
    text = getReleaseSnapshotHtml(releaseReady, HTML_BASE_LOCALE);
  }
  if (typeof text !== 'string') {
    toast('Экспорт отменён: проверенный HTML выбранной локали отсутствует', 'error', 5200);
    return;
  }
  const shownLocale = codeLocale === HTML_BASE_LOCALE ? 'Original' : (codeLocale || state.activeLocale);
  const label = (isLocale || codeLocale) ? `HTML (${shownLocale}) скопирован!` : 'HTML скопирован!';
  try { await navigator.clipboard.writeText(text); toast(label, 'success'); }
  catch { toast('Ошибка копирования', 'error'); }
});

r.downloadHtmlBtn.addEventListener('click', async () => {
  if (!cm) return;
  const ctx = state.srcCtx;
  let releaseReady = null;
  if (ctx) {
    releaseReady = await ensureHtmlReleaseReady(ctx);
    if (!releaseReady) return;
    if (state.srcCtx !== ctx) return;
  }
  const isLocale = state.activeLocale !== 'original';
  const codeLocale = ctx ? (ctx.activeHtmlLocale || HTML_BASE_LOCALE) : null;
  let text = codeLocale
    ? getReleaseSnapshotHtml(releaseReady, codeLocale)
    : (isLocale ? getRenderedHtml(true) : cm.getValue());
  if (!ctx) {
    releaseReady = await ensureHtmlReleaseReady(null, text);
    if (!releaseReady) return;
    text = getReleaseSnapshotHtml(releaseReady, HTML_BASE_LOCALE);
  }
  if (typeof text !== 'string') {
    toast('Экспорт отменён: проверенный HTML выбранной локали отсутствует', 'error', 5200);
    return;
  }
  const baseName = state.files.find(f => f.id === state.activeFileId)?.name || 'email.html';
  const fileName = codeLocale
    ? (codeLocale === HTML_BASE_LOCALE ? `${ctx.mail}.html` : `${ctx.mail}_${codeLocale}.html`)
    : isLocale
    ? baseName.replace(/\.html$/i, '') + `_${state.activeLocale}.html`
    : baseName;
  const blob = new Blob([text], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: url, download: fileName }).click();
  URL.revokeObjectURL(url);
  toast('HTML скачан', 'success');
});

// ═══════════════════════════════════════════════════════════════
// VALIDATION
// ═══════════════════════════════════════════════════════════════

function validateLocales() {
  const codes = getAllLocaleCodes();
  if (!codes.length) { r.validateBadge.classList.add('hidden'); applyLocaleValidationStyles(); return; }

  let totalErrors = 0;
  const localeStatus = {};

  state.namespaces.forEach(ns => {
    if (ns.builtin) return; // footer_upload и пр. служебные — не валидируем, не красим
    ensureLocaleMeta(ns);
    const nsCodes = Object.keys(ns.locales);
    const refCode = nsCodes.find(c => c.startsWith('en')) || nsCodes[0];
    const refN = ns.locales[refCode]?.length || 0;
    nsCodes.forEach(code => {
      const n = ns.locales[code].length;
      let status = n < refN ? 'error' : n > refN ? 'warning' : 'ok';
      const raw = ns.localeRaw?.[code];
      const parsedIssues = raw != null ? parseTxtDetailed(raw).issues : (ns.localeIssues?.[code] || []);
      if (parsedIssues.some(i => i.severity === 'error')) status = 'error';
      else if (parsedIssues.length && status === 'ok') status = 'warning';
      if (status === 'error') totalErrors++;
      const prev = localeStatus[code] || 'ok';
      if (status === 'error' || (status === 'warning' && prev === 'ok')) localeStatus[code] = status;
      else if (!localeStatus[code]) localeStatus[code] = status;
    });
  });

  // Same checker as RetKit for MoEngage (public/locale-lint.js): language and
  // alphabet, untranslated text, empty/missing blocks, {{vars}}, @@bold@@,
  // draft junk (lorem ipsum, TODO, placeholders), broken encoding.
  state.localeLint = lintLocalesOfNamespaces();
  for (const [code, list] of Object.entries(state.localeLint)) {
    const hasError = list.some(i => i.severity === 'error');
    if (hasError && localeStatus[code] !== 'error') { localeStatus[code] = 'error'; totalErrors++; }
    else if (!hasError && (localeStatus[code] || 'ok') === 'ok') localeStatus[code] = 'warning';
  }

  r.validateBadge.textContent = totalErrors;
  r.validateBadge.classList.toggle('hidden', totalErrors === 0);
  state._localeStatus = localeStatus;
  applyLocaleValidationStyles(localeStatus);
  renderLocaleLintList();
}

// «Не ошибка» — по набору локалей; тот же ключ у конструктора (один origin).
function localeLintIgnored(nsName) {
  try { const list = JSON.parse(localStorage.getItem(`retkit-lint-ignore:ns:${nsName}`) || '[]'); return Array.isArray(list) ? list : []; } catch { return []; }
}
function setLocaleLintIgnored(nsName, list) {
  try { localStorage.setItem(`retkit-lint-ignore:ns:${nsName}`, JSON.stringify([...new Set(list.filter(Boolean))])); } catch {}
  validateLocales();
}

/**
 * Список ошибок локалей в панели «HTML-аудит» (сверху): клик — локаль в превью
 * и её редактор на этом блоке; «игнор» — скрыть случай во всех локалях набора.
 */
function renderLocaleLintList() {
  const panel = document.getElementById('panel-validate');
  if (!panel) return;
  let box = document.getElementById('localeLintResults');
  if (!box) {
    box = document.createElement('div');
    box.id = 'localeLintResults';
    box.className = 'validate-results locale-lint-results';
    panel.insertBefore(box, document.getElementById('validateResults'));
    box.addEventListener('click', (e) => {
      const ign = e.target.closest('[data-lint-ignore]');
      const all = Object.values(state.localeLint || {}).flat();
      if (ign) { const x = all[Number(ign.dataset.lintIgnore)]; if (x) setLocaleLintIgnored(x.ns, [...localeLintIgnored(x.ns), x.key]); return; }
      const unhide = e.target.closest('[data-lint-unhide]');
      if (unhide) { setLocaleLintIgnored(unhide.dataset.lintUnhide, []); return; }
      const row = e.target.closest('[data-lint-issue]');
      if (row) revealLocaleLintIssue(all[Number(row.dataset.lintIssue)]);
    });
  }
  const all = Object.values(state.localeLint || {}).flat();
  const hiddenNs = state.namespaces.filter(ns => !ns.builtin && localeLintIgnored(ns.name).length);
  if (!all.length && !hiddenNs.length) { box.innerHTML = ''; return; }
  const rows = all.slice(0, 80).map((x, n) => `<div class="validate-item ${x.severity === 'error' ? 'error' : 'warn'} locale-lint-row" data-lint-issue="${n}" title="Открыть локаль на этом месте">
      <span class="validate-icon">${x.severity === 'error' ? '❌' : '⚠️'}</span>
      <div class="validate-text"><b>${escapeHtml(String(x.locale).toUpperCase())}</b> ${typeof x.block === 'number' ? `block_${PH_NUM(x.block)}` : 'локаль'} — ${escapeHtml(x.code)}: ${escapeHtml(x.message)}${x.sample ? ` «${escapeHtml(x.sample)}»` : ''}</div>
      <button type="button" class="locale-lint-ignore" data-lint-ignore="${n}" title="Это не ошибка — скрыть этот случай во всех локалях набора">☐ игнор</button>
    </div>`).join('');
  const hidden = hiddenNs.map(ns => `<div class="validate-item ok" style="opacity:.75"><div class="validate-text">«${escapeHtml(ns.name)}»: скрыто как «не ошибка» — ${localeLintIgnored(ns.name).length}</div><button type="button" class="locale-lint-ignore" data-lint-unhide="${escapeHtml(ns.name)}">Показать скрытые</button></div>`).join('');
  box.innerHTML = `<div style="margin-bottom:8px;font-size:11.5px;color:var(--text-2)">Проверка локалей: <strong style="color:var(--danger)">${all.filter(x => x.severity === 'error').length}</strong> ошибок · <strong style="color:#f59e0b">${all.filter(x => x.severity !== 'error').length}</strong> предупреждений</div>${rows}${all.length > 80 ? `<div class="validate-item">… ещё ${all.length - 80}</div>` : ''}${hidden}`;
}

function revealLocaleLintIssue(x) {
  if (!x) return;
  const ns = state.namespaces.find(n => n.name === x.ns);
  if (!ns || !ns.locales?.[x.locale]) return;
  try { activateLocale(x.locale); } catch {}
  openLocaleEdit(x.locale);
  if (state._editNsId !== ns.id) { state._editNsId = ns.id; loadLocaleIntoLocaleCM(ns.id, x.locale); }
  if (typeof x.block !== 'number') return;
  setTimeout(() => {
    if (!cmLocale) return;
    const text = cmLocale.getValue();
    const re = /\{\{([\s\S]*?)\}\}/g;
    let m; let i = 0;
    while ((m = re.exec(text)) !== null) {
      if (i === x.block) {
        const from = cmLocale.posFromIndex(m.index + 2);
        const to = cmLocale.posFromIndex(m.index + m[0].length - 2);
        cmLocale.setSelection(from, to);
        cmLocale.scrollIntoView({ from, to }, 120);
        cmLocale.focus();
        return;
      }
      i += 1;
    }
  }, 120);
}

/** { [locale]: [{ ns, block, code, severity, message, sample }] } for every own namespace. */
function lintLocalesOfNamespaces() {
  const lint = window.RetKitLocaleLint;
  const out = {};
  if (!lint) return out;
  state.namespaces.forEach(ns => {
    if (ns.builtin || !ns.locales || Object.keys(ns.locales).length < 2) return;
    const refCode = ns.referenceLocale && ns.locales[ns.referenceLocale] ? ns.referenceLocale : undefined;
    let result;
    try { result = lint.lint({ locales: ns.locales, refCode, ignore: localeLintIgnored(ns.name) }); }
    catch (e) { console.warn('[locale-lint]', ns.name, e); return; }
    for (const issue of result.issues) (out[issue.locale] ||= []).push({ ns: ns.name, ...issue });
  });
  return out;
}

function applyLocaleValidationStyles(localeStatus = state._localeStatus || {}) {
  r.localeTabs.querySelectorAll('.locale-tab[data-locale]').forEach(tab => {
    const code = tab.dataset.locale;
    if (code === 'original') return;
    const s = localeStatus[code];
    if (s === 'error')   tab.dataset.valid = 'error';
    else if (s === 'warning') tab.dataset.valid = 'warning';
    else delete tab.dataset.valid;
    // Why the tab is red: the locale check, line by line (block_NN as in the editor).
    const issues = state.localeLint?.[code] || [];
    if (issues.length) {
      const lines = issues.slice(0, 12).map(i => `${i.severity === 'error' ? '●' : '○'} ${i.block === null || i.block === undefined ? 'локаль' : (typeof i.block === 'number' ? `block_${PH_NUM(i.block)}` : i.block)} — ${i.code}: ${i.message}${i.sample ? ` «${i.sample}»` : ''}`);
      if (issues.length > 12) lines.push(`… ещё ${issues.length - 12}`);
      tab.title = `${code.toUpperCase()}: проверка локали (список, переход и «игнор» — внизу, панель «HTML-аудит»)\n${lines.join('\n')}`;
    } else tab.removeAttribute('title');
  });
}

function runHtmlAudit() {
  const html = cm?.getValue() || '';
  if (!html.trim()) {
    r.validateResults.innerHTML = '<div class="panel-empty">Откройте HTML файл для аудита</div>';
    r.validateBadge.classList.add('hidden');
    return;
  }

  const issues = [];
  const ok = [];

  // Parse into a DOM for structural checks
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  // 1. Images without alt
  const imgs = doc.querySelectorAll('img');
  imgs.forEach((img, i) => {
    const src = img.getAttribute('src') || '';
    const alt = img.getAttribute('alt');
    if (alt === null) {
      issues.push({ level:'error', msg: `&lt;img&gt; без alt: <code>${escapeHtml(src.slice(0,60) || '(нет src)')}</code>` });
    } else if (alt === '') {
      ok.push(`img[alt=""] (декоративная) — src: <code>${escapeHtml(src.slice(0,50))}</code>`);
    }
  });
  if (imgs.length && !issues.find(i => i.msg.includes('img'))) {
    ok.push(`Все ${imgs.length} изображений имеют alt`);
  }

  // 2. Links without href or href="#"
  const links = doc.querySelectorAll('a');
  links.forEach(a => {
    const href = a.getAttribute('href');
    if (!href || href === '#') {
      const text = (a.textContent||'').trim().slice(0,40);
      issues.push({ level:'warn', msg: `Ссылка без href: <code>${escapeHtml(text||'(пустая)')}</code>` });
    }
  });
  if (links.length && !issues.find(i => i.msg.includes('ссылка') || i.msg.includes('Ссылка'))) {
    ok.push(`Все ${links.length} ссылок имеют href`);
  }

  // 3. Inline styles with px units on td/table (potential Outlook issues)
  const tds = doc.querySelectorAll('td[style], table[style]');
  let outlookStyleWarnings = 0;
  tds.forEach(el => {
    const s = el.getAttribute('style')||'';
    if (/border-radius/i.test(s)) {
      outlookStyleWarnings++;
    }
  });
  if (outlookStyleWarnings > 0) {
    issues.push({ level:'warn', msg: `border-radius на td/table (${outlookStyleWarnings} шт) — не работает в Outlook` });
  }

  // 4. Missing width on table/td (layout can break in email clients)
  const tables = doc.querySelectorAll('table');
  let tablesNoWidth = 0;
  tables.forEach(t => {
    if (!t.getAttribute('width') && !/(width\s*:)/i.test(t.getAttribute('style')||'')) {
      tablesNoWidth++;
    }
  });
  if (tablesNoWidth > 3) {
    issues.push({ level:'warn', msg: `${tablesNoWidth} таблиц без атрибута width — могут ехать в почтовых клиентах` });
  } else if (tables.length) {
    ok.push(`Таблицы: ${tables.length - tablesNoWidth}/${tables.length} имеют width`);
  }

  // 5. Empty src on img
  doc.querySelectorAll('img[src=""], img:not([src])').forEach(img => {
    issues.push({ level:'error', msg: `&lt;img&gt; с пустым src` });
  });

  // 6. Check for unclosed tags via rawHTML mismatch heuristic
  const openTags  = (html.match(/<(table|tr|td|div|span|p|a|b|strong|em|h[1-6])\b/gi)||[]).length;
  const closeTags = (html.match(/<\/(table|tr|td|div|span|p|a|b|strong|em|h[1-6])>/gi)||[]).length;
  if (Math.abs(openTags - closeTags) > 2) {
    issues.push({ level:'warn', msg: `Возможно незакрытые теги: ${openTags} открывающих vs ${closeTags} закрывающих` });
  } else {
    ok.push(`Баланс тегов ок (${openTags} open, ${closeTags} close)`);
  }

  // 7. Inline CSS (email-safe — good!)
  const inlineStyleCount = (html.match(/style\s*=/gi)||[]).length;
  ok.push(`Inline style атрибутов: ${inlineStyleCount}`);

  // 8. Check for <style> blocks (may not render in all clients)
  const styleBlocks = doc.querySelectorAll('head style, body style').length;
  if (styleBlocks > 0) {
    issues.push({ level:'info', msg: `&lt;style&gt; блоков: ${styleBlocks} — Gmail может их срезать` });
  }

  // 9. doctype
  if (!/<!doctype html/i.test(html)) {
    issues.push({ level:'warn', msg: 'Нет DOCTYPE' });
  } else {
    ok.push('DOCTYPE присутствует');
  }

  // 10. charset meta
  if (!doc.querySelector('meta[charset]') && !/<meta[^>]+charset/i.test(html)) {
    issues.push({ level:'warn', msg: 'Нет &lt;meta charset&gt;' });
  } else {
    ok.push('Charset задан');
  }

  // Build output
  const errorCount = issues.filter(i => i.level==='error').length;
  const warnCount  = issues.filter(i => i.level==='warn').length;
  const infoCount  = issues.filter(i => i.level==='info').length;
  const totalIssues = errorCount + warnCount + infoCount;

  // Update badge
  if (totalIssues > 0) {
    r.validateBadge.textContent = totalIssues;
    r.validateBadge.classList.remove('hidden');
    r.validateBadge.style.background = errorCount > 0 ? 'var(--danger)' : 'var(--warning,#f59e0b)';
  } else {
    r.validateBadge.classList.add('hidden');
  }

  const levelIcon = { error:'❌', warn:'⚠️', info:'ℹ️' };
  const levelClass = { error:'error', warn:'warn', info:'ok' };

  let out = `<div style="margin-bottom:10px;font-size:11.5px;color:var(--text-2)">
    Аудит HTML: <strong style="color:var(--danger)">${errorCount} ошибок</strong> ·
    <strong style="color:#f59e0b">${warnCount} предупреждений</strong> ·
    <strong style="color:var(--accent)">${infoCount} инфо</strong>
  </div>`;

  if (issues.length === 0) {
    out += `<div class="validate-item ok"><span class="validate-icon">✅</span>
      <div class="validate-text">Явных проблем не обнаружено</div></div>`;
  } else {
    issues.forEach(issue => {
      out += `<div class="validate-item ${levelClass[issue.level]}">
        <span class="validate-icon">${levelIcon[issue.level]}</span>
        <div class="validate-text">${issue.msg}</div>
      </div>`;
    });
  }

  if (ok.length) {
    out += `<div style="margin-top:10px;border-top:1px solid var(--border);padding-top:8px">
      <div style="font-size:11px;color:var(--text-3);margin-bottom:6px">✓ Проверки пройдены</div>`;
    ok.forEach(note => {
      out += `<div class="validate-item ok" style="opacity:.7">
        <span class="validate-icon" style="font-size:10px">✓</span>
        <div class="validate-text" style="font-size:11px">${escapeHtml(note)}</div>
      </div>`;
    });
    out += '</div>';
  }

  out += '<div id="clientSupportBox" style="margin-top:12px;border-top:1px solid var(--border);padding-top:10px"><div class="panel-empty">📬 Почтовые клиенты: проверяю…</div></div>';
  r.validateResults.innerHTML = out;
  renderClientSupport(html);
}

// ─── 📬 Почтовые клиенты: офлайн (caniemail, 48 клиентов) + глубже через Mailgun Code Analysis ───
function mailgunHeaders() {
  try { const a = JSON.parse(localStorage.getItem('retkit.mailgun') || 'null'); return a?.key ? { 'X-Mailgun-Key': a.key, 'X-Mailgun-Region': a.region || 'us' } : {}; } catch { return {}; }
}
function clientSupportJump(line) {
  if (!cm || !line) return;
  try { cm.setCursor({ line: Number(line) - 1, ch: 0 }); cm.scrollIntoView({ line: Number(line) - 1, ch: 0 }, 120); cm.focus(); } catch { /* не критично */ }
}
const CLIENTS_OFF_KEY = 'retkit.clients.off';
function clientsOff() { try { return JSON.parse(localStorage.getItem(CLIENTS_OFF_KEY) || '[]'); } catch { return []; } }
/** ⚙ Какие почтовые клиенты проверять: галочки по семействам, «Все» / «Только крупные». */
async function openClientPicker(html) {
  document.getElementById('clientPicker')?.remove();
  const data = await fetch('/api/inbox/client-catalog').then((r) => r.json()).catch(() => null);
  if (!data?.ok) return;
  const off = new Set(clientsOff());
  const families = {};
  for (const c of data.clients) (families[c.family] ||= []).push(c);
  const box = document.createElement('div');
  box.id = 'clientPicker';
  box.style.cssText = 'position:fixed;right:24px;bottom:90px;z-index:9999;width:min(560px,92vw);max-height:70vh;overflow:auto;background:var(--bg-1,#0f1722);color:var(--text-1,#e6edf7);border:1px solid var(--border,#334155);border-radius:12px;box-shadow:0 18px 40px rgba(0,0,0,.5);padding:12px 14px;font-size:12px';
  box.innerHTML = `<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px"><b>Какие клиенты проверять</b>
      <button type="button" class="btn-primary-sm" data-all>Все</button><button type="button" class="btn-primary-sm" data-major>Только крупные</button>
      <button type="button" data-x style="margin-left:auto;background:none;border:0;color:inherit;font-size:16px;cursor:pointer">×</button></div>
    <div style="columns:2;column-gap:16px">${Object.entries(families).map(([fam, list]) => `<div style="break-inside:avoid;margin-bottom:6px"><b style="font-size:11.5px">${escapeHtml(fam)}</b>${list.map((c) => `<label style="display:block;cursor:pointer;color:var(--text-2)"><input type="checkbox" data-cid="${c.id}"${off.has(c.id) ? '' : ' checked'}> ${escapeHtml(c.label)}${c.major ? ' ★' : ''}</label>`).join('')}</div>`).join('')}</div>
    <div style="display:flex;gap:8px;align-items:center;margin-top:8px"><span style="color:var(--text-3)">★ — крупные клиенты (там 🔴)</span><button type="button" class="btn-primary-sm" data-save style="margin-left:auto">Сохранить и проверить</button></div>`;
  document.body.appendChild(box);
  const boxes = () => [...box.querySelectorAll('[data-cid]')];
  box.querySelector('[data-x]').onclick = () => box.remove();
  box.querySelector('[data-all]').onclick = () => boxes().forEach((b) => { b.checked = true; });
  box.querySelector('[data-major]').onclick = () => boxes().forEach((b) => { b.checked = data.clients.find((c) => c.id === b.dataset.cid)?.major || false; });
  box.querySelector('[data-save]').onclick = () => {
    const next = boxes().filter((b) => !b.checked).map((b) => b.dataset.cid);
    try { localStorage.setItem(CLIENTS_OFF_KEY, JSON.stringify(next)); } catch { /* не критично */ }
    box.remove();
    renderClientSupport(html);
  };
}
async function renderClientSupport(html) {
  const box = document.getElementById('clientSupportBox');
  if (!box) return;
  const icon = { error: '❌', warn: '⚠️', info: 'ℹ️' };
  try {
    const res = await fetch('/api/inbox/client-support', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ html, exclude: clientsOff() }) });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    const rep = data.report;
    const main = rep.features.filter((f) => f.level !== 'info');
    const info = rep.features.filter((f) => f.level === 'info');
    const row = (f) => `<div class="validate-item ${f.level === 'error' ? 'error' : f.level === 'warn' ? 'warn' : 'ok'}"${f.line ? ` data-cs-line="${f.line}" style="cursor:pointer" title="Перейти к строке ${f.line}"` : ''}>
      <span class="validate-icon">${icon[f.level]}</span>
      <div class="validate-text"><b>${escapeHtml(f.title)}</b>${f.line ? ` <span style="color:var(--text-3)">стр. ${f.line}</span>` : ''} — не работает: ${escapeHtml((f.majorNone.length ? f.majorNone : f.none).slice(0, 8).join(', ') || '—')}${f.none.length > 8 ? ` и ещё ${f.none.length - 8}` : ''}${f.partial.length ? `<br><span style="color:var(--text-3)">частично: ${escapeHtml(f.partial.slice(0, 6).join(', '))}${f.partial.length > 6 ? '…' : ''}</span>` : ''}${f.progressive ? '<br><span style="color:var(--text-3)">клиент пропускает без вреда / обычно есть запасной вариант</span>' : ''}${f.notes?.length ? `<br><span style="color:var(--text-3)">${escapeHtml(f.notes[0]).slice(0, 220)}</span>` : ''}</div></div>`;
    box.innerHTML = `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">
        <b style="font-size:12px">📬 Почтовые клиенты</b><span style="font-size:11px;color:var(--text-2)">${escapeHtml(rep.summary)}</span>
        <button class="btn-primary-sm" id="csPickBtn" style="margin-left:auto" title="Выключить ненужные клиенты (выбор запоминается, агент проверяет так же)">⚙ Клиенты${clientsOff().length ? ` · выкл. ${clientsOff().length}` : ''}</button>
        <button class="btn-primary-sm" id="csDeepBtn" title="Mailgun Code Analysis: все клиенты и версии, по строкам кода (нужен ключ Mailgun — окно «📨 Инбокс-тест»)">🔬 Глубже (Mailgun)</button></div>
      ${main.length ? main.map(row).join('') : '<div class="validate-item ok"><span class="validate-icon">✅</span><div class="validate-text">Во всех крупных клиентах (Gmail, Apple Mail, Outlook, Yahoo, Samsung) код поддерживается</div></div>'}
      ${info.length ? `<details style="margin-top:6px"><summary style="font-size:11px;color:var(--text-3);cursor:pointer">ℹ️ Ещё ${info.length}: мелкие клиенты или безвредно (${escapeHtml(info.slice(0, 6).map((f) => f.title).join(', '))}…)</summary>${info.map(row).join('')}</details>` : ''}
      <div id="csDeep"></div>
      <div style="font-size:10.5px;color:var(--text-3);margin-top:6px">Данные: caniemail.com (${escapeHtml(rep.source)}). Клик по строке — к коду.</div>`;
    box.querySelectorAll('[data-cs-line]').forEach((el) => el.addEventListener('click', () => clientSupportJump(el.dataset.csLine)));
    box.querySelector('#csDeepBtn')?.addEventListener('click', () => runMailgunAnalysis(html));
    box.querySelector('#csPickBtn')?.addEventListener('click', () => openClientPicker(html));
  } catch (error) {
    box.innerHTML = `<div class="validate-item warn"><span class="validate-icon">⚠️</span><div class="validate-text">📬 Почтовые клиенты: проверка не удалась — ${escapeHtml(error.message)}</div></div>`;
  }
}
async function runMailgunAnalysis(html) {
  const out = document.getElementById('csDeep');
  const btn = document.getElementById('csDeepBtn');
  if (!out) return;
  if (btn) { btn.disabled = true; btn.textContent = '🔬 Mailgun проверяет…'; }
  out.innerHTML = '<div class="panel-empty">Mailgun Code Analysis: до 40 секунд…</div>';
  try {
    const res = await fetch('/api/inbox/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json', ...mailgunHeaders() }, body: JSON.stringify({ html }) });
    const data = await res.json();
    if (!data.ok) throw new Error(data.code === 'not_configured' ? 'Mailgun не подключён — вставьте ключ в окне «📨 Инбокс-тест» (нижняя панель), потом повторите' : (data.error || `HTTP ${res.status}`));
    const a = data.analysis;
    if (!a.finished) { out.innerHTML = `<div class="validate-item warn"><span class="validate-icon">⏳</span><div class="validate-text">Mailgun ещё считает (id ${escapeHtml(a.id)}) — нажмите «🔬 Глубже» ещё раз через минуту</div></div>`; return; }
    // Выключенные клиенты убираем и из ответа Mailgun («Outlook · Windows» ↔ outlook.windows).
    const offKeys = clientsOff().map((id) => id.split('.').map((p) => p.replace(/^(desktop|mobile)-webmail$/, 'web').replace(/^outlook-com$/, 'outlook.com').replace(/-.*$/, '')));
    const kept = (list) => list.filter((label) => { const l = label.toLowerCase(); return !offKeys.some(([fam, plat]) => l.includes(fam) && (!plat || l.includes(plat))); });
    for (const f of a.features) { f.none = kept(f.none); f.partial = kept(f.partial); }
    const bad = a.features.filter((f) => f.none.length || f.partial.length);
    out.innerHTML = `<div style="margin-top:8px;font-size:11.5px;font-weight:600">🔬 Mailgun Code Analysis: фич в коде ${a.features.length}, с ограничениями ${bad.length}</div>`
      + (bad.length ? bad.slice(0, 40).map((f) => `<div class="validate-item ${f.none.length ? 'warn' : 'ok'}"${f.lines[0] ? ` data-cs-line="${f.lines[0]}" style="cursor:pointer"` : ''}><span class="validate-icon">${f.none.length ? '⚠️' : 'ℹ️'}</span><div class="validate-text"><b>${escapeHtml(f.name)}</b>${f.lines.length ? ` <span style="color:var(--text-3)">стр. ${f.lines.slice(0, 4).join(', ')}</span>` : ''}${f.none.length ? ` — не работает: ${escapeHtml(f.none.slice(0, 8).join(', '))}${f.none.length > 8 ? ` и ещё ${f.none.length - 8}` : ''}` : ''}${f.partial.length ? `<br><span style="color:var(--text-3)">частично: ${escapeHtml(f.partial.slice(0, 6).join(', '))}</span>` : ''}${f.notes[0] ? `<br><span style="color:var(--text-3)">${escapeHtml(f.notes[0]).slice(0, 220)}</span>` : ''}</div></div>`).join('') : '<div class="validate-item ok"><span class="validate-icon">✅</span><div class="validate-text">Ограничений не найдено</div></div>');
    out.querySelectorAll('[data-cs-line]').forEach((el) => el.addEventListener('click', () => clientSupportJump(el.dataset.csLine)));
  } catch (error) {
    out.innerHTML = `<div class="validate-item warn"><span class="validate-icon">⚠️</span><div class="validate-text">${escapeHtml(error.message)}</div></div>`;
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🔬 Глубже (Mailgun)'; }
  }
}

// Wire audit button
$('runAuditBtn')?.addEventListener('click', runHtmlAudit);

// ═══════════════════════════════════════════════════════════════
// EMAIL SOURCE FILE NAVIGATOR
// ═══════════════════════════════════════════════════════════════

const EXT_MODE = { pug: 'pug-with-placeholders', jade: 'pug-with-placeholders', styl: 'css-with-placeholders', css: 'css-with-placeholders', html: 'html-with-placeholders', htm: 'html-with-placeholders' };
const EXT_ICON = { pug: '🟠', jade: '🟠', styl: '🟢', css: '🟢', html: '🔵' };

// ─── Email block library (Pug templates) ────────────────────────
const EMAIL_BLOCKS = [
  {
    id: 'text',
    label: 'Текст',
    icon: '¶',
    color: '#3b82f6',
    pug: `\ntable.row.white-bg\n    tr\n        td.wrapper.last.offset-by-one\n            table.ten.columns\n                tr\n                    td.text-pad-small.pt20.pb20\n                        p.text Текст параграфа\n`,
    html: `\n<table class="row white-bg" width="100%" cellpadding="0" cellspacing="0"><tr><td class="wrapper last offset-by-one"><table class="ten columns" cellpadding="0" cellspacing="0"><tr><td class="text-pad-small pt20 pb20"><p class="text" style="margin:0;padding:0;">Текст параграфа</p></td></tr></table></td></tr></table>\n`,
  },
  {
    id: 'heading',
    label: 'Заголовок',
    icon: 'H1',
    color: '#f59e0b',
    pug: `\ntable.row.white-bg\n    tr\n        td.wrapper.last.offset-by-one\n            table.ten.columns\n                tr\n                    td.text-pad-small.pt20.pb10\n                        p.middle-title.center Заголовок блока\n`,
    html: `\n<table class="row white-bg" width="100%" cellpadding="0" cellspacing="0"><tr><td class="wrapper last offset-by-one"><table class="ten columns" cellpadding="0" cellspacing="0"><tr><td class="text-pad-small pt20 pb10" style="text-align:center;"><p class="middle-title" style="margin:0;padding:0;font-size:22px;font-weight:700;">Заголовок блока</p></td></tr></table></td></tr></table>\n`,
  },
  {
    id: 'cta-button',
    label: 'Кнопка CTA',
    icon: '▶',
    color: '#22c55e',
    pug: `\ntable.row.white-bg\n    tr\n        td.wrapper.last.offset-by-three.pt0\n            table.six.columns\n                tr\n                    td.pb40.text-pad-small.pt0\n                        .button-wrapper\n                            table.medium-button.radius\n                                tr\n                                    td.iq\n                                        a.butt(href="#" target="_blank") Кнопка\n`,
    html: `\n<table class="row white-bg" width="100%" cellpadding="0" cellspacing="0"><tr><td class="wrapper last" style="text-align:center;padding:20px 0 40px;"><table cellpadding="0" cellspacing="0" style="margin:0 auto;"><tr><td style="background:#2563eb;border-radius:4px;padding:12px 32px;"><a href="#" target="_blank" style="color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">Кнопка</a></td></tr></table></td></tr></table>\n`,
  },
  {
    id: 'image',
    label: 'Изображение',
    icon: '🖼',
    color: '#8b5cf6',
    pug: `\ntable.row.white-bg\n    tr\n        td.wrapper.last.pt0.offset-by-one\n            table.ten.columns\n                tr\n                    td.pb0.text-pad-small.pt20\n                        img.center(src="https://via.placeholder.com/580x200" width="580" alt="")\n`,
    html: `\n<table class="row white-bg" width="100%" cellpadding="0" cellspacing="0"><tr><td class="wrapper last offset-by-one" style="padding:20px 0 0;text-align:center;"><img src="https://via.placeholder.com/580x200" width="580" style="display:block;margin:0 auto;max-width:100%;" alt=""></td></tr></table>\n`,
  },
  {
    id: 'text-button',
    label: 'Текст + кнопка',
    icon: '¶▶',
    color: '#06b6d4',
    pug: `\ntable.row.white-bg\n    tr\n        td.wrapper.last.offset-by-one\n            table.ten.columns\n                tr\n                    td.text-pad-small.pt20.pb15\n                        p.text.center.pb15 Опишите действие, которое хотите предложить пользователю\ntable.row.white-bg\n    tr\n        td.wrapper.last.offset-by-three.pt0\n            table.six.columns\n                tr\n                    td.pb40.text-pad-small.pt0\n                        .button-wrapper\n                            table.medium-button.radius\n                                tr\n                                    td.iq\n                                        a.butt(href="#" target="_blank") Перейти\n`,
    html: `\n<table class="row white-bg" width="100%" cellpadding="0" cellspacing="0"><tr><td class="wrapper last offset-by-one" style="text-align:center;padding:20px 0 15px;"><p class="text" style="margin:0;padding:0 0 15px;">Опишите действие, которое хотите предложить пользователю</p><table cellpadding="0" cellspacing="0" style="margin:0 auto;"><tr><td style="background:#2563eb;border-radius:4px;padding:12px 32px;"><a href="#" target="_blank" style="color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">Перейти</a></td></tr></table></td></tr></table>\n`,
  },
  {
    id: 'two-cols',
    label: '2 колонки',
    icon: '⊞',
    color: '#ec4899',
    pug: `\ntable.row.white-bg\n    tr\n        td.wrapper.last.offset-by-one\n            table.ten.columns\n                tr\n                    td.five.sub-columns.text-pad-small.pt20.pb20\n                        p.text Левая колонка\n                    td.five.sub-columns.text-pad-small.pt20.pb20\n                        p.text Правая колонка\n`,
    html: `\n<table class="row white-bg" width="100%" cellpadding="0" cellspacing="0"><tr><td class="wrapper last offset-by-one"><table class="ten columns" cellpadding="0" cellspacing="0"><tr><td class="five sub-columns text-pad-small pt20 pb20" style="width:50%;vertical-align:top;"><p class="text" style="margin:0;padding:0;">Левая колонка</p></td><td class="five sub-columns text-pad-small pt20 pb20" style="width:50%;vertical-align:top;"><p class="text" style="margin:0;padding:0;">Правая колонка</p></td></tr></table></td></tr></table>\n`,
  },
  {
    id: 'divider',
    label: 'Разделитель',
    icon: '—',
    color: '#6e7681',
    pug: `\ntable.row.white-bg\n    tr\n        td.wrapper.last.offset-by-one\n            table.ten.columns\n                tr\n                    td.pt10.pb10\n                        table(width="100%" cellpadding="0" cellspacing="0")\n                            tr\n                                td(style="border-top: 1px solid #e0e0e0; font-size: 0; line-height: 0;") &nbsp;\n`,
    html: `\n<table class="row white-bg" width="100%" cellpadding="0" cellspacing="0"><tr><td class="wrapper last offset-by-one" style="padding:10px 0;"><table width="100%" cellpadding="0" cellspacing="0"><tr><td style="border-top:1px solid #e0e0e0;font-size:0;line-height:0;">&nbsp;</td></tr></table></td></tr></table>\n`,
  },
  {
    id: 'shell-white',
    label: 'Пустой контейнер',
    icon: '□',
    color: '#94a3b8',
    pug: `\ntable.row.brad-full.white-bg\n    tr\n        td.wrapper.last.offset-by-one\n            table.ten.columns\n                tr\n                    td.text-pad-small.pb44.pt44\n`,
    html: `\n<table class="row brad-full white-bg" width="100%" cellpadding="0" cellspacing="0"><tr><td class="wrapper last offset-by-one"><table class="ten columns" cellpadding="0" cellspacing="0"><tr><td class="text-pad-small pb44 pt44">&nbsp;</td></tr></table></td></tr></table>\n`,
  },
  {
    id: 'h12-spacer',
    label: 'h-12',
    icon: '12',
    color: '#64748b',
    pug: `\n.h-12 &nbsp;\n`,
    html: `\n<div class="h-12" style="height:12px;line-height:12px;font-size:12px;">&nbsp;</div>\n`,
  },
  {
    id: 'middle-title',
    label: 'Middle title',
    icon: 'T',
    color: '#f59e0b',
    pug: `\ntable.row.white-bg\n    tr\n        td.wrapper.last.offset-by-one\n            table.ten.columns\n                tr\n                    td.text-pad-small.pb16.pt24\n                        p.middle-title \${{ MAIL_ID.block_00 }}$\n`,
    html: `\n<table class="row white-bg" width="100%" cellpadding="0" cellspacing="0"><tr><td class="wrapper last offset-by-one"><table class="ten columns" cellpadding="0" cellspacing="0"><tr><td class="text-pad-small pb16 pt24"><p class="middle-title" style="margin:0;padding:0;">\${{ MAIL_ID.block_00 }}$</p></td></tr></table></td></tr></table>\n`,
  },
  {
    id: 'iq-button',
    label: 'IQ кнопка',
    icon: 'BTN',
    color: '#22c55e',
    pug: `\ntable.row.white-bg\n    tr\n        td.wrapper.last.pt20.pb40\n            table.w280(align="center")\n                tr\n                    td.butt.pb0\n                        a.butt-link(href="https://api.iqoption.com/v1/multi-links/asset-selector?category=binary-option&aff=7&afftrack=mail_MAIL_ID&retrack=mail_MAIL_ID" universal="true" target="_blank") open\n`,
    html: `\n<table class="row white-bg" width="100%" cellpadding="0" cellspacing="0"><tr><td class="wrapper last" style="padding:20px 0 40px;text-align:center;"><table class="w280" align="center" cellpadding="0" cellspacing="0"><tr><td class="butt pb0"><a class="butt-link" href="https://api.iqoption.com/v1/multi-links/asset-selector?category=binary-option&aff=7&afftrack=mail_MAIL_ID&retrack=mail_MAIL_ID" universal="true" target="_blank">open</a></td></tr></table></td></tr></table>\n`,
  },
  {
    id: 'asset-gray',
    label: 'Asset block',
    icon: '▣',
    color: '#8b5cf6',
    pug: `\ntable.row.white-bg\n    tr\n        td.wrapper.last.offset-by-one\n            table.ten.columns\n                tr\n                    td.text-pad-small.pb16.pt16\n                        a(href="https://api.iqoption.com/v1/multi-links/open-asset?aff=7&afftrack=mail_MAIL_ID&retrack=mail_MAIL_ID&type=digital-option&asset=1912" universal="true" target="_blank")\n                            .gray-block\n                                p.text-asset-block\n                                    img.asset-logo-2(src="https://fsms.quadcode.com/storage/public/d6/pb/kcjursrq72d918jg/gold.png")\n                                    | \${{ MAIL_ID.block_00 }}$\n`,
    html: `\n<table class="row white-bg" width="100%" cellpadding="0" cellspacing="0"><tr><td class="wrapper last offset-by-one"><table class="ten columns" cellpadding="0" cellspacing="0"><tr><td class="text-pad-small pb16 pt16"><a href="https://api.iqoption.com/v1/multi-links/open-asset?aff=7&afftrack=mail_MAIL_ID&retrack=mail_MAIL_ID&type=digital-option&asset=1912" universal="true" target="_blank"><div class="gray-block"><p class="text-asset-block" style="margin:0;padding:0;"><img class="asset-logo-2" src="https://fsms.quadcode.com/storage/public/d6/pb/kcjursrq72d918jg/gold.png" alt="">\${{ MAIL_ID.block_00 }}$</p></div></a></td></tr></table></td></tr></table>\n`,
  },
  {
    id: 'socials-3',
    label: 'Соцсети IQ',
    icon: 'SOC',
    color: '#f97316',
    pug: `\ntable.row\n    tr\n        td.wrapper.last.pt30\n            table.twelve.columns\n                tr\n                    td(align="center").pb0.center\n                        .socials.center\n                            a.first-link(href="\${{ socials-3.block_04 }}$" universal="true" target="_blank")\n                                img.soc-icon.fb(src="https://fsms.quadcode.com/storage/public/d5/ka/q8fvhhge5gv5vatg/tiktok-logo.png")\n                            a(href="\${{ socials-3.block_01 }}$" universal="true" target="_blank")\n                                img.soc-icon.twitter(src="https://fsms.iqoption.com/storage/public/cn/td/fri03qqv4qln7ve0/ig.png")\n                            a(href="\${{ socials-3.block_03 }}$" universal="true" target="_blank")\n                                img.soc-icon.you(src="https://fsms.iqoption.com/storage/public/cn/td/gb285cee2vclvjq0/yt.png")\n                            a.last-link(href="\${{ socials-3.block_05 }}$" universal="true" target="_blank")\n                                img.soc-icon.ig(src="https://fsms.quadcode.com/storage/public/d5/ka/rf7vhhge5gv5vau0/tg.png")\n`,
    html: `\n<table class="row" width="100%" cellpadding="0" cellspacing="0"><tr><td class="wrapper last pt30"><table class="twelve columns" cellpadding="0" cellspacing="0"><tr><td align="center" class="pb0 center"><div class="socials center"><a class="first-link" href="\${{ socials-3.block_04 }}$" universal="true" target="_blank"><img class="soc-icon fb" src="https://fsms.quadcode.com/storage/public/d5/ka/q8fvhhge5gv5vatg/tiktok-logo.png" alt=""></a><a href="\${{ socials-3.block_01 }}$" universal="true" target="_blank"><img class="soc-icon twitter" src="https://fsms.iqoption.com/storage/public/cn/td/fri03qqv4qln7ve0/ig.png" alt=""></a><a href="\${{ socials-3.block_03 }}$" universal="true" target="_blank"><img class="soc-icon you" src="https://fsms.iqoption.com/storage/public/cn/td/gb285cee2vclvjq0/yt.png" alt=""></a><a class="last-link" href="\${{ socials-3.block_05 }}$" universal="true" target="_blank"><img class="soc-icon ig" src="https://fsms.quadcode.com/storage/public/d5/ka/rf7vhhge5gv5vau0/tg.png" alt=""></a></div></td></tr></table></td></tr></table>\n`,
  },
  {
    id: 'spacer',
    label: 'Отступ',
    icon: '↕',
    color: '#6e7681',
    pug: `\ntable.row.white-bg\n    tr\n        td.wrapper.last.pt40.pb40\n            table.ten.columns\n                tr\n                    td &nbsp;\n`,
    html: `\n<table class="row white-bg" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:40px 0;">&nbsp;</td></tr></table>\n`,
  },
  {
    id: 'social',
    label: 'Соцсети',
    icon: '🔗',
    color: '#f97316',
    pug: `\ntable.row.white-bg\n    tr\n        td.wrapper.last.offset-by-one.pt20.pb20\n            table.ten.columns\n                tr\n                    td.text-pad-small\n                        .social-links.pb20\n                            a.soc-link(href="#" target="_blank" style="display:inline-block;margin:0 6px")\n                                img(src="https://i.imgur.com/9lEUnQH.png" width="30" alt="Facebook")\n                            a.soc-link(href="#" target="_blank" style="display:inline-block;margin:0 6px")\n                                img(src="https://i.imgur.com/p0SnKCk.png" width="30" alt="Instagram")\n`,
    html: `\n<table class="row white-bg" width="100%" cellpadding="0" cellspacing="0"><tr><td class="wrapper last offset-by-one" style="text-align:center;padding:20px 0;"><a href="#" target="_blank" style="display:inline-block;margin:0 6px;"><img src="https://i.imgur.com/9lEUnQH.png" width="30" alt="Facebook"></a><a href="#" target="_blank" style="display:inline-block;margin:0 6px;"><img src="https://i.imgur.com/p0SnKCk.png" width="30" alt="Instagram"></a></td></tr></table>\n`,
  },
  {
    id: 'logo',
    label: 'Лого',
    icon: '⬡',
    color: '#f97316',
    pug: `\ntable.row.bg-col\n    tr\n        td.wrapper.last.pt0.offset-by-one\n            table.ten.columns\n                tr\n                    td.pb0.text-pad-small\n                        a(href="#" target="_blank")\n                            img.logo.center(src="https://via.placeholder.com/140x40" width="140" alt="Logo")\n`,
    html: `\n<table class="row bg-col" width="100%" cellpadding="0" cellspacing="0"><tr><td class="wrapper last offset-by-one" style="text-align:center;padding:20px 0;"><a href="#" target="_blank"><img src="https://via.placeholder.com/140x40" width="140" alt="Logo" style="display:block;margin:0 auto;"></a></td></tr></table>\n`,
  },
];


// ─── Lazy-loaded base catalog blocks ─────────────────────────────────────
// EMAIL_BLOCKS above are the curated default set.
// "From base" cards come from /api/wb/block-catalog (data/block-catalog.json
// merged with data/block-snippets.json) — see scripts/extract-block-snippets.mjs.
let _catalogBlocksCache = null;
let _catalogBlocksLoading = null;

const CATALOG_KIND_META = {
  cta:           { icon: '▶',  color: '#22c55e' },
  hero:          { icon: '🖼', color: '#8b5cf6' },
  footer:        { icon: '⚓',  color: '#6e7681' },
  'feature-list':{ icon: '☰',  color: '#06b6d4' },
  image:         { icon: '🖼', color: '#a855f7' },
  text:          { icon: '¶',  color: '#3b82f6' },
};

async function loadCatalogBlocks() {
  if (_catalogBlocksCache) return _catalogBlocksCache;
  if (_catalogBlocksLoading) return _catalogBlocksLoading;
  _catalogBlocksLoading = (async () => {
    try {
      const res = await fetch('/api/wb/block-catalog');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const items = (json.items || []).filter(it => it.pug);
      const baseCards = items.map(it => {
        const meta = CATALOG_KIND_META[it.sectionKind] || { icon: '◧', color: '#94a3b8' };
        return {
          id: `base:${it.id}`,
          label: it.label || it.id,
          icon: meta.icon,
          color: meta.color,
          source: 'base',
          sourceFile: it.sourceFile,
          pug: it.pug,
          html: '', // generated on the fly via _pugToHtmlFallback when needed
          description: it.description || '',
          usageCount: it.usageCount || 0,
        };
      });
      // Also pull the imported/canonical block library (the 291 X_IQ blocks).
      let libCards = [];
      try {
        const libRes = await fetch('/api/blocks-library');
        if (libRes.ok) {
          const libJson = await libRes.json();
          const KIND_META = { ...CATALOG_KIND_META, header: { icon: '⬓', color: '#f59e0b' }, utility: { icon: '┄', color: '#94a3b8' } };
          libCards = (libJson.blocks || []).filter(b => b.pug && b.source !== 'base').map(b => {
            const meta = KIND_META[b.category] || { icon: '◧', color: '#94a3b8' };
            return {
              id: b.id,
              label: b.label || b.id,
              icon: meta.icon,
              color: meta.color,
              source: b.source || 'imported',
              pug: b.pug,
              styl: b.styl || '',
              slots: b.slots || [],
              placement: b.placement,
              category: b.category,
              html: '',
              description: b.description || '',
              usageCount: b.usageCount || 0,
            };
          });
        }
      } catch (e) { console.warn('[blocks] library load failed:', e.message); }
      // Library blocks first (richer, validated), then legacy base catalog.
      _catalogBlocksCache = [...libCards, ...baseCards];
      return _catalogBlocksCache;
    } catch (err) {
      console.warn('[blocks] catalog load failed:', err.message);
      _catalogBlocksCache = [];
      return _catalogBlocksCache;
    } finally {
      _catalogBlocksLoading = null;
    }
  })();
  return _catalogBlocksLoading;
}

function findBlockById(blockId) {
  if (!blockId) return null;
  let hit = EMAIL_BLOCKS.find(b => b.id === blockId);
  if (hit) return hit;
  if (_catalogBlocksCache) {
    hit = _catalogBlocksCache.find(b => b.id === blockId);
    if (hit) return hit;
  }
  return null;
}


function _makeBlockCard(block, klass) {
  const card = document.createElement('div');
  card.className = klass;
  card.draggable = true;
  card.dataset.blockId = block.id;
  card.title = block.description ? `${block.label} — ${block.description}` : `Вставить: ${block.label}`;
  const iconCls = klass === 'carousel-card' ? 'carousel-card-icon' : 'block-card-icon';
  const labelCls = klass === 'carousel-card' ? 'carousel-card-label' : 'block-card-label';
  card.innerHTML = `
      <span class="${iconCls}" style="color:${block.color}">${block.icon}</span>
      <span class="${labelCls}">${block.label}</span>
    ` + (block.source === 'base' ? '<span class="block-card-source-tag">base</span>' : '');
  card.addEventListener('click', () => insertEmailBlock(block));
  card.addEventListener('dragstart', e => {
    _activeDragBlockId = block.id;
    e.dataTransfer.setData('text/plain', block.id);
    e.dataTransfer.effectAllowed = 'copy';
    card.classList.add('dragging');
    requestAnimationFrame(() => _showBlockDropOverlay());
  });
  card.addEventListener('dragend', () => {
    _activeDragBlockId = null;
    card.classList.remove('dragging');
    _hideBlockDropOverlay();
  });
  return card;
}

let _blocksShelfOpen = false;
let _activeDragBlockId = null;  // Set during block card dragstart, cleared on dragend
let _dragDropLine = null;       // CodeMirror line being highlighted during drag
let _previewDropLineEl = null;  // Visual insertion line over the right preview
let _previewDropTargetEl = null; // Ghost outline of the block we're inserting near
let _previewFrameDropAbort = null;

function renderBlocksShelf() {
  const shelf = $('blocksShelf');
  const inner = $('blocksShelfInner');
  if (!shelf || !inner) return;
  inner.innerHTML = '';
  // Default curated cards
  EMAIL_BLOCKS.forEach(block => {
    const card = document.createElement('div');
    card.className = 'block-card';
    card.draggable = true;
    card.dataset.blockId = block.id;
    card.title = `Вставить: ${block.label}`;
    card.innerHTML = `
      <span class="block-card-icon" style="color:${block.color}">${block.icon}</span>
      <span class="block-card-label">${block.label}</span>
    `;
    // Click → insert at cursor
    card.addEventListener('click', () => insertEmailBlock(block));
    // Drag start
    card.addEventListener('dragstart', e => {
      _activeDragBlockId = block.id;
      // Use only a custom mime so CodeMirror's default drop handler can't
      // paste anything by itself. We drive insertion manually.
      e.dataTransfer.setData('application/x-retkit-block', block.id);
      try { e.dataTransfer.setData('text/plain', ''); } catch {}
      e.dataTransfer.effectAllowed = 'copy';
      card.classList.add('dragging');
      requestAnimationFrame(() => _showBlockDropOverlay());
    });
    card.addEventListener('dragend', () => {
      _activeDragBlockId = null;
      card.classList.remove('dragging');
      _hideBlockDropOverlay();
    });
    inner.appendChild(card);
  });

  // Async-render "From base" section.
  loadCatalogBlocks().then(items => {
    if (!items.length) return;
    const sep = document.createElement('div');
    sep.className = 'block-shelf-section-label';
    sep.textContent = 'Из базы';
    inner.appendChild(sep);
    items.forEach(block => inner.appendChild(_makeBlockCard(block, 'block-card')));
  });
}

// ── Right-panel carousel ───────────────────────────────────────────
let _carouselRendered = false;

function renderBlocksCarousel() {
  const track = r.blocksCarouselTrack;
  if (!track || _carouselRendered) return;
  _carouselRendered = true;
  track.innerHTML = '';
  EMAIL_BLOCKS.forEach(block => {
    const card = document.createElement('div');
    card.className = 'carousel-card';
    card.draggable = true;
    card.dataset.blockId = block.id;
    card.title = `Вставить: ${block.label}`;
    card.innerHTML = `
      <span class="carousel-card-icon" style="color:${block.color}">${block.icon}</span>
      <span class="carousel-card-label">${block.label}</span>
    `;
    card.addEventListener('click', () => insertEmailBlock(block));
    card.addEventListener('dragstart', e => {
      _activeDragBlockId = block.id;
      // Use only a custom mime so CodeMirror's default drop handler can't
      // paste anything by itself. We drive insertion manually.
      e.dataTransfer.setData('application/x-retkit-block', block.id);
      try { e.dataTransfer.setData('text/plain', ''); } catch {}
      e.dataTransfer.effectAllowed = 'copy';
      card.classList.add('dragging');
      requestAnimationFrame(() => _showBlockDropOverlay());
    });
    card.addEventListener('dragend', () => {
      _activeDragBlockId = null;
      card.classList.remove('dragging');
      _hideBlockDropOverlay();
    });
    track.appendChild(card);
  });

  // Async-render "From base" section.
  loadCatalogBlocks().then(items => {
    if (!items.length) return;
    const sep = document.createElement('div');
    sep.className = 'carousel-section-label';
    sep.textContent = 'Из базы';
    track.appendChild(sep);
    items.forEach(block => track.appendChild(_makeBlockCard(block, 'carousel-card')));
  });
}

function showBlocksCarousel() {
  renderBlocksCarousel();
  r.blocksCarousel?.classList.remove('hidden');
}

function hideBlocksCarousel() {
  r.blocksCarousel?.classList.add('hidden');
}

// ──────────────────────────────────────────────────────────────────

function insertEmailBlock(block, placement = {}) {
  const activeCm = getActiveCm();
  if (!activeCm) return;

  const ctx = state.srcCtx;

  // If currently viewing compiled HTML (read-only), switch to source first
  if (ctx?.viewingCompiledHtml) {
    const srcFile = findPrimaryMarkupSourceFile(ctx);
    if (srcFile) {
      loadSourceFile(srcFile).then(() => insertEmailBlock(block));
    } else {
      toast('Переключитесь на файл исходника для вставки блока', 'warning');
    }
    return;
  }

  const ext = ctx?.activeFile?.split('.').pop()?.toLowerCase();

  // Stylus/CSS files — don't insert HTML/Pug blocks there
  if (ext === 'styl' || ext === 'css') {
    toast('Переключитесь на .pug файл чтобы вставить блок', 'warning');
    return;
  }

  // Determine mode: Pug source or plain HTML
  const isPugMode = (ext === 'pug' || ext === 'jade');
  const isHtmlMode = !ctx || ext === 'html' || ext === 'htm' || (!isPugMode && !ext);

  // Get code to insert
  let code;
  if (isPugMode) {
    const mailId = ctx.mail.replace(/^mail-/, '');
    code = block.pug.replace(/MAIL_ID/g, mailId);
  } else if (isHtmlMode) {
    code = block.html || _pugToHtmlFallback(block);
    if (ctx?.mail) code = code.replace(/MAIL_ID/g, ctx.mail.replace(/^mail-/, ''));
  } else {
    toast('Неподдерживаемый формат файла для вставки блока', 'warning');
    return;
  }

  if (!code) { toast('Нет кода блока для этого режима', 'warning'); return; }

  const lastLine = activeCm.lastLine();
  const placementLine = Number.isInteger(placement.line)
    ? Math.max(0, Math.min(lastLine, placement.line))
    : null;

  // SAFETY: never overwrite the entire document. We always insert at a single
  // anchor point. If the editor is empty, prepend; otherwise insert at end-of-line.
  const totalLines = lastLine + 1;
  const docCharLen = activeCm.getValue().length;
  const safeInsertAt = (line, ch) => {
    activeCm.getDoc().replaceRange('\n' + code + '\n', { line, ch });
  };
  if (placement.before && placementLine !== null) {
    safeInsertAt(Math.max(0, placementLine), 0);
    activeCm.setCursor({ line: Math.max(0, placementLine + 1), ch: 0 });
  } else {
    const cursor = placementLine !== null ? { line: placementLine, ch: 0 } : activeCm.getCursor();
    const targetLine = (docCharLen === 0) ? 0
                     : (cursor.line === 0 && cursor.ch === 0) ? lastLine : cursor.line;
    const lineLen = activeCm.getLine(targetLine)?.length ?? 0;
    safeInsertAt(targetLine, lineLen);
    activeCm.setCursor({ line: targetLine + 1, ch: 0 });
  }
  activeCm.focus();

  toast(`✓ Вставлен блок: ${block.label}`, 'success', 1500);

  // In source mode, save/apply after the first-edit modal is resolved.
  if (ctx && (isPugMode || ext === 'html' || ext === 'htm')) {
    clearTimeout(_insertBlockRebuildTimer);
    _insertBlockRebuildTimer = setTimeout(async () => {
      if (_isBackupModalOpen()) return;
      if (!state.srcCtx?.modified) return;
      try {
        await saveCurrentSourceFile(activeCm.getValue());
      } catch (e) { warnSaveFailed('файл', e); }
    }, 800);
  }
}
let _insertBlockRebuildTimer = null;

function findPrimaryMarkupSourceFile(ctx) {
  if (!ctx) return null;
  const opened = Array.isArray(ctx.openedFiles) ? ctx.openedFiles : [];
  const active = ctx.activeFile && /\.(pug|jade|html?)$/i.test(ctx.activeFile) ? ctx.activeFile : null;
  if (active) return active;
  const openedMarkup = opened.find(path => /\.(pug|jade|html?)$/i.test(path));
  if (openedMarkup) return openedMarkup;
  return ctx.files?.find(f => f.ext === 'pug' || f.ext === 'jade')?.path
    || ctx.files?.find(f => f.ext === 'html' || f.ext === 'htm')?.path
    || null;
}

// Minimal fallback: wrap pug block code in a comment so user knows it's Pug-only
function _pugToHtmlFallback(block) {
  return block.html || `<!-- Block "${block.label}" is Pug-only. Switch to a Pug file to use it. -->`;
}

// ── Drag & drop helpers ───────────────────────────────────────────
function _clearDragDropLine() {
  if (_dragDropLine !== null) {
    const activeCm = getActiveCm();
    if (activeCm) { try { activeCm.removeLineClass(_dragDropLine, 'wrap', 'block-insert-line'); } catch {} }
    _dragDropLine = null;
  }
}

function _setDragDropLine(lineNo) {
  const activeCm = getActiveCm();
  if (!activeCm) return;
  _clearDragDropLine();
  try {
    activeCm.addLineClass(lineNo, 'wrap', 'block-insert-line');
    _dragDropLine = lineNo;
  } catch {}
}

// ── Document-level drag approach (bypasses CM's own drag handling) ─────────────
// CM intercepts dragover/drop on its own elements. We attach to document level so
// we fire BEFORE CM (capture phase for drop), and allow drop everywhere during block drags.

function isFullscreenOpen() {
  return !r.fullscreenOverlay?.classList.contains('hidden');
}
function getActiveCm() {
  return isFullscreenOpen() ? cmFullscreen : cm;
}
function getFocusedCodeMirror() {
  const editors = [cmFullscreenSplit, cmFullscreen, cmSplit, cmLocale, cm].filter(Boolean);
  return editors.find(ed => {
    try { return ed.hasFocus && ed.hasFocus(); }
    catch { return false; }
  }) || getActiveCm() || cm;
}
function getActiveCmWrap() {
  return isFullscreenOpen() ? r.fullscreenCmWrap : r.cmWrap;
}

function _isOverCmWrap(clientX, clientY) {
  const wrap = getActiveCmWrap();
  const rect = wrap?.getBoundingClientRect();
  if (!rect) return false;
  return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
}

function _isOverPreviewPane(clientX, clientY) {
  const rect = r.previewFrameWrap?.getBoundingClientRect();
  if (!rect) return false;
  return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
}

function _clearPreviewDropLine() {
  _previewDropLineEl?.remove();
  _previewDropLineEl = null;
  _previewDropTargetEl?.remove();
  _previewDropTargetEl = null;
}

function _showPreviewDropLine(clientY, opts = {}) {
  const wrap = r.previewFrameWrap;
  const rect = wrap?.getBoundingClientRect();
  if (!wrap || !rect) return;
  if (!_previewDropLineEl) {
    _previewDropLineEl = document.createElement('div');
    _previewDropLineEl.className = 'preview-insert-line';
    _previewDropLineEl.innerHTML = '<span class="preview-insert-line-label">Вставить здесь</span>';
    wrap.appendChild(_previewDropLineEl);
  }

  // If the caller passed a target rectangle (in viewport coords), snap the line
  // to its top (edge="before") or bottom (edge="after"). Otherwise free-float at clientY.
  let y;
  if (opts.targetRect && opts.edge) {
    const frameRect = r.previewFrame?.getBoundingClientRect();
    const tr = opts.targetRect;
    if (opts.edge === 'before') {
      y = (tr.top - rect.top) - 2;
    } else {
      y = (tr.top + tr.height - rect.top) - 2;
    }
    // Clamp to wrap area.
    y = Math.max(4, Math.min(rect.height - 4, y));
    // Highlight target block via a transient class on a ghost overlay.
    if (!_previewDropTargetEl) {
      _previewDropTargetEl = document.createElement('div');
      _previewDropTargetEl.className = 'preview-insert-target';
      wrap.appendChild(_previewDropTargetEl);
    }
    _previewDropTargetEl.style.top = `${tr.top - rect.top}px`;
    _previewDropTargetEl.style.height = `${tr.height}px`;
  } else {
    y = Math.max(8, Math.min(rect.height - 8, clientY - rect.top));
    _previewDropTargetEl?.remove();
    _previewDropTargetEl = null;
  }
  _previewDropLineEl.style.top = `${y}px`;
}

function _findCodeInsertionRows(activeCm) {
  if (!activeCm) return [];
  const rows = [];
  const last = activeCm.lastLine();
  // Pug: top-level "table.row" / "table" with consistent indent.
  // HTML: <table class="row"...> or <table ...> as a top-level block.
  let baseIndent = null;
  for (let line = 0; line <= last; line += 1) {
    const text = activeCm.getLine(line) || '';
    if (!text.trim()) continue;
    const m = text.match(/^(\s*)(table\b|<table\b)/i);
    if (!m) continue;
    const indent = m[1].length;
    if (baseIndent === null) baseIndent = indent;
    // Pug: only same indent counts. HTML: ignore if it's nested in a wrapper (rough heuristic — keep min indent).
    if (indent === baseIndent) rows.push(line);
    else if (indent < baseIndent) {
      // we found something less indented — adopt the new minimum; reset rows
      baseIndent = indent;
      rows.length = 0;
      rows.push(line);
    }
  }
  return rows;
}

function _getPreviewInsertion(clientX, clientY) {
  const activeCm = getActiveCm();
  if (!activeCm) return null;

  const rowsInCode = _findCodeInsertionRows(activeCm);
  const lastLine = activeCm.lastLine();
  const fallback = () => ({
    line: Math.max(0, Math.min(lastLine, Math.round(lastLine * _previewDropRatio(clientY)))),
    before: false,
    targetRect: null,
    edge: 'after',
  });

  const frame = r.previewFrame;
  const frameRect = frame?.getBoundingClientRect();
  const doc = frame?.contentDocument || frame?.contentWindow?.document;
  if (!frameRect || !doc || !rowsInCode.length) return fallback();

  // Block candidates: prefer table.row, fall back to direct children of <body>/<center>.
  let blocks = [...doc.querySelectorAll('table.row, table[class~="row"]')];
  if (!blocks.length) {
    const containers = [doc.body, ...doc.querySelectorAll('center')];
    const seen = new Set();
    for (const c of containers) {
      if (!c) continue;
      for (const child of c.children) {
        if (child.tagName === 'TABLE' && !seen.has(child)) {
          seen.add(child);
          blocks.push(child);
        }
      }
    }
  }
  if (!blocks.length) return fallback();

  const y = clientY - frameRect.top;
  let insertIndex = blocks.length;
  let targetEl = blocks[blocks.length - 1];
  let edge = 'after';
  for (let i = 0; i < blocks.length; i += 1) {
    const rect = blocks[i].getBoundingClientRect();
    const elTop = rect.top - frameRect.top;
    const elMid = elTop + rect.height / 2;
    if (y < elMid) {
      insertIndex = i;
      targetEl = blocks[i];
      edge = 'before';
      break;
    }
  }

  const targetRect = targetEl ? targetEl.getBoundingClientRect() : null;

  // Map block index → CM source line (pad to rowsInCode length).
  const safeIdx = Math.min(insertIndex, rowsInCode.length);
  if (edge === 'before') {
    return {
      line: rowsInCode[Math.min(safeIdx, rowsInCode.length - 1)],
      before: true,
      targetRect,
      edge,
    };
  }
  return {
    line: rowsInCode[rowsInCode.length - 1],
    before: false,
    targetRect,
    edge,
  };
}

function _previewDropRatio(clientY) {
  const rect = r.previewFrameWrap?.getBoundingClientRect();
  if (!rect || rect.height <= 0) return 1;
  return Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
}

function _onDocBlockDragover(e) {
  if (!_activeDragBlockId) return;
  e.preventDefault(); // Allow drop anywhere while block drag is active
  const activeCmWrap = getActiveCmWrap();
  if (_isOverCmWrap(e.clientX, e.clientY)) {
    e.dataTransfer.dropEffect = 'copy';
    activeCmWrap?.classList.add('block-drop-target');
    const activeCm = getActiveCm();
    if (activeCm) {
      try {
        const pos = activeCm.coordsChar({ left: e.clientX, top: e.clientY }, 'window');
        _setDragDropLine(pos.line);
      } catch {}
    }
  } else if (_isOverPreviewPane(e.clientX, e.clientY)) {
    e.dataTransfer.dropEffect = 'copy';
    r.previewFrameWrap?.classList.add('block-drop-target');
    const insertion = _getPreviewInsertion(e.clientX, e.clientY);
    _showPreviewDropLine(e.clientY, insertion ? { targetRect: insertion.targetRect, edge: insertion.edge } : {});
    if (insertion) _setDragDropLine(insertion.line);
  } else {
    e.dataTransfer.dropEffect = 'move';
    _clearDragDropLine();
    _clearPreviewDropLine();
    activeCmWrap?.classList.remove('block-drop-target');
    r.previewFrameWrap?.classList.remove('block-drop-target');
  }
}

function _onDocBlockDrop(e) {
  if (!_activeDragBlockId) return;
  const block = findBlockById(_activeDragBlockId);
  if (!block) return;

  if (_isOverCmWrap(e.clientX, e.clientY)) {
    e.preventDefault();
    e.stopPropagation(); // Prevent CM from handling this drop as text insert
    _clearDragDropLine();
    getActiveCmWrap()?.classList.remove('block-drop-target');
    const activeCm = getActiveCm();
    if (activeCm) {
      try {
        const pos = activeCm.coordsChar({ left: e.clientX, top: e.clientY }, 'window');
        activeCm.setCursor(pos);
      } catch {}
    }
    insertEmailBlock(block);
  } else if (_isOverPreviewPane(e.clientX, e.clientY)) {
    // Drop on preview → insert near the corresponding email row in source.
    e.preventDefault();
    const insertion = _getPreviewInsertion(e.clientX, e.clientY);
    _clearDragDropLine();
    _clearPreviewDropLine();
    r.previewFrameWrap?.classList.remove('block-drop-target');
    insertEmailBlock(block, insertion || {});
  }
}

function _previewEventToWindowPoint(e) {
  const rect = r.previewFrame?.getBoundingClientRect();
  if (!rect) return { clientX: e.clientX, clientY: e.clientY };
  return { clientX: rect.left + e.clientX, clientY: rect.top + e.clientY };
}

function wirePreviewFrameDragDrop() {
  const doc = r.previewFrame?.contentDocument || r.previewFrame?.contentWindow?.document;
  if (!doc) return;
  _previewFrameDropAbort?.abort();
  _previewFrameDropAbort = new AbortController();
  const opts = { capture: true, signal: _previewFrameDropAbort.signal };

  doc.addEventListener('dragover', e => {
    if (!_activeDragBlockId) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    const pt = _previewEventToWindowPoint(e);
    r.previewFrameWrap?.classList.add('block-drop-target');
    const insertion = _getPreviewInsertion(pt.clientX, pt.clientY);
    _showPreviewDropLine(pt.clientY, insertion ? { targetRect: insertion.targetRect, edge: insertion.edge } : {});
    if (insertion) _setDragDropLine(insertion.line);
  }, opts);

  doc.addEventListener('dragleave', e => {
    if (!_activeDragBlockId) return;
    if (e.relatedTarget) return;
    _clearPreviewDropLine();
    r.previewFrameWrap?.classList.remove('block-drop-target');
  }, opts);

  doc.addEventListener('drop', e => {
    if (!_activeDragBlockId) return;
    const block = findBlockById(_activeDragBlockId);
    if (!block) return;
    e.preventDefault();
    e.stopPropagation();
    const pt = _previewEventToWindowPoint(e);
    const insertion = _getPreviewInsertion(pt.clientX, pt.clientY);
    _clearDragDropLine();
    _clearPreviewDropLine();
    r.previewFrameWrap?.classList.remove('block-drop-target');
    insertEmailBlock(block, insertion || {});
  }, opts);
}

function _showBlockDropOverlay() {
  // Both in CAPTURE phase — fire before CM can call stopPropagation()
  document.addEventListener('dragover', _onDocBlockDragover, true);
  document.addEventListener('drop', _onDocBlockDrop, true);
}

function _hideBlockDropOverlay() {
  document.removeEventListener('dragover', _onDocBlockDragover, true);
  document.removeEventListener('drop', _onDocBlockDrop, true);
  _clearDragDropLine();
  _clearPreviewDropLine();
  r.cmWrap?.classList.remove('block-drop-target');
  r.previewFrameWrap?.classList.remove('block-drop-target');
}

function setupBlocksDragDrop() {
  // No-op: document-level listeners are added/removed per drag
}

// Что делать, когда письмо занято: копию открываем сразу, перехват молча
// не оставляем — человек должен видеть, что письмо теперь его.
window.RetkitLease?.configure({
  onCopy: ({ brand, mail }) => {
    openSourceContext(brand, mail).catch(error => toast('Копия не открылась: ' + error.message, 'error'));
  },
  onTaken: () => toast('Письмо перехвачено — теперь оно ваше', 'success'),
});

window.RetkitDrafts?.configure({
  onOpenDraft: ({ brand, mail }) => {
    openSourceContext(brand, mail).catch(error => toast('Черновик не открылся: ' + error.message, 'error'));
  },
  onPublished: ({ brand, mail }) => {
    toast('Черновик опубликован в базу', 'success');
    openSourceContext(brand, mail).catch(() => { /* письмо откроется вручную */ });
  },
  onDiscarded: ({ brand, mail }) => {
    toast('Черновик отложен, база не изменилась', 'info');
    openSourceContext(brand, mail).catch(() => { /* письмо откроется вручную */ });
  },
});

async function openSourceContext(brand, mail, options = {}) {
  // Письмо занимается сразу при открытии: узнать, что оно чужое, лучше до
  // часа работы, чем при сохранении. Отказ не мешает открыть и посмотреть —
  // сервер всё равно не даст записать поверх чужой работы.
  window.RetkitLease?.hold(brand, mail).catch(() => { /* замок не должен мешать работе */ });
  // И сразу говорим, с чем человек работает: это черновик или оригинал, по
  // которому черновик уже есть. Молчание здесь стоит дорого — можно неделю
  // править копию, думая, что правишь письмо базы.
  window.RetkitDrafts?.reflect(brand, mail);
  state.activeFileId = null;
  r.fileTabs?.querySelectorAll('.file-tab').forEach(t => t.classList.remove('active'));
  r.fileTabs?.querySelector('[data-file-id="__empty__"]')?.remove();

  // Fetch file list
  const res  = await fetch(`/api/wb/email-files?brand=${encodeURIComponent(brand)}&mail=${encodeURIComponent(mail)}`);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Cannot list files');

  // Locales belong to one concrete email. Persist the previous mail's
  // selection before replacing it; a constructor handoff or an A → B switch
  // must never reuse namespaces left in the global Workbench state.
  switchNamespaceScope(brand, mail);

  // Identify key files — header.pug (content) and main.styl / common.styl (styles)
  const files = data.files;
  const headerPug  = files.find(f => f.path.includes('header.pug') || f.path.includes('header.jade'))
                  || files.find(f => (f.ext === 'pug' || f.ext === 'jade') && !f.path.includes('index'));
  const mainStyl   = files.find(f => f.path.includes('main.styl'))
                  || files.find(f => f.path.includes('common.styl'))
                  || files.find(f => f.ext === 'styl' || f.ext === 'css');

  // Pre-populate openedFiles with the two key files so they appear as tabs immediately
  const openedFiles = [];
  if (headerPug)  openedFiles.push(headerPug.path);
  if (mainStyl && mainStyl !== headerPug) openedFiles.push(mainStyl.path);

  state.srcCtx = {
    brand,
    mail,
    files,
    openedFiles,
    activeFile: null,
    modified: false,
    sourceRevision: 0,
    sourcePersistedRevision: 0,
    sourceSaveRequest: null,
    sourceSavePromise: null,
    compiledHtml: null,
    compiledHtmlDetached: false,
    compiledHtmlByLocale: Object.create(null),
    htmlLocales: [],
    activeHtmlLocale: null,
    htmlEditMode: false,
    htmlDirty: false,
    htmlRevision: 0,
    htmlPersistedRevision: 0,
    htmlSaveRequested: false,
    htmlSavePromise: null,
    htmlOperation: null,
    buildState: 'idle',
    lastBuildError: '',
    lastBuildWarnings: [],
    localePreflight: { state: 'idle', checked: 0, total: 0, issues: [] },
  };
  const ctx = state.srcCtx;
  renderSrcFileTabs();
  // Carousel shown on demand via toggle button — don't auto-show

  // The constructor handoff opens the primary content Pug first. HTML locale
  // metadata and preview are loaded in the background without stealing focus.
  const openPugFirst = options.initialView === 'pug';
  if (openPugFirst && headerPug) {
    await loadSourceFile(headerPug.path);
    try {
      await repairOpenedSourceNamespaces(ctx);
    } catch (error) {
      // The repaired Pug stays open and editable even when another, unrelated
      // build error remains. The background loader below can still expose the
      // last successful HTML/locales.
      console.warn('[namespace-repair] build failed:', error && error.message);
    }
  }

  // Load localized built HTML. If not built yet — run the existing compiler.
  async function loadCompiledOrBuild() {
    try {
      let workspace = await refreshCodeWorkspace(ctx);
      if (!workspace.locales?.length) {
        toast('Компилирую Pug+Stylus → HTML…', 'info', 1500);
        const built = await rebuildSourceEmail({ keepSourceView: true, background: true });
        if (!built) throw new Error(ctx.lastBuildError || 'build failed');
        workspace = await refreshCodeWorkspace(ctx);
      }
      if (state.srcCtx !== ctx || !workspace.locales?.length) return;
      const locale = ctx.activeHtmlLocale || workspace.defaultLocale;
      const requestId = ++_compiledHtmlRequest;
      const htmlRes = await fetch(`/api/wb/code-html?brand=${encodeURIComponent(brand)}&mail=${encodeURIComponent(mail)}&locale=${encodeURIComponent(locale)}`);
      const htmlData = await htmlRes.json();
      if (!htmlRes.ok || !htmlData.ok) throw new Error(htmlData.error || 'HTML not found');
      if (state.srcCtx !== ctx || requestId !== _compiledHtmlRequest) return;
      useCompiledHtml(ctx, htmlData);
      if (openPugFirst) {
        if (r.previewLocaleLabel) r.previewLocaleLabel.textContent = htmlData.locale === HTML_BASE_LOCALE ? 'Original' : htmlData.locale.toUpperCase();
        r.previewRtlBadge?.classList.toggle('hidden', !isRtlLocale(htmlData.locale));
        renderCompiledLocaleControls();
        updateCompiledLocalizationStatus(ctx, { notify: true });
        renderSrcFileTabs();
        updatePreview();
      } else {
        applyCompiledHtmlToEditor(ctx, htmlData, false);
        // Открыли HTML для правки по явной просьбе (переход из конструктора):
        // спрашивать про отвязку локали здесь нечего — человек за этим и шёл.
        if (options.editHtml) {
          enterHtmlEditMode(ctx, { confirmDetach: false, silent: true });
          toast('HTML открыт для правки. Вёрстка — кнопкой «← Вернуться к Pug»', 'info', 3200);
        }
      }
    } catch (err) {
      console.warn('[compile-on-open] failed:', err && err.message);
      if (!ctx.activeFile && headerPug && state.srcCtx === ctx) loadSourceFile(headerPug.path);
    }
  }
  loadCompiledOrBuild();
}

function renderSrcFileTabs() {
  if (!r.srcFileTabs) return;
  const ctx = state.srcCtx;
  if (!ctx) {
    r.srcFileTabs.classList.add('hidden');
    r.blocksCarouselToggleBtn?.classList.add('hidden');
    return;
  }

  r.srcFileTabs.classList.remove('hidden');
  r.blocksCarouselToggleBtn?.classList.remove('hidden');
  r.srcFileTabs.innerHTML = '';

  // Show all opened files as tabs (not just the active one)
  const openedPaths = ctx.openedFiles || [];
  openedPaths.forEach(filePath => {
    const f = ctx.files.find(ff => ff.path === filePath);
    if (!f) return;
    const isActive = ctx.activeFile === filePath && !ctx.viewingCompiledHtml;
    const tab = document.createElement('button');
    tab.className = 'src-tab' + (isActive ? ' active' : '') + (isActive && ctx.modified ? ' modified' : '');
    const fname = f.path.split('/').pop();
    const dotColor = f.ext === 'pug' || f.ext === 'jade' ? '#f97316' : f.ext === 'styl' ? '#22c55e' : '#3b82f6';
    tab.innerHTML = `<span class="src-tab-dot" style="background:${dotColor}"></span>${escapeHtml(fname)}`;
    tab.title = f.path;
    tab.addEventListener('click', () => loadSourceFile(f.path));
    r.srcFileTabs.appendChild(tab);
  });

  // Show compiled HTML badge if built (highlighted when currently viewing it)
  if (ctx.compiledHtml) {
    const builtBadge = document.createElement('span');
    const buildState = ctx.buildState || 'idle';
    const buildWarningCount = Array.isArray(ctx.lastBuildWarnings) ? ctx.lastBuildWarnings.length : 0;
    builtBadge.className = 'src-compiled-badge' +
      (ctx.viewingCompiledHtml ? ' active' : '') +
      (buildState === 'queued' || buildState === 'building' ? ' pending' : '') +
      (buildState === 'error' ? ' error' : '');
    const localeLabel = ctx.activeHtmlLocale === HTML_BASE_LOCALE ? 'Original' : String(ctx.activeHtmlLocale || '').toUpperCase();
    const detached = Boolean(getActiveHtmlLocaleMeta(ctx)?.detached || ctx.compiledHtmlDetached);
    builtBadge.title = buildState === 'error'
      ? `Ошибка сборки: ${ctx.lastBuildError || 'неизвестная ошибка'}`
      : (buildWarningCount
        ? `Сборка завершена с предупреждениями:\n${ctx.lastBuildWarnings.join('\n')}`
        : (detached ? 'Открыть ручную HTML-версию локали' : 'Показать HTML, собранный из Pug'));
    const buildSuffix = buildState === 'building' ? ' · собирается…'
      : buildState === 'queued' ? ' · в очереди…'
        : buildState === 'error' ? ' · ошибка' : '';
    builtBadge.innerHTML = `<svg width="9" height="9" viewBox="0 0 12 12" fill="none"><path d="M1 1l4 5-4 5h2l4-5-4-5z" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 1l4 5-4 5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg> HTML · ${escapeHtml(localeLabel)}${detached ? ' ⚠' : ''}${buildWarningCount ? ` · ⚠${buildWarningCount}` : ''}${buildSuffix}`;
    builtBadge.addEventListener('click', () => showCompiledHtml());
    r.srcFileTabs.appendChild(builtBadge);
  }

  // Blocks button removed from left panel — carousel is in right panel (FAB toggle)

  // Spacer pushes rebuild + close to right
  const spacer = document.createElement('div');
  spacer.style.cssText = 'flex:1;min-width:8px';
  r.srcFileTabs.appendChild(spacer);

  // Rebuild button
  const rebuildBtn = document.createElement('button');
  rebuildBtn.className = 'src-rebuild-btn';
  rebuildBtn.id = 'srcRebuildBtn';
  rebuildBtn.title = ctx.buildState === 'error'
    ? `Повторить сборку: ${ctx.lastBuildError || ''}`
    : 'Собрать письмо вручную (обычно происходит автоматически)';
  rebuildBtn.disabled = ctx.buildState === 'building';
  rebuildBtn.innerHTML = ctx.buildState === 'building'
    ? '<span class="src-build-spinner" aria-hidden="true"></span><span>Собираю…</span>'
    : `<svg width="11" height="11" viewBox="0 0 14 14" fill="none"><path d="M2 7a5 5 0 1 0 5-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M7 1v3l2-1.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  rebuildBtn.addEventListener('click', () => { rebuildCurrentSourceFromUi(); });
  r.srcFileTabs.appendChild(rebuildBtn);

  // Close context button
  const closeBtn = document.createElement('button');
  closeBtn.className = 'src-close-btn';
  closeBtn.title = 'Закрыть письмо';
  closeBtn.innerHTML = `<svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M1 1l8 8M9 1L1 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;
  closeBtn.addEventListener('click', () => {
    if (!confirmDiscardHtmlDraft()) return;
    persistNamespaceScope(ctx.brand, ctx.mail, state.namespaces);
    // Письмо открывается по ?brand=&mail= в адресе. Если их не убрать, то
    // после закрытия вкладки перезагрузка страницы открывает письмо заново —
    // выглядит так, будто удаление откатилось.
    forgetDirectMailHandoff();
    state.srcCtx = null;
    replaceNamespacesForScope();
    state.activeLocale = 'original';
    renderLocalesBar();
    renderNamespaceBar();
    validateLocales();
    splitState.active = false;
    localStorage.setItem(LS_CODE_SPLIT_ACTIVE, '0');
    r.etypeSplitBtn?.classList.remove('split-active');
    r.cmWrapSplit?.classList.add('hidden');
    r.cmSplitDivider?.classList.add('hidden');
    r.editorBody?.classList.remove('split-mode');
    r.saveSourceBtn?.classList.add('hidden');
    r.compiledViewBanner?.classList.add('hidden');
    r.blocksShelf?.classList.add('hidden');
    _blocksShelfOpen = false;
    hideBlocksCarousel();
    r.blocksCarouselToggleBtn?.classList.remove('active', 'hidden');
    r.blocksCarouselToggleBtn?.classList.add('hidden');
    cm?.setOption('readOnly', false);
    // Clear editor content
    if (cm) { _suppressSrcModified = true; cm.setValue(''); setTimeout(() => { _suppressSrcModified = false; }, 0); }
    // Reset any drag-resize inline flex styles
    if (r.cmWrap)      r.cmWrap.style.flex = '';
    if (r.cmWrapSplit) r.cmWrapSplit.style.flex = '';
    renderSrcFileTabs();
    renderEtypeFilesDropdown();
    // Reset editor type to HTML
    switchEditorType('html');
    // Clear topbar src tab
    updateTopbarSrcTab(null);
    if (state.files.length) activateFile(state.activeFileId || state.files[state.files.length - 1].id);
    else saveToLocalStorage();
  });
  r.srcFileTabs.appendChild(closeBtn);

  // Update file-tree dropdown in HTML tab
  renderEtypeFilesDropdown();
  // Update topbar to show email name
  updateTopbarSrcTab(ctx);
}

function updateTopbarSrcTab(ctx) {
  const ft = r.fileTabs;
  if (!ft) return;
  // Remove any existing src tab in topbar
  ft.querySelector('.file-tab[data-src-ctx]')?.remove();
  if (!ctx) return;

  const mailName = ctx.mail.replace(/^mail-/, '');
  const tab = document.createElement('div');
  tab.className = 'file-tab active src-ctx-tab';
  tab.dataset.srcCtx = '1';
  tab.title = `${ctx.brand} / ${ctx.mail} — двойной клик для переименования`;
  tab.innerHTML = `<span class="file-tab-badge">${escapeHtml(ctx.brand)}</span><span class="file-tab-name src-ctx-name" id="srcCtxTabName">${escapeHtml(mailName)}</span><button class="file-tab-close src-ctx-close" title="Закрыть письмо" tabindex="-1"><svg width="10" height="10" viewBox="0 0 10 10"><path d="M2 2l6 6M8 2L2 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></button>`;

  // Click on tab (not close btn) → activate srcCtx view
  tab.addEventListener('click', e => {
    if (e.target.closest('.src-ctx-close')) return; // handled below
    // Re-activate srcCtx: mark this tab active, deactivate others
    state.activeFileId = null;
    ft.querySelectorAll('.file-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    // If currently viewing compiled html, stay; otherwise load last file
    if (!ctx.viewingCompiledHtml && ctx.activeFile) {
      loadSourceFile(ctx.activeFile);
    } else if (ctx.compiledHtml) {
      showCompiledHtml();
    }
  });

  // Close button → close srcCtx (same as close btn in srcFileTabs)
  tab.querySelector('.src-ctx-close')?.addEventListener('click', e => {
    e.stopPropagation();
    // Trigger the srcFileTabs close button if it exists
    r.srcFileTabs?.querySelector('.src-close-btn')?.click();
  });

  // Mark other tabs inactive
  ft.querySelectorAll('.file-tab').forEach(t => t.classList.remove('active'));
  tab.classList.add('active');
  ft.appendChild(tab);

  // Double-click to rename inline
  const nameSpan = tab.querySelector('.src-ctx-name');
  nameSpan?.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    const inp = document.createElement('input');
    inp.className = 'src-ctx-rename-input';
    inp.value = mailName;
    inp.spellcheck = false;
    nameSpan.replaceWith(inp);
    inp.select();
    const finish = async (save) => {
      const newName = cleanMailFolderName(inp.value);
      inp.replaceWith(nameSpan);
      if (!save || !newName || newName === ctx.mail) return;
      nameSpan.textContent = newName.replace(/^mail-/, '');
      // Call rename API
      try {
        const res = await fetch('/api/wb/email-rename', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ brand: ctx.brand, mail: ctx.mail, newName })
        });
        const data = await res.json();
        if (data.ok) {
          ctx.mail = newName;
          toast(`Переименовано: ${newName}`, 'success');
        } else {
          toast(data.error || 'Ошибка переименования', 'error');
          nameSpan.textContent = mailName;
        }
      } catch(e) { toast('Ошибка сети', 'error'); nameSpan.textContent = mailName; }
    };
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') finish(true);
      if (e.key === 'Escape') finish(false);
    });
    inp.addEventListener('blur', () => finish(true));
  });
}

// ─── File-tree dropdown on the HTML tab ─────────────────────────────────────
function renderEtypeFilesDropdown() {
  const btn = r.etypeFilesBtn;
  const dd  = r.etypeFilesDropdown;
  const ctx = state.srcCtx;
  if (!btn || !dd) return;

  dd.innerHTML = '';

  if (!ctx) {
    // No source context: tools for plain HTML
    const h = document.createElement('div');
    h.className = 'eft-header';
    h.textContent = 'Инструменты';
    dd.appendChild(h);

    const saveItem = document.createElement('button');
    saveItem.className = 'eft-item';
    saveItem.innerHTML = `<span class="eft-icon" style="color:#f59e0b">📥</span>Сохранить в базу`;
    saveItem.addEventListener('click', () => { dd.classList.add('hidden'); openSaveToBaseModal(); });
    dd.appendChild(saveItem);

    const pugItem = document.createElement('button');
    pugItem.className = 'eft-item';
    pugItem.innerHTML = `<span class="eft-icon" style="color:#f97316">◈</span>Конвертировать в Pug`;
    pugItem.addEventListener('click', () => { dd.classList.add('hidden'); decompileHtmlToPug(); });
    dd.appendChild(pugItem);
    return;
  }

  // Source context: show context header + compiled HTML switch + file tree + rebuild
  const head = document.createElement('div');
  head.className = 'eft-header';
  head.innerHTML = `<strong>${escapeHtml(ctx.brand)}</strong> / ${escapeHtml(ctx.mail.replace(/^mail-/, ''))}`;
  dd.appendChild(head);

  // Switch to compiled HTML view
  const htmlItem = document.createElement('button');
  htmlItem.className = 'eft-item';
  htmlItem.innerHTML = `<span class="eft-icon" style="color:var(--accent)">‹›</span>Скомпилированный HTML`;
  htmlItem.addEventListener('click', () => { dd.classList.add('hidden'); showCompiledHtml(); });
  dd.appendChild(htmlItem);

  const sep = document.createElement('div');
  sep.style.cssText = 'height:1px;background:var(--border);margin:4px 0';
  dd.appendChild(sep);

  // Group by folder
  const folders = {};
  ctx.files.forEach(f => {
    const parts = f.path.split('/');
    const folder = parts.length > 1 ? parts[0] : '';
    if (!folders[folder]) folders[folder] = [];
    folders[folder].push(f);
  });

  Object.entries(folders).sort(([a], [b]) => a.localeCompare(b)).forEach(([folder, files]) => {
    if (folder) {
      const folderEl = document.createElement('div');
      folderEl.className = 'eft-folder';
      folderEl.innerHTML = `<svg width="10" height="10" viewBox="0 0 14 14" fill="none" style="flex-shrink:0;opacity:.6"><path d="M1 3h4l2 2h6v7H1z" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>${escapeHtml(folder)}`;
      dd.appendChild(folderEl);
    }
    files.sort((a, b) => {
      // Sort order: 1) header.pug/jade, 2) main.styl/common.styl, 3) rest alphabetically
      const rank = f => {
        const p = f.path.toLowerCase();
        if (p.includes('header.pug') || p.includes('header.jade')) return 0;
        if (p.includes('main.styl') || p.includes('common.styl')) return 1;
        if (f.ext === 'pug' || f.ext === 'jade') return 2;
        if (f.ext === 'styl' || f.ext === 'css') return 3;
        return 4;
      };
      const ra = rank(a), rb = rank(b);
      if (ra !== rb) return ra - rb;
      return a.path.localeCompare(b.path);
    }).forEach(f => {
      const item = document.createElement('button');
      item.className = 'eft-item' + (ctx.activeFile === f.path ? ' active' : '');
      const fname = f.path.split('/').pop();
      item.innerHTML = `<span class="eft-icon">${EXT_ICON[f.ext] || '📄'}</span>${escapeHtml(fname)}`;
      item.title = f.path;
      item.addEventListener('click', () => { dd.classList.add('hidden'); loadSourceFile(f.path); });
      item.addEventListener('contextmenu', e => {
        e.preventDefault();
        e.stopPropagation();
        dd.classList.add('hidden');
        showSrcFileContextMenu(e, ctx, f);
      });
      dd.appendChild(item);
    });
  });

  const rbtn = document.createElement('button');
  rbtn.className = 'eft-rebuild-btn';
  rbtn.innerHTML = `<svg width="10" height="10" viewBox="0 0 14 14" fill="none"><path d="M2 7a5 5 0 1 0 5-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M7 1v3l2-1.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg> Собрать письмо`;
  rbtn.addEventListener('click', () => { dd.classList.add('hidden'); rebuildCurrentSourceFromUi(); });
  dd.appendChild(rbtn);
}

// Toggle dropdown on chevron click — always rebuild before showing
r.etypeFilesBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  const dd = r.etypeFilesDropdown;
  if (!dd) return;
  if (dd.classList.contains('hidden')) {
    renderEtypeFilesDropdown();
    dd.classList.remove('hidden');
  } else {
    dd.classList.add('hidden');
  }
});
// Close on outside click
document.addEventListener('click', () => {
  r.etypeFilesDropdown?.classList.add('hidden');
  $('srcFileContextMenu')?.classList.add('hidden');
});

// ─── Source file right-click context menu ────────────────────────────────────
let _srcCtxFile = null;

function showSrcFileContextMenu(e, ctx, f) {
  const menu = $('srcFileContextMenu');
  if (!menu) return;
  _srcCtxFile = { ctx, f };
  menu.style.left = e.clientX + 'px';
  menu.style.top  = e.clientY + 'px';
  menu.classList.remove('hidden');
}

$('srcCtxLoadLeft')?.addEventListener('click', () => {
  const { f } = _srcCtxFile || {};
  if (!f) return;
  $('srcFileContextMenu')?.classList.add('hidden');
  loadSourceFile(f.path);
});

$('srcCtxOpenSplit')?.addEventListener('click', () => {
  const { ctx, f } = _srcCtxFile || {};
  if (!ctx || !f) return;
  $('srcFileContextMenu')?.classList.add('hidden');
  // Make sure split is active
  if (!splitState.active) {
    splitState.active = true;
    localStorage.setItem(LS_CODE_SPLIT_ACTIVE, '1');
    r.etypeSplitBtn?.classList.add('split-active');
    r.cmWrapSplit?.classList.remove('hidden');
    r.cmSplitDivider?.classList.remove('hidden');
    r.editorBody?.classList.add('split-mode');
    initCmSplit();
    setTimeout(() => { restoreCodeSplitRatio(); cm?.refresh(); cmSplit?.refresh(); }, 50);
  }
  // Load chosen file in right pane
  if (cmSplit) {
    fetch(`/api/wb/email-file?brand=${encodeURIComponent(ctx.brand)}&mail=${encodeURIComponent(ctx.mail)}&file=${encodeURIComponent(f.path)}`)
      .then(resp => resp.json()).then(data => {
        if (!data.ok) return;
        cmSplit.setValue(data.content);
        const ext2 = f.path.split('.').pop();
        cmSplit.setOption('mode', EXT_MODE[ext2] || 'css');
        splitState.rightFile = { kind: 'source', path: f.path };
        if (r.cmSplitLabel) r.cmSplitLabel.textContent = f.path.split('/').pop();
        cmSplit.refresh();
        renderSplitPaneControls();
        toast(`⊞ ${f.path.split('/').pop()} → правая панель`, 'info', 1500);
      });
  }
});

// ─── Split view ──────────────────────────────────────────────────────────────
function saveCodeSplitRatio() {
  if (!splitState.active || !r.editorBody || !r.cmWrap || !r.cmWrapSplit) return;
  const total = r.editorBody.getBoundingClientRect().width - (r.cmSplitDivider?.offsetWidth || 0);
  const left = r.cmWrap.getBoundingClientRect().width;
  if (total > 0 && left > 0) localStorage.setItem(LS_CODE_SPLIT, String(left / total));
}

function restoreCodeSplitRatio() {
  if (!splitState.active || !r.editorBody || !r.cmWrap || !r.cmWrapSplit) return;
  const saved = Number(localStorage.getItem(LS_CODE_SPLIT));
  const total = r.editorBody.getBoundingClientRect().width - (r.cmSplitDivider?.offsetWidth || 0);
  if (!Number.isFinite(saved) || saved <= 0.12 || saved >= 0.88 || total <= 0) return;
  const left = Math.max(120, Math.min(total - 120, total * saved));
  r.cmWrap.style.flex = `0 0 ${left}px`;
  r.cmWrapSplit.style.flex = `0 0 ${total - left}px`;
}

r.etypeSplitBtn?.addEventListener('click', toggleSplitView);

function initCmSplit() {
  if (cmSplit) return;
  const ta = document.getElementById('codeEditorSplit');
  if (!ta) return;
  cmSplit = CodeMirror.fromTextArea(ta, {
    lineNumbers: true,
    theme: cm?.getOption('theme') || 'material-darker',
    mode: { name: 'htmlmixed' },
    lineWrapping: state.wrapMode,
    tabSize: 2,
    indentWithTabs: false,
    gutters: ['CodeMirror-linenumbers', 'cm-left-pad'],
    extraKeys: {
      'Tab': ed => ed.replaceSelection('  '),
      'Cmd-F': ed => openFindBar(ed),
      'Ctrl-F': ed => openFindBar(ed),
      'Cmd-H': ed => openFindBar(ed, { focusReplace: true }),
      'Ctrl-H': ed => openFindBar(ed, { focusReplace: true }),
    },
  });
  cmSplit.on('change', debounce(() => {
    if (_suppressSplitChange) return;
    const target = splitState.rightFile;
    if (!target) return;
    if (target.kind === 'plain') {
      const file = state.files.find(f => f.id === target.id);
      if (file) {
        file.html = cmSplit.getValue();
        saveToLocalStorage();
      }
    } else if (target.kind === 'source' && state.srcCtx) {
      saveAuxiliarySourceFile(state.srcCtx, target.path, cmSplit.getValue()).catch(() => {});
    }
  }, 700));
}

function hideSplitPaneMenus() {
  r.splitLeftFileMenu?.classList.add('hidden');
  r.splitRightFileMenu?.classList.add('hidden');
}

function getSplitFileOptions() {
  const ctx = state.srcCtx;
  if (ctx) {
    return (ctx.files || []).map(f => ({
      kind: 'source',
      path: f.path,
      label: f.path.split('/').pop(),
      ext: f.ext || f.path.split('.').pop(),
    }));
  }
  return (state.files || []).map(f => ({
    kind: 'plain',
    id: f.id,
    label: f.name || 'email.html',
    ext: 'html',
  }));
}

function splitOptionKey(opt) {
  return opt.kind === 'source' ? `source:${opt.path}` : `plain:${opt.id}`;
}

function currentSplitLeftKey() {
  if (state.srcCtx) return state.srcCtx.activeFile ? `source:${state.srcCtx.activeFile}` : '';
  return state.activeFileId ? `plain:${state.activeFileId}` : '';
}

function currentSplitRightKey() {
  const rf = splitState.rightFile;
  if (!rf) return '';
  return rf.kind === 'source' ? `source:${rf.path}` : `plain:${rf.id}`;
}

function renderSplitPaneControls() {
  const show = !!splitState.active;
  r.splitLeftToolbar?.classList.toggle('hidden', !show);
  r.splitRightToolbar?.classList.toggle('hidden', !show);
  if (!show) {
    hideSplitPaneMenus();
    return;
  }

  if (r.splitLeftFileLabel) {
    r.splitLeftFileLabel.textContent = state.srcCtx?.activeFile?.split('/').pop()
      || state.files.find(f => f.id === state.activeFileId)?.name
      || 'Текущий файл';
  }
  if (r.cmSplitLabel && !splitState.rightFile) r.cmSplitLabel.textContent = 'Выбрать файл';

  const options = getSplitFileOptions();
  const buildMenu = (menu, pane) => {
    if (!menu) return;
    const activeKey = pane === 'left' ? currentSplitLeftKey() : currentSplitRightKey();
    menu.innerHTML = '';
    options
      .filter(opt => pane !== 'right' || splitOptionKey(opt) !== currentSplitLeftKey())
      .forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'split-pane-menu-item' + (splitOptionKey(opt) === activeKey ? ' active' : '');
      btn.title = opt.path || opt.label;
      btn.innerHTML = `<span class="fs-tab-dot" style="background:${fsFileDotColor(opt.ext)}"></span><span>${escapeHtml(opt.label)}</span>`;
      btn.addEventListener('click', () => {
        hideSplitPaneMenus();
        loadSplitFileIntoPane(pane, opt);
      });
      menu.appendChild(btn);
      });
  };
  buildMenu(r.splitLeftFileMenu, 'left');
  buildMenu(r.splitRightFileMenu, 'right');
}

async function loadSplitFileIntoPane(pane, opt) {
  if (!opt) return;
  if (pane === 'left') {
    if (opt.kind === 'source') await loadSourceFile(opt.path);
    else activateFile(opt.id);
    renderSplitPaneControls();
    return;
  }

  if (opt.kind === 'source' && splitOptionKey(opt) === currentSplitLeftKey()) {
    toast('Этот исходник уже открыт слева', 'info', 1600);
    return;
  }

  initCmSplit();
  if (!splitState.active) toggleSplitView();
  try {
    let content = '';
    let mode = 'htmlmixed';
    if (opt.kind === 'source' && state.srcCtx) {
      const res = await fetch(`/api/wb/email-file?brand=${encodeURIComponent(state.srcCtx.brand)}&mail=${encodeURIComponent(state.srcCtx.mail)}&file=${encodeURIComponent(opt.path)}`);
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Не удалось открыть файл');
      content = data.content || '';
      mode = EXT_MODE[opt.ext] || 'htmlmixed';
      splitState.rightFile = { kind: 'source', path: opt.path };
    } else {
      const file = state.files.find(f => f.id === opt.id);
      if (!file) return;
      content = file.html || '';
      splitState.rightFile = { kind: 'plain', id: opt.id };
    }
    _suppressSplitChange = true;
    cmSplit?.setOption('mode', mode);
    cmSplit?.setValue(content);
    if (r.cmSplitLabel) r.cmSplitLabel.textContent = opt.label;
    setTimeout(() => { _suppressSplitChange = false; cmSplit?.refresh(); }, 0);
    renderSplitPaneControls();
  } catch (err) {
    toast(err.message || 'Не удалось открыть файл', 'error');
  }
}

r.splitLeftFileBtn?.addEventListener('click', e => {
  e.stopPropagation();
  const open = r.splitLeftFileMenu?.classList.contains('hidden');
  hideSplitPaneMenus();
  if (open) r.splitLeftFileMenu?.classList.remove('hidden');
});
r.splitRightFileBtn?.addEventListener('click', e => {
  e.stopPropagation();
  const open = r.splitRightFileMenu?.classList.contains('hidden');
  hideSplitPaneMenus();
  if (open) r.splitRightFileMenu?.classList.remove('hidden');
});
r.splitLeftCloseBtn?.addEventListener('click', () => { if (splitState.active) toggleSplitView(); });
r.splitRightCloseBtn?.addEventListener('click', () => { if (splitState.active) toggleSplitView(); });
document.addEventListener('click', e => {
  if (!e.target.closest?.('.split-pane-toolbar')) hideSplitPaneMenus();
});

function toggleSplitView() {
  splitState.active = !splitState.active;
  localStorage.setItem(LS_CODE_SPLIT_ACTIVE, splitState.active ? '1' : '0');
  r.etypeSplitBtn?.classList.toggle('split-active', splitState.active);
  r.cmWrapSplit?.classList.toggle('hidden', !splitState.active);
  r.cmSplitDivider?.classList.toggle('hidden', !splitState.active);
  r.editorBody?.classList.toggle('split-mode', splitState.active);
  if (!splitState.active) splitState.rightFile = null;
  // Reset any custom flex widths set by drag
  if (r.cmWrap)      r.cmWrap.style.flex = '';
  if (r.cmWrapSplit) r.cmWrapSplit.style.flex = '';

  if (splitState.active) {
    initCmSplit();
    const ctx = state.srcCtx;
    if (ctx) {
      // Email source context: Pug left, Stylus right
      const pugFile  = ctx.files.find(f => f.ext === 'pug' || f.ext === 'jade');
      const stylFile = ctx.files.find(f => f.ext === 'styl' && f.path.includes('common'));
      if (pugFile)  loadSourceFile(pugFile.path);
      if (stylFile && cmSplit) {
        fetch(`/api/wb/email-file?brand=${encodeURIComponent(ctx.brand)}&mail=${encodeURIComponent(ctx.mail)}&file=${encodeURIComponent(stylFile.path)}`)
          .then(resp => resp.json()).then(data => {
            if (data.ok) {
              cmSplit.setValue(data.content);
              cmSplit.setOption('mode', 'css');
              splitState.rightFile = { kind: 'source', path: stylFile.path };
              if (r.cmSplitLabel) r.cmSplitLabel.textContent = stylFile.path.split('/').pop();
              cmSplit.refresh();
              renderSplitPaneControls();
            }
          });
      }
      toast('Разделённый вид: Pug | Stylus', 'info', 2000);
    } else {
      // Plain HTML: mirror current content into right pane
      if (cmSplit && cm) {
        cmSplit.setValue(cm.getValue());
        cmSplit.setOption('mode', cm.getOption('mode'));
        splitState.rightFile = state.activeFileId ? { kind: 'plain', id: state.activeFileId } : null;
        if (r.cmSplitLabel) r.cmSplitLabel.textContent = 'Копия';
        cmSplit.refresh();
      }
      toast('Разделённый вид', 'info', 1200);
    }
    // Refresh both panes after layout
    renderSplitPaneControls();
    setTimeout(() => { restoreCodeSplitRatio(); cm?.refresh(); cmSplit?.refresh(); }, 50);
  } else {
    r.editorBody?.classList.remove('is-resizing');
    renderSplitPaneControls();
    toast('Одно окно', 'info', 1200);
  }
}

// ─── Split view divider drag-to-resize ───────────────────────────
if (r.cmSplitDivider) {
  r.cmSplitDivider.addEventListener('mousedown', e => {
    if (!splitState.active) return;
    e.preventDefault();
    r.cmSplitDivider.classList.add('dragging');
    r.editorBody?.classList.add('is-resizing');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const body   = r.editorBody;
    const leftWrap  = r.cmWrap;
    const rightWrap = r.cmWrapSplit;

    // Record starting flex-basis in px
    const bodyRect = body.getBoundingClientRect();
    const startX   = e.clientX;
    const startLeftW = leftWrap.getBoundingClientRect().width;

    function onMove(ev) {
      const delta   = ev.clientX - startX;
      const totalW  = bodyRect.width - r.cmSplitDivider.offsetWidth;
      const newLeftW = Math.max(80, Math.min(totalW - 80, startLeftW + delta));
      const newRightW = totalW - newLeftW;
      leftWrap.style.flex  = `0 0 ${newLeftW}px`;
      rightWrap.style.flex = `0 0 ${newRightW}px`;
    }
    function onUp() {
      r.cmSplitDivider.classList.remove('dragging');
      r.editorBody?.classList.remove('is-resizing');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      saveCodeSplitRatio();
      cm?.refresh();
      cmSplit?.refresh();
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}

let _sourceFileLoadSequence = 0;

async function waitForPrimaryCodeEditor(timeoutMs = 1800) {
  if (cm) return cm;
  const started = Date.now();
  while (!cm && Date.now() - started < timeoutMs) {
    await new Promise(resolve => setTimeout(resolve, 25));
  }
  if (!cm) throw new Error('Редактор кода не инициализирован. Обновите страницу или проверьте загрузку CodeMirror.');
  return cm;
}

function hydrateSourceEditor(ctx, filePath, content, loadSequence) {
  if (!cm || state.srcCtx !== ctx || ctx.activeFile !== filePath || loadSequence !== _sourceFileLoadSequence) return false;
  const ext = filePath.split('.').pop().toLowerCase();
  _suppressSrcModified = true;
  cm.setOption('readOnly', false);
  cm.setOption('mode', EXT_MODE[ext] || 'htmlmixed');
  cm.setValue(content);
  try { cm.refresh(); } catch {}
  setTimeout(() => {
    if (loadSequence === _sourceFileLoadSequence) _suppressSrcModified = false;
    try { cm?.refresh(); } catch {}
  }, 0);
  updateEditorStats();
  updatePreview();
  return true;
}

function verifyInitialSourceHydration(ctx, filePath, content, loadSequence) {
  // During a constructor deep-link the source tab and CodeMirror are created by
  // separate DOM/startup paths. A late workspace/locale paint used to leave the
  // already-active header.pug visually empty until the user clicked its tab.
  // Re-hydrate only when the editor was cleared, this exact load is still the
  // active one and the user has not started editing.
  const verify = () => {
    if (!cm || state.srcCtx !== ctx || ctx.activeFile !== filePath || ctx.viewingCompiledHtml) return;
    if (loadSequence !== _sourceFileLoadSequence || ctx.modified || !String(content).trim()) return;
    if (cm.getValue().trim()) return;
    hydrateSourceEditor(ctx, filePath, content, loadSequence);
    renderSrcFileTabs();
    renderSplitPaneControls();
  };
  setTimeout(verify, 0);
  setTimeout(verify, 450);
}

async function loadSourceFile(filePath, options = {}) {
  const ctx = state.srcCtx;
  if (!ctx) return;
  const loadSequence = ++_sourceFileLoadSequence;
  if (!options.force && !confirmDiscardHtmlDraft()) return;
  ctx.htmlEditMode = false;
  ctx.htmlDirty = false;

  // Auto-save current file if modified (no blocking confirm)
  if (!ctx.viewingCompiledHtml && ctx.modified && ctx.activeFile) {
    try { await saveCurrentSourceFile(); }
    catch (error) { toast('Не удалось сохранить текущий исходник: ' + error.message, 'error'); return; }
  }

  try {
    await waitForPrimaryCodeEditor();
    const res  = await fetch(`/api/wb/email-file?brand=${encodeURIComponent(ctx.brand)}&mail=${encodeURIComponent(ctx.mail)}&file=${encodeURIComponent(filePath)}`);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error);
    if (state.srcCtx !== ctx || loadSequence !== _sourceFileLoadSequence) return;

    ctx.activeFile = filePath;
    ctx.modified   = false;
    ctx.sourceRevision = 0;
    ctx.sourcePersistedRevision = 0;
    ctx.sourceRevisionValue = stripPreviewArtifacts(data.content);
    ctx.viewingCompiledHtml = false;  // back to source mode
    state.activeFileId = null;

    const ext = filePath.split('.').pop();

    // Load into editor — mode before value guarantees the right tokenizer
    // from line 0. The startup guard below handles a late empty repaint.
    hydrateSourceEditor(ctx, filePath, data.content, loadSequence);
    state.editorType = ext === 'styl' ? 'stylus' : (ext === 'pug' || ext === 'jade' ? 'pug' : 'html');
    document.querySelectorAll('.etype-tab').forEach(t =>
      t.classList.toggle('active', t.dataset.etype === state.editorType)
    );

    // Show save button, hide convert/saveToBase/minify
    r.saveSourceBtn?.classList.remove('hidden');
    r.convertBtn?.classList.add('hidden');
    r.saveToBaseBtn?.classList.add('hidden');
    r.minifyBtn?.classList.add('hidden');
    // Hide compiled view banner
    r.compiledViewBanner?.classList.add('hidden');

    // Track opened files for tab display
    if (!ctx.openedFiles) ctx.openedFiles = [];
    if (!ctx.openedFiles.includes(filePath)) ctx.openedFiles.push(filePath);

    // Update fullscreen mode chip
    const modeChipNames = { pug: 'Pug', jade: 'Pug', styl: 'Stylus', css: 'CSS', html: 'HTML' };
    if (r.fsModeChip) r.fsModeChip.textContent = modeChipNames[ext] || ext.toUpperCase();

    renderSrcFileTabs();
    renderSplitPaneControls();
    applyEditorPaddingNow();
    verifyInitialSourceHydration(ctx, filePath, data.content, loadSequence);
    toast(`📂 ${filePath.split('/').pop()}`, 'info', 1500);
    if (window.WB?.fireFileChange) window.WB.fireFileChange();
  } catch(e) {
    toast('Ошибка загрузки: ' + e.message, 'error');
  }
}

async function repairOpenedSourceNamespaces(ctx = state.srcCtx) {
  if (!ctx || state.srcCtx !== ctx) return false;

  const renamed = ensureValidNamespaceNames(state.namespaces);
  persistNamespaceScope(ctx.brand, ctx.mail, state.namespaces);

  const isMarkup = /\.(?:pug|jade)$/i.test(ctx.activeFile || '');
  if (!isMarkup || ctx.viewingCompiledHtml || !cm) {
    if (renamed.length) toast('Исправлены несовместимые имена namespace', 'warning', 3200);
    return renamed.length > 0;
  }

  const before = stripPreviewArtifacts(cm.getValue());
  const after = repairInvalidNamespaceTokens(before);
  if (after === before) {
    if (renamed.length) toast('Исправлены несовместимые имена namespace', 'warning', 3200);
    return renamed.length > 0;
  }

  _suppressSrcModified = true;
  cm.setValue(after);
  _suppressSrcModified = false;
  ctx.sourceRevisionValue = after;
  bumpEditorRevision(ctx, 'sourceRevision');
  ctx.modified = true;
  renderSrcFileTabs();
  toast('Исправлен namespace в Pug — сохраняю и пересобираю письмо', 'warning', 3600);
  await saveCurrentSourceFile(after, { awaitBuild: true });
  return true;
}

function applyEditorPaddingNow() {
  // padding is handled natively by cm-left-pad gutter — no-op
}

// Wire Ctrl+S to save source file
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key === 's') {
    e.preventDefault();
    const ctx = state.srcCtx;
    if (ctx?.viewingCompiledHtml) {
      if (ctx.htmlEditMode && cmFullscreen?.hasFocus?.()) {
        const fullscreenHtml = cmFullscreen.getValue();
        _suppressSrcModified = true;
        cm?.setValue(fullscreenHtml);
        setTimeout(() => { _suppressSrcModified = false; }, 0);
        markDetachedHtmlBuffer(ctx, fullscreenHtml);
        renderCompiledLocaleControls();
      }
      if (ctx.htmlEditMode && ctx.htmlDirty) r.compiledViewSaveHtmlBtn?.click();
      else toast(ctx.htmlEditMode ? 'В HTML нет новых изменений' : 'HTML связан с Pug и открыт только для чтения', 'info', 1800);
      return;
    }
    if (ctx?.activeFile && !state.activeFileId) saveCurrentSourceFile().catch(() => {});
  }
});

r.saveSourceBtn?.addEventListener('click', () => { saveCurrentSourceFile().catch(() => {}); });

async function saveCurrentSourceFile(contentOverride = null, options = {}) {
  const ctx = state.srcCtx;
  if (!ctx?.activeFile || !cm) return;
  if (ctx.viewingCompiledHtml) {
    // ctx.activeFile intentionally remembers the last Pug tab. It must never
    // be used as a destination while cm contains a localized HTML document.
    throw new Error('HTML-режим нельзя сохранить как исходный Pug-файл');
  }

  let content = stripPreviewArtifacts(typeof contentOverride === 'string' ? contentOverride : cm.getValue());
  const renamed = ensureValidNamespaceNames(state.namespaces);
  const repaired = /\.(?:pug|jade)$/i.test(ctx.activeFile)
    ? repairInvalidNamespaceTokens(content)
    : content;
  const tokenWasRepaired = repaired !== content;
  if (tokenWasRepaired) {
    content = repaired;
    if (state.srcCtx === ctx && ctx.activeFile && !ctx.viewingCompiledHtml) {
      _suppressSrcModified = true;
      cm.setValue(content);
      _suppressSrcModified = false;
      ctx.sourceRevisionValue = content;
      bumpEditorRevision(ctx, 'sourceRevision');
      ctx.modified = true;
      toast('Исправлен недопустимый namespace в Pug', 'warning', 3200);
    }
  }
  persistNamespaceScope(ctx.brand, ctx.mail, state.namespaces);
  if (renamed.length && !tokenWasRepaired) {
    toast('Исправлены несовместимые имена namespace', 'warning', 3200);
  }
  ctx.sourceSaveRequest = {
    file: ctx.activeFile,
    content,
    snapshot: captureEditorRevision(ctx, 'sourceRevision', content),
    awaitBuild: Boolean(options.awaitBuild) || Boolean(ctx.sourceSaveRequest?.awaitBuild),
  };
  if (ctx.sourceSavePromise) return ctx.sourceSavePromise;

  const operation = (async () => {
    let lastBuildPromise = null;
    while (ctx.sourceSaveRequest) {
      const request = ctx.sourceSaveRequest;
      ctx.sourceSaveRequest = null;
      if (state.srcCtx === ctx) {
        r.saveSourceBtn.disabled = true;
        r.saveSourceBtn.textContent = 'Сохраняю…';
      }

      let persistedCurrent = false;
      try {
        const res = await fetch('/api/wb/email-file', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            brand: ctx.brand,
            mail: ctx.mail,
            file: request.file,
            content: request.content,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || 'Не удалось сохранить исходник');

        const currentContent = state.srcCtx === ctx
          && !ctx.viewingCompiledHtml
          && ctx.activeFile === request.file
          ? stripPreviewArtifacts(cm.getValue())
          : null;
        const current = isEditorRevisionCurrent(ctx, 'sourceRevision', currentContent, request.snapshot);
        if (!current) {
          // A newer edit arrived while POST was in flight. The old revision is
          // safely on disk, but it must not clear dirty or trigger a stale build.
          ctx.modified = true;
          if (state.srcCtx === ctx && !ctx.viewingCompiledHtml && ctx.activeFile === request.file) {
            const latest = stripPreviewArtifacts(cm.getValue());
            ctx.sourceSaveRequest = {
              file: request.file,
              content: latest,
              snapshot: captureEditorRevision(ctx, 'sourceRevision', latest),
              awaitBuild: request.awaitBuild || Boolean(ctx.sourceSaveRequest?.awaitBuild),
            };
            renderSrcFileTabs();
          }
          continue;
        }

        ctx.sourcePersistedRevision = request.snapshot.revision;
        ctx.modified = false;
        persistedCurrent = true;
        if (state.srcCtx === ctx) {
          renderSrcFileTabs();
          toast(data.studioModelStale
            ? '✓ Pug сохранён · DnD-модель устарела · HTML собирается в фоне'
            : '✓ Исходник сохранён · HTML собирается в фоне', 'success', data.studioModelStale ? 2800 : 1900);
        }

        // Persistence is complete, so release controls before compilation.
        // A later edit queues another save/build without losing this revision.
        if (state.srcCtx === ctx) {
          r.saveSourceBtn.disabled = false;
          r.saveSourceBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 14 14" fill="none"><path d="M2 1h8l3 3v9H2V1z" stroke="currentColor" stroke-width="1.4"/><rect x="4" y="8" width="6" height="5" rx=".5" stroke="currentColor" stroke-width="1.3"/><path d="M5 1v3h4" stroke="currentColor" stroke-width="1.3"/></svg> Сохранить`;
        }
        const buildPromise = rebuildSourceEmail({ keepSourceView: true, background: true });
        lastBuildPromise = buildPromise;
        if (request.awaitBuild) {
          const ok = await buildPromise;
          if (!ok) throw new Error(ctx.lastBuildError || 'Сборка Pug не завершилась');
        }
      } catch (error) {
        if (!persistedCurrent) ctx.modified = true;
        if (state.srcCtx === ctx) {
          toast(`${persistedCurrent ? 'Ошибка сборки' : 'Ошибка сохранения'}: ${error.message}`, 'error');
        }
        throw error;
      } finally {
        if (state.srcCtx === ctx && !ctx.sourceSaveRequest) {
          r.saveSourceBtn.disabled = false;
          r.saveSourceBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 14 14" fill="none"><path d="M2 1h8l3 3v9H2V1z" stroke="currentColor" stroke-width="1.4"/><rect x="4" y="8" width="6" height="5" rx=".5" stroke="currentColor" stroke-width="1.3"/><path d="M5 1v3h4" stroke="currentColor" stroke-width="1.3"/></svg> Сохранить`;
        }
      }
    }
    return { ok: true, buildPromise: lastBuildPromise };
  })();

  ctx.sourceSavePromise = operation;
  try {
    return await operation;
  } finally {
    if (ctx.sourceSavePromise === operation) ctx.sourceSavePromise = null;
    if (state.srcCtx === ctx) {
      r.saveSourceBtn.disabled = false;
      r.saveSourceBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 14 14" fill="none"><path d="M2 1h8l3 3v9H2V1z" stroke="currentColor" stroke-width="1.4"/><rect x="4" y="8" width="6" height="5" rx=".5" stroke="currentColor" stroke-width="1.3"/><path d="M5 1v3h4" stroke="currentColor" stroke-width="1.3"/></svg> Сохранить`;
    }
  }
}

async function rebuildCurrentSourceFromUi() {
  const ctx = state.srcCtx;
  if (!ctx) return false;
  try {
    if (!ctx.viewingCompiledHtml && ctx.activeFile && ctx.modified) {
      await saveCurrentSourceFile(null, { awaitBuild: true });
      return ctx.buildState !== 'error';
    }
    if (ctx.sourceSavePromise) await ctx.sourceSavePromise;
    return await rebuildSourceEmail({ keepSourceView: !ctx.viewingCompiledHtml });
  } catch (error) {
    if (state.srcCtx === ctx) toast('Не удалось собрать письмо: ' + error.message, 'error');
    return false;
  }
}

let _isBuilding = false;
let _sourceBuildRequested = false;
let _sourceBuildContext = null;
let _sourceBuildPromise = null;

function setSourceBuildState(ctx, buildState, error = '') {
  if (!ctx) return;
  ctx.buildState = buildState;
  ctx.lastBuildError = error || '';
  if (state.srcCtx === ctx) renderSrcFileTabs();
}

async function performSourceEmailBuild(ctx) {
  if (!ctx) return false;
  setSourceBuildState(ctx, 'building');

  try {
    const res  = await fetch('/api/wb/build-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
      noadapt: isNoadaptOn(),
        brand: ctx.brand || undefined,
        mail: ctx.mail || undefined,
        namespaces: buildNamespacesForContext(ctx),
        // Fast editor feedback: warn about weight, but never interrupt typing.
        // Strict all-locale enforcement belongs to requestReleasePreflightBuild.
        releasePreflight: false,
      }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error);
    ctx.lastBuildWarnings = Array.isArray(data.buildWarnings) ? data.buildWarnings : [];
    // С --noadapt полный CSS в <head> — нарочно (Gmail видит десктоп), а не
    // проблема. Не пугаем этим предупреждением на каждой сборке.
    if (isNoadaptOn()) ctx.lastBuildWarnings = ctx.lastBuildWarnings.filter(w => !/head CSS:/i.test(String(w)));
    invalidateLocalePreflight(
      ctx,
      'Pug/Stylus пересобран — запустите all-locales preflight',
      ctx.lastBuildWarnings,
    );
    if (state.srcCtx === ctx && ctx.lastBuildWarnings.length) {
      const firstWarning = String(ctx.lastBuildWarnings[0] || '').replace(/^WARN(?:ING)?[:\s-]*/i, '');
      toast(
        `Сборка завершена с ${ctx.lastBuildWarnings.length} предупрежд.: ${firstWarning}`,
        'warning',
        7000,
      );
    }

    // Refresh available built locales, then cache the effective current locale.
    // The source editor remains active; only an already-open HTML view is
    // refreshed in place.
    const workspace = await refreshCodeWorkspace(ctx);
    // A manual HTML draft (including an override save currently in flight)
    // owns the editor. Do not even request a linked HTML document here: that
    // request could otherwise win the token race after the override was saved.
    // Открытая локаль сама входит в режим правки (тихо), поэтому htmlEditMode
    // ещё не значит, что человек что-то менял. Нет реальных правок и нет
    // override — просто подменяем HTML свежей сборкой (иначе --noadapt и любые
    // правки Pug «не видны»: вес и превью остаются от старого HTML).
    const activeDetached = Boolean(getActiveHtmlLocaleMeta(ctx)?.detached || ctx.compiledHtmlDetached);
    const syncedToTxt = Boolean(ctx.txtSyncedBuffer) && cm?.getValue() === ctx.txtSyncedBuffer;
    ctx.txtSyncedBuffer = null;
    const htmlDraftUntouched = ctx.htmlEditMode && !ctx.htmlOperation && !activeDetached
      && !ctx.htmlDirty && (syncedToTxt || !htmlBufferHasRealEdits(ctx));
    let keepCursor = null;
    if (htmlDraftUntouched) {
      ctx.htmlEditMode = false;
      try { keepCursor = { cursor: cm.getCursor(), scroll: cm.getScrollInfo() }; } catch { keepCursor = null; }
    }
    if (ctx.htmlEditMode || ctx.htmlOperation) {
      const shown = (ctx.activeHtmlLocale || HTML_BASE_LOCALE) === HTML_BASE_LOCALE ? 'Original' : String(ctx.activeHtmlLocale).toUpperCase();
      if (state.srcCtx === ctx && !ctx.htmlOperation && !ctx.syncingOriginalText) toast(
        activeDetached
          ? `✓ Собрано за ${data.duration}мс · у ${shown} ручная версия: Pug и TXT её не обновляют. Вернуть сборку — ↻`
          : `✓ Собрано за ${data.duration}мс · в редакторе ${shown} несохранённая правка HTML, превью обновится после неё`,
        'warning', 6000,
      );
      setSourceBuildState(ctx, 'idle');
      return true;
    }
    const locale = ctx.activeHtmlLocale || workspace.defaultLocale || HTML_BASE_LOCALE;
    const isActiveAtFetch = state.srcCtx === ctx;
    const requestId = isActiveAtFetch ? ++_compiledHtmlRequest : null;
    const htmlRes = await fetch(`/api/wb/code-html?brand=${encodeURIComponent(ctx.brand)}&mail=${encodeURIComponent(ctx.mail)}&locale=${encodeURIComponent(locale)}`);
    const htmlData = await htmlRes.json();
    if (htmlRes.ok && htmlData.ok && (!isActiveAtFetch || requestId === _compiledHtmlRequest)) {
      const isActiveContext = state.srcCtx === ctx;
      const wasViewingHtml = ctx.viewingCompiledHtml;
      useCompiledHtml(ctx, {
        ...htmlData,
        localization: htmlData.localization || data.localization || null,
      });
      if (isActiveContext) {
        if (wasViewingHtml && !ctx.htmlEditMode) {
          applyCompiledHtmlToEditor(ctx, htmlData, false);
          if (keepCursor) {
            try { cm.setCursor(keepCursor.cursor); cm.scrollTo(keepCursor.scroll.left, keepCursor.scroll.top); } catch { /* курсор не критичен */ }
          }
        } else updatePreview();
        const lines = htmlData.html.split('\n').length;
        toast(`✓ HTML обновлён за ${data.duration}мс · ${lines} строк`, 'success');
      }
    } else if (state.srcCtx === ctx) {
      toast(`✓ HTML обновлён за ${data.duration}мс`, 'success');
    }
    setSourceBuildState(ctx, 'idle');
    return true;
  } catch(e) {
    setSourceBuildState(ctx, 'error', e.message);
    if (state.srcCtx === ctx) toast('Ошибка сборки: ' + e.message, 'error');
    return false;
  }
}

async function rebuildSourceEmail(options = {}) {
  const ctx = state.srcCtx;
  if (!ctx) return;
  if (ctx.viewingCompiledHtml && ctx.htmlEditMode && ctx.htmlDirty && !options.keepSourceView) {
    if (!confirmDiscardHtmlDraft()) return;
    ctx.htmlEditMode = false;
    ctx.htmlDirty = false;
  }
  _sourceBuildRequested = true;
  _sourceBuildContext = ctx;
  if (ctx.buildState !== 'building') setSourceBuildState(ctx, 'queued');

  if (_sourceBuildPromise) return _sourceBuildPromise;
  _isBuilding = true;
  _sourceBuildPromise = (async () => {
    let lastOk = true;
    // A save received during an active build flips the flag again. Running the
    // loop serially avoids two compilers writing the same dist directory.
    while (_sourceBuildRequested) {
      _sourceBuildRequested = false;
      const nextCtx = _sourceBuildContext;
      lastOk = await performSourceEmailBuild(nextCtx);
    }
    return lastOk;
  })();

  try {
    return await _sourceBuildPromise;
  } finally {
    _isBuilding = false;
    _sourceBuildPromise = null;
    // No await exists between the loop condition and this cleanup, but keep a
    // defensive restart for future callers that may schedule via callbacks.
    if (_sourceBuildRequested && state.srcCtx) rebuildSourceEmail({ keepSourceView: true, background: true });
  }
}

// ─── Save to base modal ──────────────────────────────────────────────────────
r.saveToBaseBtn?.addEventListener('click', openSaveToBaseModal);

async function openSaveToBaseModal() {
  const modal    = $('saveToBaseModal');
  const backdrop = $('saveToBaseBackdrop');
  if (!modal) return;

  // Populate brand dropdown from API
  const brandSel = $('saveToBaseBrand');
  if (brandSel) {
    try {
      const res  = await fetch('/api/wb/emails');
      const data = await res.json();
      brandSel.innerHTML = '';
      (data.emails || []).forEach(b => {
        const opt = document.createElement('option');
        opt.value = b.brand; opt.textContent = b.brand;
        brandSel.appendChild(opt);
      });
    } catch(e) { /* ignore */ }
  }

  modal.classList.remove('hidden');
  backdrop.classList.remove('hidden');
  $('saveToBaseName')?.focus();
}

function closeSaveToBaseModal() {
  $('saveToBaseModal')?.classList.add('hidden');
  $('saveToBaseBackdrop')?.classList.add('hidden');
  const newBrandRow = $('saveToBaseNewBrandRow');
  if (newBrandRow) newBrandRow.classList.add('hidden');
}

$('closeSaveToBaseBtn')?.addEventListener('click', closeSaveToBaseModal);
$('cancelSaveToBaseBtn')?.addEventListener('click', closeSaveToBaseModal);
$('saveToBaseBackdrop')?.addEventListener('click', closeSaveToBaseModal);

// Update folder preview as user types
$('saveToBaseName')?.addEventListener('input', e => {
  const preview = $('saveToBasePreview');
  if (preview) preview.textContent = `mail-${e.target.value || '…'}`;
});

// Toggle new brand row
$('saveToBaseNewBrandBtn')?.addEventListener('click', () => {
  const row = $('saveToBaseNewBrandRow');
  row?.classList.toggle('hidden');
  if (!row?.classList.contains('hidden')) $('saveToBaseNewBrandInput')?.focus();
});

$('confirmSaveToBaseBtn')?.addEventListener('click', async () => {
  const nameEl    = $('saveToBaseName');
  const brandSel  = $('saveToBaseBrand');
  const newBrandI = $('saveToBaseNewBrandInput');
  const newBrandRow = $('saveToBaseNewBrandRow');

  const name = (nameEl?.value || '').trim();
  if (!name) { toast('Введите название письма', 'warning'); nameEl?.focus(); return; }

  const isNewBrand = !newBrandRow?.classList.contains('hidden');
  let brand = isNewBrand ? (newBrandI?.value || '').trim() : brandSel?.value;
  if (!brand) { toast('Выберите или введите тему (бренд)', 'warning'); return; }

  const html = cm?.getValue() || '';

  const confirmBtn = $('confirmSaveToBaseBtn');
  if (confirmBtn) { confirmBtn.disabled = true; confirmBtn.textContent = 'Сохраняю...'; }

  try {
    // Create brand if new
    if (isNewBrand) {
      const bRes  = await fetch('/api/wb/create-brand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: brand }),
      });
      const bData = await bRes.json();
      if (!bRes.ok && !bData.ok && bRes.status !== 409) throw new Error(bData.error);
    }

    // Read the "save as raw HTML" toggle (added in P1.2 UI fix)
    const rawHtmlChk = document.getElementById('saveToBaseRawHtml');
    const format = (rawHtmlChk && rawHtmlChk.checked) ? 'html' : 'pug';
    const res  = await fetch('/api/wb/email-import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ brand, name, html, createBrand: isNewBrand, format }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error);

    closeSaveToBaseModal();
    toast(`✓ Письмо «${name}» сохранено в ${brand}`, 'success');
    // Refresh email base if open
    if ($('ebTree')?.closest('.panel')?.classList.contains('active')) renderEmailBase();
  } catch(e) {
    toast('Ошибка: ' + e.message, 'error');
  } finally {
    if (confirmBtn) { confirmBtn.disabled = false; confirmBtn.textContent = 'Сохранить'; }
  }
});

// Track source file modifications + auto-compile
let _srcChangeListener   = null;
let _srcAutoCompileTimer = null;
let _suppressSrcModified = false; // set true when setValue() called programmatically
let _backupOffered = true; // legacy flag; versioning is now explicit, never first-keystroke UI

function markSourceModified(ctx = state.srcCtx) {
  if (!ctx?.activeFile || ctx.viewingCompiledHtml) return;
  const current = stripPreviewArtifacts(cm?.getValue() || '');
  if (ctx.sourceRevisionValue !== current) {
    ctx.sourceRevisionValue = current;
    bumpEditorRevision(ctx, 'sourceRevision');
  }
  ctx.modified = true;
  if (ctx.buildState !== 'building') ctx.buildState = 'queued';
  invalidateLocalePreflight(ctx);

  // Reflect modified dot in active tab
  const active = r.srcFileTabs?.querySelector('.src-tab.active');
  if (active && !active.classList.contains('modified')) {
    active.classList.add('modified');
  }

  // Show "pending auto-compile" indicator on the badge
  const badge = r.srcFileTabs?.querySelector('.src-compiled-badge');
  if (badge) badge.classList.add('pending');

  // Debounce: 2 seconds after last keystroke → save + rebuild
  clearTimeout(_srcAutoCompileTimer);
  _srcAutoCompileTimer = setTimeout(async () => {
    if (!state.srcCtx?.activeFile || state.srcCtx.viewingCompiledHtml) return;
    const ext = state.srcCtx.activeFile.split('.').pop().toLowerCase();
    if (['pug', 'jade', 'styl', 'css'].includes(ext)) {
      try {
        await saveCurrentSourceFile();
      } catch { /* silent */ }
    }
  }, 2000);
}

function hookSourceModified() {
  if (!cm) return;

  // Remove previous listener to avoid stacking on multiple email opens
  if (_srcChangeListener) {
    cm.off('change', _srcChangeListener);
    _srcChangeListener = null;
  }
  if (!state.srcCtx) return;
  _backupOffered = true;

  _srcChangeListener = () => {
    // Skip if we set the value ourselves (showCompiledHtml / loadSourceFile)
    if (_suppressSrcModified) return;

    const ctx = state.srcCtx;
    if (state.activeFileId) return;
    if (!ctx?.activeFile) return;

    // Only track modification for actual source files (not compiled HTML view)
    if (ctx.viewingCompiledHtml) return;

    markSourceModified(ctx);
  };

  cm.on('change', _srcChangeListener);
}

// ─── Backup modal ────────────────────────────────────────────────
function _showBackupModal(brand, mail) {
  if (!r.backupModal) return;
  if (r.backupMailName) r.backupMailName.textContent = `${brand} / ${mail}`;
  if (r.backupCopyName) {
    r.backupCopyName.value = suggestMailVersionName(mail, brand);
    setTimeout(() => {
      r.backupCopyName?.focus();
      r.backupCopyName?.select();
    }, 0);
  }
  r.backupModalBackdrop?.classList.remove('hidden');
  r.backupModal.classList.remove('hidden');
}

function _hideBackupModal() {
  r.backupModalBackdrop?.classList.add('hidden');
  r.backupModal?.classList.add('hidden');
}

function _isBackupModalOpen() {
  return !!r.backupModal && !r.backupModal.classList.contains('hidden');
}

// Dismiss on backdrop click → treat as "edit original"
r.backupModalBackdrop?.addEventListener('click', () => {
  _hideBackupModal();
  markSourceModified();
});

r.backupEditOriginalBtn?.addEventListener('click', () => {
  _hideBackupModal();
  // User chose to edit original — keep the already typed change and compile it.
  markSourceModified();
  toast('Редактируете оригинал', 'info');
});

r.backupCreateCopyBtn?.addEventListener('click', async () => {
  const ctx = state.srcCtx;
  if (!ctx) { _hideBackupModal(); return; }
  const copyName = cleanMailFolderName(r.backupCopyName?.value || '') || suggestMailVersionName(ctx.mail, ctx.brand);
  if (copyName === ctx.mail) {
    toast('Имя новой версии должно отличаться от оригинала', 'warning');
    r.backupCopyName?.focus();
    return;
  }
  r.backupCreateCopyBtn.disabled = true;
  r.backupCreateCopyBtn.textContent = '⏳ Создаю...';
  try {
    const res = await fetch('/api/wb/email-clone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ brand: ctx.brand, mail: ctx.mail, newName: copyName })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Ошибка копирования');
    _hideBackupModal();
    toast(`Создана копия: ${copyName} — открываю...`, 'success');
    // Revert the current edit (undo the keystroke that triggered the modal)
    cm.undo();
    // Open the copy instead
    await openSourceContext(ctx.brand, copyName);
    toast(`Теперь редактируете копию: ${copyName}`, 'success');
  } catch(e) {
    toast('Ошибка создания копии: ' + e.message, 'error');
    _hideBackupModal();
  } finally {
    if (r.backupCreateCopyBtn) {
      r.backupCreateCopyBtn.disabled = false;
      r.backupCreateCopyBtn.textContent = '📋 Создать версию';
    }
  }
});

// ═══════════════════════════════════════════════════════════════
// EMAIL BASE FILE MANAGER
// ═══════════════════════════════════════════════════════════════

const ebState = { brands: [], activeBrand: null, contextTarget: null };
let _ebSearchQuery = '';

async function renderEmailBase() {
  const treeEl = $('ebTree');
  if (!treeEl) return;
  treeEl.innerHTML = '<div class="panel-empty" style="padding:8px 12px">Загрузка…</div>';
  try {
    const res  = await fetch('/api/wb/emails');
    if (!res.ok) throw new Error('Сервер недоступен — перезапустите студию');
    const data = await res.json();
    if (!data.ok || !data.emails?.length) {
      treeEl.innerHTML = '<div class="panel-empty">Папок не найдено</div>';
      return;
    }
    ebState.brands = data.emails;
    renderEbTree();
    // Auto-select first brand
    if (data.emails.length && !ebState.activeBrand) {
      selectEbBrand(data.emails[0].brand);
    }
  } catch(e) {
    treeEl.innerHTML = `<div class="panel-empty" style="color:#f87171">${escapeHtml(e.message)}</div>`;
  }
}

function renderEbTree() {
  const treeEl = $('ebTree');
  if (!treeEl) return;
  treeEl.innerHTML = '';
  ebState.brands.forEach(({ brand, mails }) => {
    const row = document.createElement('div');
    row.className = 'eb-tree-brand' + (ebState.activeBrand === brand ? ' active' : '');
    row.dataset.brand = brand;
    row.innerHTML = `
      <svg width="13" height="13" viewBox="0 0 14 14" fill="none" style="flex-shrink:0;opacity:.7">
        <path d="M1 3h4l2 2h6v7H1z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
      </svg>
      <span class="eb-tree-brand-name">${escapeHtml(brand)}</span>
      <span class="eb-tree-badge">${mails.length}</span>`;
    row.addEventListener('click', () => selectEbBrand(brand));
    row.addEventListener('contextmenu', e => {
      e.preventDefault();
      selectEbBrand(brand);
      showEbContextMenu(e, brand, null, row);
    });
    treeEl.appendChild(row);
  });
}

function selectEbBrand(brand) {
  ebState.activeBrand = brand;
  // Update tree active state
  document.querySelectorAll('.eb-tree-brand').forEach(r =>
    r.classList.toggle('active', r.dataset.brand === brand)
  );
  renderEbMailList(brand);
}

function renderEbMailList(brand) {
  const listEl = $('ebMailList');
  if (!listEl) return;
  const entry = ebState.brands.find(b => b.brand === brand);
  if (!entry) { listEl.innerHTML = '<div class="panel-empty">—</div>'; return; }

  listEl.innerHTML = '';
  listEl.oncontextmenu = e => {
    if (e.target.closest('.eb-card, .eb-build-mini-btn, .eb-context-menu')) return;
    e.preventDefault();
    showEbContextMenu(e, brand, null, listEl);
  };

  // Header
  const header = document.createElement('div');
  header.className = 'eb-mail-list-header';
  header.innerHTML = `
    <span>${escapeHtml(brand)}</span>
    <span class="eb-mail-count">${entry.mails.length} писем</span>
    <button class="eb-icon-btn" id="ebNewMailBtn" title="Создать новое письмо" style="color:#22c55e;margin-left:auto">
      <svg width="12" height="12" viewBox="0 0 14 14" fill="none"><path d="M7 1v12M1 7h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
    </button>`;
  listEl.appendChild(header);
  header.querySelector('#ebNewMailBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    createEmailInBrand(brand);
  });

  // Card grid
  const grid = document.createElement('div');
  grid.className = 'eb-card-grid';
  listEl.appendChild(grid);

  // IntersectionObserver for lazy iframe loading
  const previewObserver = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        loadEbCardPreview(en.target);
        previewObserver.unobserve(en.target);
      }
    });
  }, { root: listEl, rootMargin: '120px' });

  // Filter by search query
  const filteredMails = _ebSearchQuery
    ? entry.mails.filter(m => {
        const name = (typeof m === 'string' ? m : m.name).toLowerCase();
        return name.includes(_ebSearchQuery);
      })
    : entry.mails;

  if (!filteredMails.length) {
    grid.innerHTML = `<div class="panel-empty" style="grid-column:1/-1">Ничего не найдено</div>`;
  }

  filteredMails.forEach(mailObj => {
    const mail      = typeof mailObj === 'string' ? mailObj : mailObj.name;
    const isBuilt   = typeof mailObj === 'string' ? true    : mailObj.built;
    const shortName = mail.replace(/^mail-/, '');

    const card = document.createElement('div');
    card.className = 'eb-card' + (isBuilt ? '' : ' eb-mail-unbuilt');
    card.dataset.brand = brand;
    card.dataset.mail  = mail;
    card.dataset.built = isBuilt ? '1' : '0';

    card.innerHTML = `
      <div class="eb-card-preview">
        ${isBuilt
          ? '<div class="eb-card-loading"><span>↻</span></div>'
          : '<div class="eb-card-placeholder"><span>Не собрано</span></div>'}
      </div>
      <div class="eb-card-footer">
        <span class="eb-card-name" title="${escapeHtml(mail)}">${escapeHtml(shortName)}</span>
        ${!isBuilt ? '<span class="eb-unbuilt-badge" title="Не собрано — нажмите ↺">●</span>' : ''}
        <button class="eb-build-mini-btn" title="Пересобрать">↺</button>
      </div>`;

    card.addEventListener('click', (e) => {
      if (e.target.classList.contains('eb-build-mini-btn')) return;
      document.querySelectorAll('.eb-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      if (isBuilt) {
        loadEmailFromBase(brand, mail, card);
      } else {
        buildEmail(brand, mail, card).then(() => renderEmailBase());
      }
    });
    card.querySelector('.eb-build-mini-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      buildEmail(brand, mail, e.currentTarget).then(() => renderEmailBase());
    });
    card.addEventListener('contextmenu', e => {
      e.preventDefault();
      e.stopPropagation();
      showEbContextMenu(e, brand, mail, card);
    });

    grid.appendChild(card);
    if (isBuilt) previewObserver.observe(card);
  });
}

async function loadEbCardPreview(card) {
  const brand     = card.dataset.brand;
  const mail      = card.dataset.mail;
  const previewEl = card.querySelector('.eb-card-preview');
  if (!previewEl || card.dataset.built !== '1') return;

  try {
    const res  = await fetch(`/api/wb/email?brand=${encodeURIComponent(brand)}&mail=${encodeURIComponent(mail)}`);
    const data = await res.json();
    if (!data.ok || !data.html) throw new Error('no html');

    const iframe = document.createElement('iframe');
    // Passive thumbnail only: never execute email runtime here. Raw email scripts
    // can request same-origin protected URLs and trigger the browser Basic Auth prompt.
    iframe.setAttribute('sandbox', '');
    previewEl.innerHTML = '';
    previewEl.appendChild(iframe);
    // srcdoc is safer and works without a server round-trip for rendering
    iframe.srcdoc = sanitizeHtmlForPassivePreview(data.html);
  } catch {
    previewEl.innerHTML = '<div class="eb-card-placeholder"><span>Нет превью</span></div>';
  }
}

async function loadEmailFromBase(brand, mail, btnEl, options = {}) {
  try {
    btnEl?.classList.add('loading');

    // Try source context first (preferred — gives Pug/Stylus tabs)
    let srcLoaded = false;
    try {
      await openSourceContext(brand, mail, options);
      srcLoaded = true;
    } catch { /* source context optional */ }

    if (srcLoaded) {
      // Source context loaded — no need for a separate HTML file tab
      // Remove any old HTML file tab with same name to avoid duplicates
      const name = `${brand}__${mail}.html`;
      const oldFile = state.files.find(f => f.name === name);
      if (oldFile) {
        state.files = state.files.filter(f => f.id !== oldFile.id);
        r.fileTabs.querySelector(`[data-file-id="${oldFile.id}"]`)?.remove();
        if (!state.files.length) {
          const emptyTab = document.createElement('div');
          emptyTab.className = 'file-tab';
          emptyTab.dataset.fileId = '__empty__';
          emptyTab.innerHTML = '<span class="file-tab-name">Без файла</span>';
          r.fileTabs.appendChild(emptyTab);
        }
      }
    } else {
      // No source context — fall back to loading compiled HTML as a plain file
      const res  = await fetch(`/api/wb/email?brand=${encodeURIComponent(brand)}&mail=${encodeURIComponent(mail)}`);
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Ошибка загрузки');

      const name = `${brand}__${mail}.html`;
      const existing = state.files.find(f => f.name === name);
      if (existing) {
        activateFile(existing.id);
      } else {
        const id = uid();
        state.files.push({ id, name, html: data.html });
        r.fileTabs.querySelector('[data-file-id="__empty__"]')?.remove();
        renderFileTab({ id, name, html: data.html });
        activateFile(id);
        saveToLocalStorage();
      }
    }

    if (!srcLoaded || state.srcCtx?.viewingCompiledHtml) r.saveSourceBtn?.classList.add('hidden');
    hookSourceModified();
    closePanel();
    toast(`Открыт: ${brand} / ${mail.replace(/^mail-/, '')}`, 'success');
  } catch(e) {
    toast('Ошибка загрузки: ' + e.message, 'error');
  } finally {
    btnEl?.classList.remove('loading');
  }
}

async function buildEmail(brand, mail, btnEl) {
  const statusEl = $('emailBuildStatus');
  btnEl?.classList.add('loading');
  if (statusEl) {
    statusEl.textContent = `Собираю ${brand} / ${mail}…`;
    statusEl.classList.remove('hidden');
  }
  try {
    const isOpenMail = state.srcCtx?.brand === brand && state.srcCtx?.mail === mail;
    const targetNamespaces = isOpenMail
      ? userNamespaces(state.namespaces)
      : userNamespaces(readNamespaceScope(brand, mail));
    const res  = await fetch('/api/wb/build-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
      noadapt: isNoadaptOn(),
        brand,
        mail,
        namespaces: targetNamespaces,
        releasePreflight: false,
      }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Ошибка сборки');

    if (statusEl) statusEl.textContent = `✓ Собрано за ${data.duration}мс`;
    toast(`Сборка готова: ${mail}`, 'success');

    // Auto-load the newly built HTML
    await loadEmailFromBase(brand, mail, null);
  } catch(e) {
    if (statusEl) statusEl.textContent = '✗ ' + e.message;
    toast('Ошибка сборки: ' + e.message, 'error');
  } finally {
    btnEl?.classList.remove('loading');
    if (statusEl) setTimeout(() => statusEl.classList.add('hidden'), 6000);
  }
}

$('refreshEmailBaseBtn')?.addEventListener('click', renderEmailBase);

// ─── Create new brand ────────────────────────────────────────────
$('ebNewBrandBtn')?.addEventListener('click', async () => {
  const name = prompt('Название новой темы (бренда):');
  if (!name) return;
  try {
    const res  = await fetch('/api/wb/create-brand', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim() }),
    });
    const data = await res.json();
    if (!data.ok && res.status !== 409) throw new Error(data.error);
    if (res.status === 409) { toast('Тема уже существует', 'warning'); return; }
    toast(`✓ Создана тема: ${name}`, 'success');
    renderEmailBase();
  } catch(e) { toast('Ошибка: ' + e.message, 'error'); }
});

// ─── Context menu ───────────────────────────────────────────────
function showEbContextMenu(e, brand, mail, rowEl) {
  const menu = $('ebContextMenu');
  if (!menu) return;
  const isBrand = !mail;
  ebState.contextTarget = { brand, mail, rowEl, type: isBrand ? 'brand' : 'mail' };
  $('ebCtxCreate')?.classList.toggle('hidden', !brand);
  $('ebCtxOpen')?.classList.toggle('hidden', isBrand);
  $('ebCtxClone')?.classList.toggle('hidden', isBrand);
  $('ebCtxRename')?.classList.toggle('hidden', isBrand);
  $('ebCtxDelete')?.classList.toggle('hidden', isBrand);
  menu.querySelector('.eb-ctx-sep')?.classList.toggle('hidden', isBrand);
  menu.style.left = e.clientX + 'px';
  menu.style.top  = e.clientY + 'px';
  menu.classList.remove('hidden');
}

function hideEbContextMenu() {
  $('ebContextMenu')?.classList.add('hidden');
  ebState.contextTarget = null;
}

document.addEventListener('click', hideEbContextMenu);
document.addEventListener('keydown', e => { if (e.key === 'Escape') hideEbContextMenu(); });

$('ebCtxCreate')?.addEventListener('click', async () => {
  const { brand } = ebState.contextTarget || {};
  if (brand) await createEmailInBrand(brand);
});

$('ebCtxOpen')?.addEventListener('click', () => {
  const { brand, mail, rowEl } = ebState.contextTarget || {};
  if (brand && mail) loadEmailFromBase(brand, mail, rowEl);
});

async function createEmailInBrand(brand) {
  if (!brand) return;
  const rawName = prompt(`Создать новое письмо в "${brand}":`, 'mail-new-email');
  const name = cleanMailFolderName(rawName);
  if (!name) return;
  try {
    const res = await fetch('/api/wb/email-import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ brand, name, html: '', createBrand: false }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error);
    toast(`Создано: ${data.mail || name}`, 'success');
    await renderEmailBase();
    await openSourceContext(brand, data.mail || name);
    hookSourceModified();
  } catch(e) {
    toast('Ошибка создания: ' + e.message, 'error');
  }
}

async function cloneEmailBaseMail(brand, mail) {
  if (!brand || !mail) return;
  const newName = cleanMailFolderName(prompt(`Клонировать "${mail}" как:`, suggestMailVersionName(mail, brand)));
  if (!newName || newName === mail) return;
  try {
    const res  = await fetch('/api/wb/email-clone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ brand, mail, newName }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error);
    toast(`Клонировано: ${newName}`, 'success');
    renderEmailBase();
    openSourceContext(brand, newName);
  } catch(e) {
    toast('Ошибка: ' + e.message, 'error');
  }
}

async function renameEmailBaseMail(brand, mail) {
  if (!brand || !mail) return;
  const newName = cleanMailFolderName(prompt(`Переименовать "${mail}" в:`, mail));
  if (!newName || newName === mail) return;
  try {
    const res  = await fetch('/api/wb/email-rename', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ brand, mail, newName }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error);
    toast(`Переименовано в: ${newName}`, 'success');
    if (state.srcCtx?.brand === brand && state.srcCtx?.mail === mail) {
      state.srcCtx.mail = newName;
      updateTopbarSrcTab(state.srcCtx);
      saveToLocalStorage();
    }
    renderEmailBase();
  } catch(e) {
    toast('Ошибка: ' + e.message, 'error');
  }
}

async function deleteEmailBaseMail(brand, mail) {
  if (!brand || !mail) return;
  if (!confirm(`Удалить "${mail}" из базы? Папка будет перемещена в _trash.`)) return;
  try {
    const res  = await fetch('/api/wb/email-delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ brand, mail }),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error);
    if (state.srcCtx?.brand === brand && state.srcCtx?.mail === mail) {
      r.srcFileTabs?.querySelector('.src-close-btn')?.click();
    }
    toast(`Удалено в _trash: ${mail}`, 'success');
    renderEmailBase();
  } catch(e) {
    toast('Ошибка: ' + e.message, 'error');
  }
}

$('ebCtxClone')?.addEventListener('click', async () => {
  const { brand, mail } = ebState.contextTarget || {};
  await cloneEmailBaseMail(brand, mail);
});

$('ebCtxRename')?.addEventListener('click', async () => {
  const { brand, mail } = ebState.contextTarget || {};
  await renameEmailBaseMail(brand, mail);
});

$('ebCtxDelete')?.addEventListener('click', async () => {
  const { brand, mail } = ebState.contextTarget || {};
  await deleteEmailBaseMail(brand, mail);
});

// ═══════════════════════════════════════════════════════════════
// EXPORT TXT
// ═══════════════════════════════════════════════════════════════

// ─── Email structure: segment a ready email into blocks + reorder/delete ──────
// Mirrors src/email-segment.js (tested). Works on the open HTML email — top-level
// <table class="... row ..."> are the blocks. No markers baked into the email.
function _matchTableEnd(html, openStart) {
  const re = /<\/?table\b[^>]*>/gi; re.lastIndex = openStart;
  let depth = 0, m;
  while ((m = re.exec(html)) !== null) {
    if (m[0][1] === '/') { depth -= 1; if (depth === 0) return m.index + m[0].length; }
    else depth += 1;
  }
  return -1;
}
function segmentEmailBlocks(html) {
  const src = String(html || ''); const blocks = [];
  const re = /<table\b[^>]*>/gi; let m, coveredEnd = 0;
  while ((m = re.exec(src)) !== null) {
    if (m.index < coveredEnd) continue;
    const cls = (m[0].match(/class\s*=\s*["']([^"']*)["']/i) || [])[1] || '';
    if (!/(^|\s)row(\s|$)/.test(cls)) continue;
    const end = _matchTableEnd(src, m.index); if (end < 0) continue;
    const text = src.slice(m.index, end).replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
    blocks.push({ index: blocks.length, start: m.index, end, label: cls.split(/\s+/).filter(c => c && c !== 'row').join(' ') || 'row', preview: text.slice(0, 60) });
    coveredEnd = end; re.lastIndex = end;
  }
  return blocks;
}
function _removeEmailBlock(html, index) {
  const b = segmentEmailBlocks(html)[index]; if (!b) return html;
  return html.slice(0, b.start) + html.slice(b.end);
}
function _moveEmailBlock(html, from, to) {
  const blocks = segmentEmailBlocks(html);
  if (!blocks[from] || from === to || to < 0 || to > blocks.length) return html;
  const moved = html.slice(blocks[from].start, blocks[from].end);
  const rest = html.slice(0, blocks[from].start) + html.slice(blocks[from].end);
  const after = segmentEmailBlocks(rest);
  const adjustedTo = to > from ? to - 1 : to;
  const insertAt = after[adjustedTo] ? after[adjustedTo].start : rest.length;
  return rest.slice(0, insertAt) + moved + rest.slice(insertAt);
}
function _structureApply(newHtml, label) {
  pushUndoSnapshot(label || 'Структура');
  cm.setValue(typeof prettyHtml === 'function' ? prettyHtml(newHtml) : newHtml);
  if (typeof updateEditorStats === 'function') updateEditorStats();
  updatePreview();
  renderStructurePanel();
}
function renderStructurePanel() {
  const list = document.getElementById('structureList');
  const hint = document.getElementById('structureHint');
  if (!list) return;
  if (!cm || state.editorType !== 'html') {
    list.innerHTML = '<div class="panel-empty">Работает на HTML-письме. Открой/вставь HTML.</div>';
    if (hint) hint.textContent = '';
    return;
  }
  const html = cm.getValue();
  const blocks = segmentEmailBlocks(html);
  if (hint) hint.textContent = blocks.length ? `${blocks.length} блок(ов) · перетаскивание стрелками, ✕ — удалить` : '';
  if (!blocks.length) { list.innerHTML = '<div class="panel-empty">Секции не найдены (нужны table.row…). Разметка работает на письмах из вашей базы.</div>'; return; }
  list.innerHTML = '';
  blocks.forEach((b, i) => {
    const row = document.createElement('div');
    row.className = 'structure-item';
    row.innerHTML =
      `<span class="structure-item-label">${i + 1}. ${escapeHtml(b.label)}</span>` +
      `<span class="structure-item-preview">${escapeHtml(b.preview)}</span>` +
      `<span class="structure-item-acts">` +
        `<button data-act="up" title="Выше" ${i === 0 ? 'disabled' : ''}>▲</button>` +
        `<button data-act="down" title="Ниже" ${i === blocks.length - 1 ? 'disabled' : ''}>▼</button>` +
        `<button data-act="del" title="Удалить">✕</button>` +
      `</span>`;
    row.querySelector('[data-act="up"]').addEventListener('click', () => _structureApply(_moveEmailBlock(cm.getValue(), i, i - 1), 'Блок выше'));
    row.querySelector('[data-act="down"]').addEventListener('click', () => _structureApply(_moveEmailBlock(cm.getValue(), i, i + 2), 'Блок ниже'));
    row.querySelector('[data-act="del"]').addEventListener('click', () => { if (confirm('Удалить блок «' + b.label + '»?')) _structureApply(_removeEmailBlock(cm.getValue(), i), 'Удалён блок'); });
    list.appendChild(row);
  });
}

function renderExportList() {
  if (!state.namespaces.length) {
    r.exportLocaleList.innerHTML = '<div class="panel-empty">Нет загруженных локалей</div>';
    return;
  }
  let html = '';
  const exportable = state.namespaces.filter(ns => !ns.builtin);
  if (!exportable.length) {
    r.exportLocaleList.innerHTML = '<div class="panel-empty">Нет пользовательских локалей (футер не выгружается)</div>';
    return;
  }
  exportable.forEach(ns => {
    Object.keys(ns.locales).forEach(code => {
      html += `<button class="export-locale-btn" data-ns="${ns.id}" data-code="${code}">
        <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
          <path d="M6.5 1v8M4 7l2.5 3 2.5-3M1 12h11" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
        </svg>
        ${escapeHtml(ns.name)} / ${escapeHtml(code.toUpperCase())}
      </button>`;
    });
  });
  r.exportLocaleList.innerHTML = html || '<div class="panel-empty">Нет локалей</div>';
  r.exportLocaleList.querySelectorAll('[data-ns]').forEach(b =>
    b.addEventListener('click', () => exportTxt(b.dataset.ns, b.dataset.code))
  );
}

function exportTxt(nsId, code) {
  const ns = getNs(nsId);
  if (!ns) return;
  const content = ns.localeRaw?.[code] ?? serializeTxt(ns.locales[code] || []);
  const blob = new Blob([content], { type:'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href:url, download:`${code}.txt` }).click();
  URL.revokeObjectURL(url);
  toast(`Экспорт ${code.toUpperCase()} готов`, 'success');
}

// Export ALL namespaces / locales as one ZIP
$('exportAllZipBtn')?.addEventListener('click', async () => {
  if (!state.namespaces.length) { toast('Нет загруженных локалей', 'warning'); return; }
  if (typeof JSZip === 'undefined') { toast('JSZip не загружен', 'error'); return; }

  const btn = $('exportAllZipBtn');
  btn.disabled = true;
  btn.textContent = 'Упаковываю…';

  try {
    const zip = new JSZip();
    // Built-in namespaces (footer_upload 🔒) are service data — never exported,
    // so the user gets back exactly the texts they uploaded, as a folder.
    const exportable = state.namespaces.filter(ns => !ns.builtin);
    if (!exportable.length) { toast('Нет пользовательских локалей для экспорта (футер не выгружается)', 'warning'); btn.disabled = false; btn.innerHTML = `<svg width="12" height="12" viewBox="0 0 14 14" fill="none"><path d="M7 1v8M4 7l3 3 3-3M1 12h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg> Скачать всё (ZIP)`; return; }
    const single = exportable.length === 1;
    exportable.forEach(ns => {
      // One namespace → put locale files at the ZIP root (flat folder of txt).
      // Multiple → keep a subfolder per namespace.
      const folder = single ? zip : zip.folder(ns.name);
      Object.keys(ns.locales).forEach(code => {
        const content = ns.localeRaw?.[code] ?? serializeTxt(ns.locales[code] || []);
        folder.file(`${code}.txt`, content);
      });
    });

    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
    const url  = URL.createObjectURL(blob);
    const name = (state.files.find(f => f.id === state.activeFileId)?.name || 'locales')
                  .replace(/\.html?$/i, '') + '-locales.zip';
    Object.assign(document.createElement('a'), { href: url, download: name }).click();
    URL.revokeObjectURL(url);
    toast('ZIP скачан', 'success');
  } catch(e) {
    toast('Ошибка ZIP: ' + e.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<svg width="12" height="12" viewBox="0 0 14 14" fill="none"><path d="M7 1v8M4 7l3 3 3-3M1 12h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg> Скачать всё (ZIP)`;
  }
});

// ═══════════════════════════════════════════════════════════════
// RESIZE HANDLE
// ═══════════════════════════════════════════════════════════════

(function initResize() {
  let drag=false, startX=0, startW=0;

  const refreshEditorsAfterResize = () => {
    cm?.refresh();
    cmSplit?.refresh();
    cmFullscreen?.refresh();
    cmFullscreenSplit?.refresh();
  };

  const clampEditorWidth = width => {
    const total = r.workspace.offsetWidth;
    const minEditor = Math.min(360, Math.max(280, total * 0.22));
    const minPreview = Math.min(420, Math.max(260, total * 0.24));
    return Math.max(minEditor, Math.min(width, total - minPreview));
  };

  const setEditorWidth = (width, refresh = false) => {
    const newW = clampEditorWidth(width);
    r.editorPane.style.width = newW + 'px';
    r.editorPane.style.flex = 'none';
    if (refresh) requestAnimationFrame(refreshEditorsAfterResize);
  };

  const saveSplitRatio = () => {
    const total = r.workspace.offsetWidth;
    if (total > 0) localStorage.setItem(LS_WORKSPACE_SPLIT, String(r.editorPane.offsetWidth / total));
  };

  const restoreSplitRatio = () => {
    const total = r.workspace.offsetWidth;
    const saved = Number(localStorage.getItem(LS_WORKSPACE_SPLIT));
    if (total > 0 && Number.isFinite(saved) && saved > 0.18 && saved < 0.82) {
      setEditorWidth(total * saved, true);
    }
  };

  restoreSplitRatio();
  window.addEventListener('resize', debounce(restoreSplitRatio, 120));

  r.resizeHandle.addEventListener('mousedown', e => {
    drag=true; startX=e.clientX; startW=r.editorPane.offsetWidth;
    r.resizeHandle.classList.add('dragging');
    r.workspace?.classList.add('is-resizing');
    document.body.style.cursor='col-resize';
    document.body.style.userSelect='none';
    e.preventDefault();
  });
  document.addEventListener('mousemove', e => {
    if (!drag) return;
    setEditorWidth(startW + e.clientX - startX);
  });
  document.addEventListener('mouseup', () => {
    if (!drag) return;
    drag=false;
    r.resizeHandle.classList.remove('dragging');
    r.workspace?.classList.remove('is-resizing');
    document.body.style.cursor=''; document.body.style.userSelect='';
    saveSplitRatio();
    refreshEditorsAfterResize();
  });
  r.resizeHandle.addEventListener('dblclick', () => {
    const total = r.workspace.offsetWidth;
    setEditorWidth(total * 0.5, true);
    saveSplitRatio();
    toast('Ширина панелей сброшена 50/50', 'info', 1400);
  });
})();

// ═══════════════════════════════════════════════════════════════
// BOTTOM BAR PANELS
// ═══════════════════════════════════════════════════════════════

document.querySelectorAll('.bottom-tool-btn[data-panel]').forEach(btn =>
  btn.addEventListener('click', () => togglePanel(btn.dataset.panel, btn))
);
$('bottomBarToggle').addEventListener('click', closePanel);

function togglePanel(id, btn) { if (state.activePanel===id) closePanel(); else { closePanel(); openPanel(id,btn); } }
function clampBottomPanelHeight(height) {
  const max = Math.max(180, window.innerHeight - 52);  // fill almost to the top bar
  return Math.round(Math.max(160, Math.min(max, height)));
}
function restoreBottomPanelHeight() {
  const saved = Number(localStorage.getItem(LS_BOTTOM_PANEL_HEIGHT));
  if (Number.isFinite(saved) && saved > 0) {
    r.bottomBar.style.height = `${clampBottomPanelHeight(saved)}px`;
  } else {
    r.bottomBar.style.height = '';
  }
}
function openPanel(id, btn) {
  state.activePanel = id;
  r.bottomBar.dataset.state = 'expanded';
  restoreBottomPanelHeight();
  document.querySelectorAll('.bottom-tool-btn').forEach(b => b.classList.remove('active'));
  btn?.classList.add('active');
  // Use classList (not hidden attr) because panels have class="hidden" in HTML
  document.querySelectorAll('.bottom-panel').forEach(p => p.classList.add('hidden'));
  const panel = $(`panel-${id}`);
  if (panel) panel.classList.remove('hidden');
  if (id==='structure') renderStructurePanel();
  if (id==='export')    renderExportList();
  if (id==='brands')    renderBrands();
  if (id==='emailbase') renderEmailBase();
}
function closePanel() {
  state.activePanel = null;
  r.bottomBar.dataset.state = 'collapsed';
  r.bottomBar.style.height = '';
  document.querySelectorAll('.bottom-tool-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.bottom-panel').forEach(p => p.classList.add('hidden'));
}

(function setupBottomPanelResize() {
  if (!r.bottomResizeHandle || !r.bottomBar) return;
  let startY = 0;
  let startHeight = 0;
  const onMove = e => {
    const next = clampBottomPanelHeight(startHeight + (startY - e.clientY));
    r.bottomBar.style.height = `${next}px`;
  };
  const onUp = () => {
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', onUp);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    r.bottomBar.classList.remove('resizing');
    const h = r.bottomBar.getBoundingClientRect().height;
    if (h > 0) localStorage.setItem(LS_BOTTOM_PANEL_HEIGHT, String(clampBottomPanelHeight(h)));
  };
  r.bottomResizeHandle.addEventListener('mousedown', e => {
    if (r.bottomBar.dataset.state !== 'expanded') return;
    e.preventDefault();
    startY = e.clientY;
    startHeight = r.bottomBar.getBoundingClientRect().height || 220;
    r.bottomBar.classList.add('resizing');
    document.body.style.cursor = 'ns-resize';
    document.body.style.userSelect = 'none';
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
})();

// ═══════════════════════════════════════════════════════════════
// BRANDS
// ═══════════════════════════════════════════════════════════════

const BRAND_TOKENS = [
  'color','color2','onColor','accent','refColor',
  'bg','surface','surfaceVariant','onSurface',
  'btnRadius','radiusSm','radiusLg','leftBorder','borderRamka',
  'paddingL','paddingM','paddingS','paddingXS',
];

function applyBrandTokens(html, brand) {
  // Replace {{brand.token}} with brand value
  // Also logo/logoWidth/logoPos
  const allTokens = { logo: brand.logoUrl || '', logoWidth: brand.logoWidth || '', logoPos: brand.logoPos || 'left', ...brand.tokens };
  Object.entries(allTokens).forEach(([key, val]) => {
    if (!val) return;
    const re = new RegExp('\\{\\{\\s*brand\\.' + key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + '\\s*\\}\\}', 'g');
    html = html.replace(re, escapeHtml(val));
  });
  return html;
}

function renderBrands() {
  if (!state.brands.length) {
    r.brandsGrid.innerHTML = '<div class="panel-empty">Нет брендов. Нажми «Создать бренд» чтобы добавить первый.</div>';
    return;
  }
  r.brandsGrid.innerHTML = '';
  state.brands.forEach(brand => {
    const isApplied = brand.id === state.activeBrandId;
    const card = document.createElement('div');
    card.className = 'brand-card' + (isApplied ? ' applied' : '');
    card.dataset.brandId = brand.id;

    // Logo area
    const logoEl = document.createElement('div');
    logoEl.className = 'brand-card-logo';
    if (brand.logoUrl) {
      logoEl.innerHTML = `<img src="${escapeHtml(brand.logoUrl)}" alt="${escapeHtml(brand.name)}" onerror="this.parentElement.innerHTML='<div class=brand-card-logo-placeholder>🎨</div>'" />`;
    } else {
      const bg = brand.tokens?.color || '#888';
      logoEl.innerHTML = `<div class="brand-card-logo-placeholder" style="background:${escapeHtml(bg)};border:none;color:#fff;font-weight:700;font-size:14px">${escapeHtml(brand.name.slice(0,1))}</div>`;
    }

    // Body
    const swatches = [brand.tokens?.color, brand.tokens?.color2, brand.tokens?.accent, brand.tokens?.bg]
      .filter(Boolean)
      .map(c => `<span class="brand-swatch" style="background:${escapeHtml(c)}" title="${escapeHtml(c)}"></span>`)
      .join('');
    const body = document.createElement('div');
    body.className = 'brand-card-body';
    body.innerHTML = `<div class="brand-card-name">${escapeHtml(brand.name)}</div>
      <div class="brand-card-color-row">${swatches}</div>`;

    // Actions
    const actions = document.createElement('div');
    actions.className = 'brand-card-actions';
    const editBtn = document.createElement('button');
    editBtn.className = 'brand-card-btn';
    editBtn.textContent = '✎ Изменить';
    editBtn.addEventListener('click', e => { e.stopPropagation(); openBrandModal(brand.id); });
    const applyBtn = document.createElement('button');
    applyBtn.className = 'brand-card-btn apply' + (isApplied ? ' applied' : '');
    applyBtn.textContent = isApplied ? '✓ Применён' : 'Применить';
    applyBtn.addEventListener('click', e => { e.stopPropagation(); toggleBrand(brand.id); });

    actions.appendChild(editBtn);
    actions.appendChild(applyBtn);

    if (isApplied) {
      const badge = document.createElement('div');
      badge.className = 'brand-card-applied-badge';
      badge.textContent = 'ON';
      card.appendChild(badge);
    }

    card.appendChild(logoEl);
    card.appendChild(body);
    card.appendChild(actions);
    r.brandsGrid.appendChild(card);
  });

  // Update active info bar
  const activeBrand = state.brands.find(b => b.id === state.activeBrandId);
  r.brandsActiveInfo.classList.toggle('hidden', !activeBrand);
  if (activeBrand) r.brandsActiveName.textContent = activeBrand.name;

  // Update preview badge
  if (r.previewBrandBadge) {
    r.previewBrandBadge.classList.toggle('hidden', !activeBrand);
    if (activeBrand) r.previewBrandBadge.textContent = activeBrand.name;
  }
}

function toggleBrand(brandId) {
  state.activeBrandId = (state.activeBrandId === brandId) ? null : brandId;
  renderBrands();
  updatePreview();
  const b = state.brands.find(x => x.id === brandId);
  if (state.activeBrandId) toast(`Бренд "${b?.name}" применён`, 'success', 1800);
  else toast('Бренд сброшен', 'info', 1500);
  saveToLocalStorage();
}

// ─── Brand modal ─────────────────────────────────────────────────

function openBrandModal(brandId = null) {
  state._editBrandId = brandId;
  const brand = brandId ? state.brands.find(b => b.id === brandId) : null;

  r.brandModalTitle.textContent = brand ? 'Редактировать бренд' : 'Создать бренд';
  r.deleteBrandBtn.classList.toggle('hidden', !brand);

  // Fill fields
  r.brandName.value     = brand?.name     || '';
  r.brandLogoUrl.value  = brand?.logoUrl  || '';
  r.brandLogoWidth.value= brand?.logoWidth|| '';
  r.brandLogoPos.value  = brand?.logoPos  || '';
  updateBrandLogoPreview();

  // Fill token inputs
  r.brandModal.querySelectorAll('.brand-token-input').forEach(inp => {
    inp.value = brand?.tokens?.[inp.dataset.token] || '';
  });

  r.brandModalBackdrop.classList.remove('hidden');
  r.brandModal.classList.remove('hidden');
  setTimeout(() => r.brandName.focus(), 50);
}

function closeBrandModal() {
  r.brandModalBackdrop.classList.add('hidden');
  r.brandModal.classList.add('hidden');
  state._editBrandId = null;
}

function updateBrandLogoPreview() {
  const url = r.brandLogoUrl.value.trim();
  if (url) {
    r.brandLogoPreview.innerHTML = `<img src="${escapeHtml(url)}" style="max-height:84px;max-width:100%;object-fit:contain" onerror="this.parentElement.innerHTML='<span style=color:var(--text-3);font-size:11px>Ошибка загрузки</span>'" />`;
  } else {
    r.brandLogoPreview.innerHTML = '<span style="color:var(--text-3);font-size:11px">Логотип</span>';
  }
}

function saveBrand() {
  const name = r.brandName.value.trim();
  if (!name) { r.brandName.focus(); toast('Введите название бренда', 'warning'); return; }

  const tokens = {};
  r.brandModal.querySelectorAll('.brand-token-input').forEach(inp => {
    if (inp.value.trim()) tokens[inp.dataset.token] = inp.value.trim();
  });

  if (state._editBrandId) {
    const brand = state.brands.find(b => b.id === state._editBrandId);
    if (brand) {
      brand.name      = name;
      brand.logoUrl   = r.brandLogoUrl.value.trim();
      brand.logoWidth = r.brandLogoWidth.value.trim();
      brand.logoPos   = r.brandLogoPos.value.trim();
      brand.tokens    = tokens;
    }
    toast(`Бренд "${name}" обновлён`, 'success');
  } else {
    state.brands.push({
      id: `brand-${uid()}`,
      name,
      logoUrl:   r.brandLogoUrl.value.trim(),
      logoWidth: r.brandLogoWidth.value.trim(),
      logoPos:   r.brandLogoPos.value.trim(),
      tokens,
    });
    toast(`Бренд "${name}" создан`, 'success');
  }

  renderBrands();
  if (state.activeBrandId) updatePreview();
  saveToLocalStorage();
  closeBrandModal();
}

function deleteBrand() {
  const brand = state.brands.find(b => b.id === state._editBrandId);
  if (!brand || !confirm(`Удалить бренд "${brand.name}"?`)) return;
  state.brands = state.brands.filter(b => b.id !== state._editBrandId);
  if (state.activeBrandId === state._editBrandId) {
    state.activeBrandId = null;
    updatePreview();
  }
  renderBrands();
  saveToLocalStorage();
  toast(`Бренд удалён`, 'success');
  closeBrandModal();
}

// Brand event listeners
r.createBrandBtn.addEventListener('click', () => openBrandModal());
r.closeBrandModalBtn.addEventListener('click', closeBrandModal);
r.cancelBrandBtn.addEventListener('click', closeBrandModal);
r.brandModalBackdrop.addEventListener('click', closeBrandModal);
r.saveBrandBtn.addEventListener('click', saveBrand);
r.deleteBrandBtn.addEventListener('click', deleteBrand);
r.brandsResetBtn.addEventListener('click', () => { state.activeBrandId = null; renderBrands(); updatePreview(); saveToLocalStorage(); });
r.previewBrandBadge?.addEventListener('click', () => openPanel('brands', document.querySelector('[data-panel="brands"]')));

// Live logo preview
r.brandLogoUrl.addEventListener('input', debounce(updateBrandLogoPreview, 400));

// ═══════════════════════════════════════════════════════════════
// PDF EXPORT
// ═══════════════════════════════════════════════════════════════

r.exportPdfBtn.addEventListener('click', async () => {
  const doc = r.previewFrame.contentDocument;
  if (!doc?.body?.innerHTML.trim()) { toast('Нет контента для PDF','warning'); return; }
  if (typeof html2pdf === 'undefined') { toast('html2pdf не загружен','error'); return; }

  const statusEl = $('pdfStatus');
  r.exportPdfBtn.disabled = true;
  if (statusEl) statusEl.textContent = 'Генерация…';

  try {
    // Clone the full document HTML so images/styles are preserved
    const doctype  = '<!DOCTYPE html>';
    const fullHtml = doctype + doc.documentElement.outerHTML;
    const container = document.createElement('div');
    // Strip scripts to avoid re-execution
    container.innerHTML = fullHtml.replace(/<script[\s\S]*?<\/script>/gi, '');

    const activeFile = state.files.find(f => f.id === state.activeFileId);
    const filename   = (activeFile?.name || 'email').replace(/\.html?$/i, '') + '.pdf';

    await html2pdf()
      .set({
        margin:      [5, 5, 5, 5],
        filename,
        image:       { type: 'jpeg', quality: 0.97 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF:       { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak:   { mode: ['avoid-all', 'css'] },
      })
      .from(container)
      .save();

    if (statusEl) statusEl.textContent = '';
    toast('PDF сохранён', 'success');
  } catch(e) {
    console.error('PDF error:', e);
    toast('Ошибка PDF: ' + e.message, 'error');
    if (statusEl) statusEl.textContent = '';
  } finally {
    r.exportPdfBtn.disabled = false;
  }
});

// ═══════════════════════════════════════════════════════════════
// AI DRAWER
// ═══════════════════════════════════════════════════════════════

function toggleAiDrawer() {
  const open = r.aiDrawer.dataset.state === 'expanded';
  r.aiDrawer.dataset.state = open ? 'collapsed' : 'expanded';
  // When opening, clear explicit height set by drag-resize so CSS transition can run
  if (open) { r.aiDrawer.style.height = ''; }
  if (!open) { setTimeout(() => r.aiInput.focus(), 290); offerAgentIfNeeded(); }
}

/**
 * Своей модели у студии может не быть вовсе — и тогда честнее не молчать
 * «нет ключа», а показать мастер подключения прямо в том окне, где человек
 * начал разговор с ИИ. Модель он приносит свою: его Claude, его подписка.
 *
 * Проверяем один раз за жизнь вкладки: чат чистится кнопкой, а сервер
 * дёргать на каждую очистку незачем.
 */
let _agentOfferChecked = false;
async function offerAgentIfNeeded(host) {
  if (!window.RetkitMcpConnect) return;
  if (!host) {
    if (_agentOfferChecked) return;
    _agentOfferChecked = true;
  }
  let configured = false;
  try {
    const res = await fetch('/api/status', { signal: AbortSignal.timeout(5000) });
    const data = await res.json();
    configured = Boolean(data?.openAiConfigured);
  } catch {
    // Статус не пришёл — молчим: мастер важен, но не важнее рабочего чата.
    return;
  }
  if (configured && !host) return;
  const target = host || (() => {
    r.aiMessages.querySelector('.ai-welcome')?.remove();
    const box = document.createElement('div');
    box.className = 'ai-message assistant ai-mcp-offer';
    r.aiMessages.appendChild(box);
    return box;
  })();
  window.RetkitMcpConnect.render(target);
  if (!host) r.aiMessages.scrollTop = r.aiMessages.scrollHeight;
}

r.aiDrawerHandle.addEventListener('click', e => {
  if (e.target.closest('.ai-drawer-toggle') || e.target.closest('.ai-send-btn')) return;
  toggleAiDrawer();
});

/**
 * Перевод отказа модели на человеческий — тот же, что и в окне конструктора.
 *
 * «429» и «insufficient_quota» — это не поломка студии: у модели кончились
 * токены или она занята, и человеку надо подождать, а не искать баг.
 */
function describeAiFailure(message) {
  const text = String(message || '');
  if (/insufficient_quota|exceeded your current quota|billing/i.test(text)) {
    return '⏳ У модели кончились токены — счёт исчерпан. Работа не потеряна: допишите квоту '
      + 'или подключите своего агента, и продолжим с этого же места.';
  }
  if (/\b429\b|rate[ _-]?limit|too many requests/i.test(text)) {
    return '⏳ Модель занята — слишком много запросов подряд. Подождите полминуты и повторите.';
  }
  if (/\b(408|504)\b|timeout|timed out/i.test(text)) {
    return '⏳ Модель не ответила вовремя. Повторите — обычно со второго раза проходит.';
  }
  if (/OPENAI_API_KEY is not configured/i.test(text)) {
    return 'Этот чат — встроенный оператор, и на этом сервере он выключен. Напишите то же самое своему Claude или Codex в их окне — он работает прямо в этой студии. Ещё не подключён? «Свой агент» → «Скопировать для агента».';
  }
  return '⚠ ' + text;
}

// ─── AI drawer drag-to-resize ────────────────────────────────────
if (r.aiResizeHandle) {
  r.aiResizeHandle.addEventListener('mousedown', e => {
    e.preventDefault();
    e.stopPropagation();
    const editorPane = r.editorPane;
    if (!editorPane) return;

    // Make sure drawer is expanded before resize
    if (r.aiDrawer.dataset.state !== 'expanded') {
      r.aiDrawer.dataset.state = 'expanded';
    }

    const startY = e.clientY;
    const startH = r.aiDrawer.getBoundingClientRect().height;
    const paneH  = editorPane.getBoundingClientRect().height;

    r.aiDrawer.style.transition = 'none'; // disable CSS transition during drag

    function onMove(ev) {
      const delta = startY - ev.clientY;  // dragging UP → bigger drawer
      const newH  = Math.max(38, Math.min(paneH - 60, startH + delta));
      r.aiDrawer.style.height = newH + 'px';
    }
    function onUp() {
      r.aiDrawer.style.transition = '';
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}
r.aiDrawerToggle.addEventListener('click', e => { e.stopPropagation(); toggleAiDrawer(); });

// Мастер подключения по нажатию: раньше он показывался сам и только при
// отсутствии своей модели — у тех, у кого модель настроена, двери не было.
r.aiAgentBtn?.addEventListener('click', e => {
  e.stopPropagation();
  if (r.aiDrawer.dataset.state !== 'expanded') r.aiDrawer.dataset.state = 'expanded';
  r.aiMessages.querySelector('.ai-welcome')?.remove();
  const box = document.createElement('div');
  box.className = 'ai-message assistant ai-mcp-offer';
  r.aiMessages.appendChild(box);
  offerAgentIfNeeded(box);
  r.aiMessages.scrollTop = r.aiMessages.scrollHeight;
});

r.aiSendBtn.addEventListener('click', sendAiMessage);
r.aiInput.addEventListener('keydown', e => {
  // Plain Enter sends. Shift+Enter inserts a newline (default browser behavior).
  // Cmd+Enter / Ctrl+Enter kept as an alternate shortcut for muscle memory.
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    sendAiMessage();
    return;
  }
  if (e.key === 'Escape') clearAiImages();
  requestAnimationFrame(() => {
    r.aiInput.style.height = 'auto';
    r.aiInput.style.height = Math.min(r.aiInput.scrollHeight,120) + 'px';
  });
});


// ─── Agent mode: stream tool calls + results into the chat ─────────────
async function runAgentChat(text, images = []) {
  state.chatHistory.push({ role: 'user', content: text });
  const _imgCount = Array.isArray(images) ? images.length : 0;
  // Insert a dedicated agent timeline bubble.
  const timeline = document.createElement('div');
  timeline.className = 'ai-message assistant ai-agent-timeline';
  timeline.innerHTML = `<div class="ai-agent-step ai-agent-status">🤖 Agent думает…${_imgCount ? ' (📷 ' + _imgCount + ')' : ''}</div>`;
  r.aiMessages.appendChild(timeline);
  r.aiMessages.scrollTop = r.aiMessages.scrollHeight;

  state.aiStreaming = true;
  r.aiSendBtn.disabled = true;
  r.aiCancelRow.classList.remove('hidden');
  state.aiAbortController = new AbortController();
  const cancel = () => {
    try { state.aiAbortController.abort(); } catch {}
    timeline.appendChild(stepEl('error', '✕ Отменено пользователем'));
  };
  r.aiCancelBtn.onclick = cancel;

  function stepEl(kind, content) {
    const div = document.createElement('div');
    div.className = 'ai-agent-step ai-agent-' + kind;
    if (typeof content === 'string') div.textContent = content;
    else div.appendChild(content);
    return div;
  }
  function setStatus(msg) {
    const s = timeline.querySelector('.ai-agent-status');
    if (s) s.textContent = msg;
  }

  try {
    const currentHtml = cm?.getValue() || '';
    // The open source mail (brand/mail) — empty for raw pasted HTML.
    const ctx = state.srcCtx || {};
    const res = await fetch('/api/wb/ai/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: state.aiAbortController.signal,
      body: JSON.stringify({
        message: text,
        messages: state.chatHistory.slice(-6),
        baseEmailHtml: currentHtml,
        // Какое письмо открыто: без этого оператор видит готовый HTML, но не
        // знает, из каких исходников тот собран, и стили тронуть не может.
        brand: ctx.brand,
        mail: ctx.mail,
        namespaces: state.namespaces.map(ns => ({
          id: ns.id,
          name: ns.name,
          namespace: ns.name,
          builtin: Boolean(ns.builtin),
          referenceLocale: getReferenceLocaleCode(ns),
          locales: ns.locales || {},
          localeRaw: ns.localeRaw || {},
        })),
        activeNamespaceName: (() => {
          const id = state.activeNamespaceId;
          const ns = id ? state.namespaces.find(n => n.id === id) : null;
          return ns ? ns.name : null;
        })(),
        activeLocale: state.activeLocale || null,
        images: Array.isArray(images) ? images.slice(0, 4) : [],
      }),
    });
    if (!res.ok || !res.body) throw new Error('agent endpoint returned ' + res.status);
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    let finalPayload = null;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        let frame;
        try { frame = JSON.parse(line); } catch { continue; }
        if (frame.kind === 'start') {
          setStatus(`🤖 Agent (HTML: ${frame.ctxSummary.htmlLength} chars, ${frame.ctxSummary.namespaces} namespace, активная: ${frame.ctxSummary.activeNamespace || '—'})`);
        } else if (frame.kind === 'tool_call') {
          const argsPreview = JSON.stringify(frame.args || {}).slice(0, 80);
          timeline.appendChild(stepEl('toolcall', `🔧 ${frame.name}${argsPreview && argsPreview !== '{}' ? ' ' + argsPreview : ''}`));
        } else if (frame.kind === 'tool_result') {
          let summary = '✓';
          const r = frame.result || {};
          if (r.error) summary = '✗ ' + r.error;
          else if (frame.name === 'analyze_email' && r.summary) summary = `anchor ${r.summary.anchored} / candidate ${r.summary.candidate} / orphan ${r.summary.orphan} (всего ${r.summary.refBlockCount})`;
          else if (frame.name === 'placeholderize_html' && typeof r.anchors === 'number') summary = `${r.anchors} анкоров; missed ${r.missed?.length || 0}, ambiguous ${r.ambiguous?.length || 0}`;
          else if (frame.name === 'fix_locale_txt' && r.locale) summary = `${r.locale}: ${r.before} → ${r.after} блоков`;
          else if (frame.name === 'translate_locale_txt') summary = `${r.from || '?'} → ${r.to || '?'}: ${r.blocks} блоков`;
          else if (frame.name === 'list_namespaces') summary = `${r.count} namespace(ов)`;
          else if (frame.name === 'compare_locales' && r.summary) summary = `сверка: ${r.summary.total} расхожден(ий) в ${ (r.locales||[]).length } локал(ях), reference ${r.refCode}`;
          else if (frame.name === 'align_locales_to_reference') summary = `выровнено по ${r.refCode}: ${ (r.updated||[]).length } локал(ей) изменено (эталон ${r.refBlockCount} блоков)`;
          else if (frame.name === 'insert_block' && typeof r.delta === 'number') summary = `вставлен блок (+${r.delta} симв.)`;
          else if (frame.name === 'remove_block' && typeof r.removed === 'number') summary = `удалён блок (−${r.removed} симв.)`;
          else if (frame.name === 'list_email_sections') summary = r.marked ? `${r.count} секц(ий) с маркерами` : 'маркеров нет — через find_in_html';
          else if (frame.name === 'read_open_html') summary = `${r.length} байт`;
          else if (frame.name === 'get_namespace_blocks' && Array.isArray(r.blocks)) summary = `${r.blocks.length} блоков`;
          timeline.appendChild(stepEl('toolresult', '↳ ' + summary));
        } else if (frame.kind === 'text') {
          if (frame.text) timeline.appendChild(stepEl('text', frame.text));
        } else if (frame.kind === 'finish') {
          finalPayload = frame.payload;
        } else if (frame.kind === 'final') {
          finalPayload = frame.payload;
        } else if (frame.kind === 'error') {
          timeline.appendChild(stepEl('error', describeAiFailure(frame.message)));
        }
        r.aiMessages.scrollTop = r.aiMessages.scrollHeight;
      }
    }
    setStatus('🤖 Agent готов');
    if (finalPayload) {
      // The agent streams its answer as a `text` frame and then repeats it in
      // finish.summary — show it once.
      const lastText = [...timeline.querySelectorAll('.ai-agent-text')].pop()?.textContent?.trim() || '';
      if ((finalPayload.summary || '').trim() !== lastText) {
        const sum = stepEl('text', finalPayload.summary || '');
        sum.classList.add('ai-agent-summary');
        timeline.appendChild(sum);
      } else {
        [...timeline.querySelectorAll('.ai-agent-text')].pop()?.classList.add('ai-agent-summary');
      }
      state.chatHistory.push({ role: 'assistant', content: finalPayload.summary || '' });

      // Agent output is a proposal. Reuse the same diff/ownership gates as the
      // regular AI drawer; streaming completion never mutates the editor.
      if (finalPayload.modifiedHtml && cm) {
        offerModifiedHtmlApply(timeline, finalPayload.modifiedHtml);
      }
      if (Array.isArray(finalPayload.localeUpdates) && finalPayload.localeUpdates.length) {
        const localeEdits = [];
        for (const upd of finalPayload.localeUpdates) {
          const safeNamespace = normalizeWorkbenchNamespaceName(upd.namespace);
          const ns = state.namespaces.find(item => item.name === safeNamespace);
          if (!ns || !upd.locale || !upd.txt) {
            timeline.appendChild(stepEl('error', `⚠ Пропущена локаль ${safeNamespace || 'unknown'}: namespace не загружен или ответ пуст`));
            continue;
          }
          localeEdits.push({
            nsId: ns.id,
            namespace: ns.name,
            code: String(upd.locale).toLowerCase(),
            rawText: String(upd.txt),
            parsed: parseTxtDetailed(upd.txt),
          });
        }
        if (localeEdits.length) offerLocaleEditsApply(timeline, localeEdits);
      }
      // Locale deletes queued by the agent — applied only after user click+confirm.
      if (Array.isArray(finalPayload.localeDeletes) && finalPayload.localeDeletes.length) {
        for (const del of finalPayload.localeDeletes) {
          if (!del || !del.locale) continue;
          const btnDel = document.createElement('button');
          btnDel.className = 'ai-preset';
          btnDel.textContent = `🗑 Удалить локаль ${del.namespace}/${del.locale}`;
          btnDel.onclick = () => {
            if (deleteLocaleInNamespace(del.namespace, del.locale)) {
              btnDel.disabled = true;
              btnDel.textContent = `✓ Удалена ${del.namespace}/${del.locale}`;
            }
          };
          timeline.appendChild(btnDel);
        }
      }
    }
  } catch (err) {
    if (err.name !== 'AbortError') timeline.appendChild(stepEl('error', '⚠ ' + (err.message || err)));
  } finally {
    state.aiStreaming = false;
    r.aiSendBtn.disabled = false;
    r.aiCancelRow.classList.add('hidden');
    r.aiHandleLabel.textContent = 'AI';
  }
}

function addMessage(role, text='', images=[]) {
  r.aiMessages.querySelector('.ai-welcome')?.remove();
  const wrap = document.createElement('div');
  wrap.className = `ai-message ${role}`;
  // Show attached images before text (user only)
  if (role === 'user' && images.length) {
    const imgRow = document.createElement('div');
    imgRow.className = 'ai-msg-images';
    images.forEach(src => {
      const img = document.createElement('img');
      img.src = src;
      img.className = 'ai-msg-img';
      img.title = 'Прикреплённый скриншот';
      imgRow.appendChild(img);
    });
    wrap.appendChild(imgRow);
  }
  const bubble = document.createElement('div');
  bubble.className = 'ai-bubble';
  if (role==='user') bubble.innerHTML = escapeHtml(text).replace(/\n/g,'<br>');
  wrap.appendChild(bubble);
  r.aiMessages.appendChild(wrap);
  r.aiMessages.scrollTop = r.aiMessages.scrollHeight;
  return bubble;
}

// ─── AI image attachments ────────────────────────────────────────
let _aiPendingImages = []; // Array of data URLs

$('aiImageBtn')?.addEventListener('click', () => $('aiImageInput')?.click());

$('aiImageInput')?.addEventListener('change', e => {
  const files = [...(e.target.files || [])];
  e.target.value = ''; // reset input
  files.forEach(file => {
    if (!file.type.startsWith('image/')) return;
    if (_aiPendingImages.length >= 4) { toast('Максимум 4 изображения', 'warning'); return; }
    const reader = new FileReader();
    reader.onload = ev => {
      _aiPendingImages.push(ev.target.result);
      renderAiImageStrip();
    };
    reader.readAsDataURL(file);
  });
});

// Support paste images into AI input
r.aiInput?.addEventListener('paste', e => {
  const items = [...(e.clipboardData?.items || [])];
  const imgItem = items.find(i => i.type.startsWith('image/'));
  if (!imgItem) return;
  e.preventDefault();
  const file = imgItem.getAsFile();
  if (!file) return;
  if (_aiPendingImages.length >= 4) { toast('Максимум 4 изображения', 'warning'); return; }
  const reader = new FileReader();
  reader.onload = ev => {
    _aiPendingImages.push(ev.target.result);
    renderAiImageStrip();
    toast('📷 Скриншот прикреплён', 'info', 1500);
  };
  reader.readAsDataURL(file);
});

// Drag & drop image files anywhere onto the AI drawer → attach as references.
// The studio sends attached images to the agent (vision), so dropped references
// are actually seen by the AI.
function _attachAiImageFile(file) {
  if (!file || !file.type || !file.type.startsWith('image/')) return false;
  if (_aiPendingImages.length >= 4) { toast('Максимум 4 изображения', 'warning'); return false; }
  const reader = new FileReader();
  reader.onload = ev => {
    _aiPendingImages.push(ev.target.result);
    renderAiImageStrip();
    toast('📷 Референс прикреплён', 'info', 1500);
  };
  reader.readAsDataURL(file);
  return true;
}
(function setupAiImageDrop() {
  const zone = $('aiDrawerBody') || r.aiDrawer;
  if (!zone) return;
  const over = e => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
    e.preventDefault(); e.stopPropagation();
    zone.classList.add('ai-drop-hot');
  };
  const leave = e => { if (e.target === zone) zone.classList.remove('ai-drop-hot'); };
  const drop = e => {
    const files = [...(e.dataTransfer?.files || [])].filter(f => f.type.startsWith('image/'));
    if (!files.length) return;
    e.preventDefault(); e.stopPropagation();
    zone.classList.remove('ai-drop-hot');
    if (r.aiDrawer?.dataset.state === 'collapsed') r.aiDrawer.dataset.state = 'expanded';
    files.slice(0, 4).forEach(_attachAiImageFile);
  };
  zone.addEventListener('dragover', over, true);
  zone.addEventListener('dragleave', leave, true);
  zone.addEventListener('drop', drop, true);
})();

function renderAiImageStrip() {
  const strip = $('aiImageStrip');
  if (!strip) return;
  if (!_aiPendingImages.length) { strip.classList.add('hidden'); return; }
  strip.classList.remove('hidden');
  strip.innerHTML = '';
  _aiPendingImages.forEach((dataUrl, idx) => {
    const wrap = document.createElement('div');
    wrap.className = 'ai-img-thumb';
    const img = document.createElement('img');
    img.src = dataUrl;
    const del = document.createElement('button');
    del.className = 'ai-img-del';
    del.textContent = '✕';
    del.onclick = () => { _aiPendingImages.splice(idx, 1); renderAiImageStrip(); };
    wrap.appendChild(img);
    wrap.appendChild(del);
    strip.appendChild(wrap);
  });
}

function clearAiImages() {
  _aiPendingImages = [];
  renderAiImageStrip();
}

function truncateForAi(text, max = 2400) {
  const source = String(text || '');
  return source.length > max ? source.slice(0, max) + `\n…[truncated ${source.length - max} chars]` : source;
}

function inferRequestedLocaleCode(text) {
  const source = String(text || '').toLowerCase();
  const mismatched = new Set();
  const referenceCodes = new Set();
  state.namespaces.forEach(ns => {
    checkBlockMismatches(ns).forEach(issue => mismatched.add(issue.code));
    const ref = getReferenceLocaleCode(ns);
    if (ref) referenceCodes.add(ref);
  });
  const codes = Array.from(new Set(state.namespaces.flatMap(ns => Object.keys(ns.locales || {}))))
    .sort((a, b) => Number(mismatched.has(b)) - Number(mismatched.has(a))
      || Number(referenceCodes.has(a)) - Number(referenceCodes.has(b))
      || b.length - a.length);
  for (const code of codes) {
    const escaped = code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(^|[^a-z0-9_])${escaped}([^a-z0-9_]|$)`, 'i').test(source)) return code;
  }
  if (state.activeLocale && state.activeLocale !== 'original' && codes.includes(state.activeLocale)) {
    return state.activeLocale;
  }
  return mismatched.size === 1 ? [...mismatched][0] : null;
}

function classifyLocaleChatRequest(text, priorAssistantText = '') {
  const source = String(text || '').toLowerCase();
  const confirmsPriorFix = /^\s*(?:да(?:,?\s+давай)?|давай|ок(?:ей)?|хорошо|согласен|продолжай|сделай)(?:[\s.!]|$)/i.test(source)
    && /хотите.{0,100}(?:исправ|поправ|почин|предлож)|помог.{0,60}(?:исправ|поправ|почин)|подготов.{0,60}(?:исправ|правк)|привести.{0,60}соответ/i.test(String(priorAssistantText || ''));
  const structureFixRequested = /(?:раздел|отдел|вынес|полноценн.{0,24}блок|сделай\s+так|давай\s+так).{0,100}(?:везде|во\s+всех|для\s+всех|локал|блок|пл[еэ]йсхолдер|переменн)|(?:везде|во\s+всех|для\s+всех).{0,100}(?:раздел|отдел|вынес|блок)/i.test(source);
  const hasLocaleContext = state.namespaces.length > 0 && (
    /локал|перевод|блок|namespace|local|translation|англ|english|\ben\b|пл[еэ]йсхолдер|placeholder|переменн/i.test(source)
    || Boolean(inferRequestedLocaleCode(`${source} ${confirmsPriorFix ? priorAssistantText : ''}`))
    || structureFixRequested
    || confirmsPriorFix
  );
  const explicitlyReadOnly = /не\s+(?:примен|меня|исправ|трог)|без\s+(?:прав|измен)|только\s+(?:анализ|проверк)|ничего\s+не\s+(?:меня|примен)/i.test(source);
  const asksForAudit = /аудит|анализ|сравн|проверь|провер|посмотр|найди|какая|какой|почему|что\s+не\s+так|неправ|некор|расхожд|отлич|количеств.{0,16}блок|сколько.{0,12}блок|предлож|как\s+(?:исправ|почин)/i.test(source);
  const explicitlyApplies = /^\s*(?:(?:да|теперь|тогда|хорошо)[,!]?\s*)*(?:исправь|почини|выровняй|примени|внеси\s+правк|расставь\s+блок|сделай\s+исправ|раздели|отдели|вынеси)/i.test(source) || structureFixRequested || confirmsPriorFix;
  return {
    hasLocaleContext,
    readOnlyAudit: hasLocaleContext && (explicitlyReadOnly || asksForAudit) && !explicitlyApplies,
    explicitFix: hasLocaleContext && explicitlyApplies && !explicitlyReadOnly,
    confirmsPriorFix,
    structureFixRequested,
  };
}

function buildLocaleAiAuditContext(targetLocale = null) {
  if (!state.namespaces.length) return '';
  const payload = state.namespaces.map(ns => {
    ensureLocaleMeta(ns);
    const diagnostics = collectLocaleAuditDiagnostics(ns);
    const locales = {};
    const refCode = getReferenceLocaleCode(ns);
    const localeCodes = Object.keys(ns.locales || {});
    const scopedCodes = targetLocale && localeCodes.includes(targetLocale)
      ? Array.from(new Set([refCode, targetLocale].filter(Boolean)))
      : localeCodes;
    scopedCodes.forEach(code => {
      const raw = ns.localeRaw?.[code] ?? serializeTxt(ns.locales[code] || []);
      const parsed = parseTxtDetailed(raw);
      locales[code] = {
        blockCount: (ns.locales[code] || []).length,
        rawText: truncateForAi(raw, 2200),
        blocks: (ns.locales[code] || []).slice(0, 28),
        parserIssues: parsed.issues.slice(0, 20),
      };
    });
    return {
      namespace: ns.name,
      referenceLocale: refCode,
      targetLocale: targetLocale && scopedCodes.includes(targetLocale) ? targetLocale : null,
      diagnostics: diagnostics.slice(0, 80),
      locales,
    };
  });
  return [
    'LOCALE AUDIT CONTEXT FROM STUDIO',
    'TXT block format: each copy block is wrapped as {{...}}. Bold/emphasis is @@...@@ inside a block.',
    'Empty {{}} blocks are real blocks: preserve them as empty strings at the same index. Do not drop, renumber, or shift later blocks.',
    'When source emphasis must become HTML, use <b>...</b>, not <strong>...</strong> and not Markdown **...**.',
    'Audit/fix rules: preserve block order, preserve URLs, HTML tags, numbers, placeholders, and @@ markers unless explicitly correcting broken syntax.',
    'If EN has a bold/link split and other locales do not, propose a safe block split or matching <b>/<a> wrapping across locales before applying.',
    'When reporting problems, cite namespace, locale, and block_NN or raw line if available.',
    targetLocale ? `AUDIT TARGET: compare locale ${targetLocale.toUpperCase()} strictly against its EN reference.` : 'AUDIT TARGET: find every locale whose structure differs from EN.',
    'READ-ONLY: do not return HTML, do not modify locale TXT, do not claim that anything was applied.',
    JSON.stringify(payload, null, 2),
  ].join('\n');
}

function requestLocaleAiAudit(ns = null, localeCode = null) {
  if (cmLocale && state._editNsId && state._editLocale) flushLocaleEditorToState();
  const scope = ns
    ? `namespace "${ns.name}"${localeCode ? `, locale ${localeCode.toUpperCase()}` : ''}`
    : 'все загруженные namespaces/locales';
  r.aiDrawer.dataset.state = 'expanded';
  r.aiInput.value = [
    `Проведи аудит переводов: ${scope}.`,
    'Найди конкретные проблемы: незакрытые {{ }}, текст вне блоков, лишние/недостающие блоки относительно EN, съехавшие ссылки/HTML/@@, подозрительно плохие или не те переводы.',
    'Ответь списком: где проблема, почему это проблема, как исправить. Не применяй правки без моего подтверждения.',
  ].join(' ');
  r.aiInput.dispatchEvent(new Event('input'));
  closeMismatchModal();
  sendAiMessage();
}

function normalizeCopyForMatch(text) {
  return String(text || '')
    .replace(/@@/g, '')
    .replace(/\u00a0/g, ' ')
    .replace(/[«»“”"']/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function pickPlaceholderNamespace() {
  if (!state.namespaces.length) return null;
  const withReference = state.namespaces
    .map(ns => ({ ns, code: getReferenceLocaleCode(ns) }))
    .filter(x => x.code && nsHasBlocks(x.ns, x.code));
  return (withReference.sort((a, b) => (b.ns.locales[b.code]?.length || 0) - (a.ns.locales[a.code]?.length || 0))[0] || null);
}

function nsHasBlocks(ns, code) {
  return Array.isArray(ns?.locales?.[code]) && ns.locales[code].length > 0;
}

function replaceVisibleTextWithPlaceholders(html, nsName, blocks) {
  const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
  if (!doc.body) return { html, count: 0, matched: [] };

  const SYS_VAR_RE = /^[A-Za-z][A-Za-z0-9-]*(?:[._][A-Za-z0-9._-]*)+$/;
  const entries = blocks
    .map((block, index) => ({ index, raw: block, norm: normalizeCopyForMatch(block) }))
    .filter(entry => entry.norm.length >= 2)
    // Конвенция: {{embedded.x}} / {{user_name}} — сквозные переменные, в HTML
    // остаются литералом; их нельзя анкерить как текст.
    .filter(entry => !SYS_VAR_RE.test(String(entry.raw || '').trim()))
    .sort((a, b) => b.norm.length - a.norm.length);
  const used = new Set();
  const matched = [];
  const contentSelector = 'p,h1,h2,h3,h4,h5,h6,a,span,li,td,th';
  // ВАЖНО: проверяем контейнеры на ЛЮБОЙ глубине (querySelector), не только
  // прямых детей. Раньше td.center > center > table... проходил как «лист»
  // (center не был в списке) и el.innerHTML = плейсхолдер сносил ВСЁ письмо.
  const containerSelector = 'p,h1,h2,h3,h4,h5,h6,li,td,th,table,tr,div,center';
  const candidates = [...doc.body.querySelectorAll(contentSelector)].filter(el => {
    if (/script|style|noscript/i.test(el.tagName)) return false;
    if (/\$\{\{/.test(el.textContent || '')) return false;
    return !el.querySelector(containerSelector);
  });

  candidates.forEach(el => {
    const norm = normalizeCopyForMatch(el.textContent || '');
    if (!norm) return;
    // Size guard: элемент с гигантским текстом не может быть «одним блоком локали».
    if (norm.length > 1200) return;
    const hit = entries.find(entry => {
      if (used.has(entry.index)) return false;
      if (norm === entry.norm) return true;
      if (entry.norm.length >= 28 && (norm.includes(entry.norm) || entry.norm.includes(norm))) {
        // Containment-матч разрешён только при сопоставимых размерах: элемент,
        // который лишь СОДЕРЖИТ текст блока (например, обёртка всего письма),
        // не должен быть проглочен плейсхолдером.
        const ratio = norm.length / entry.norm.length;
        return ratio > 0.6 && ratio < 1.67;
      }
      return false;
    });
    if (!hit) return;
    used.add(hit.index);
    // Сохранить ссылку, если она оборачивает весь текст блока (legacy-фолбэк).
    const linksL = [...el.querySelectorAll('a')];
    const wrapL = linksL.length === 1
      ? (normalizeCopyForMatch(linksL[0].textContent || '') === hit.norm ? linksL[0] : null)
      : null;
    if (wrapL) {
      const oh = wrapL.outerHTML;
      el.innerHTML = oh.slice(0, oh.indexOf('>') + 1) + PH_STR(nsName, hit.index) + '</a>';
    } else {
      el.innerHTML = PH_STR(nsName, hit.index);
    }
    matched.push({ block: hit.index, text: hit.raw });
  });

  const doctype = String(html || '').match(/^\s*<!doctype[^>]*>/i)?.[0] || '<!DOCTYPE html>';
  return {
    html: `${doctype}\n${doc.documentElement.outerHTML}`,
    count: matched.length,
    matched,
  };
}

// Открывающий/закрывающий теги <a>, обёрнутого вокруг данного текста внутри el.
// Нужно, чтобы при расстановке плейсхолдеров не потерять ссылку: <a href> остаётся,
// а плейсхолдер встаёт ВНУТРЬ неё.
function findLinkWrap(links, text) {
  const want = normalizeCopyForMatch(text);
  if (!want) return null;
  for (const a of links) {
    if (normalizeCopyForMatch(a.textContent || '') === want) {
      const oh = a.outerHTML;
      const open = oh.slice(0, oh.indexOf('>') + 1);
      return { open, close: '</a>' };
    }
  }
  return null;
}

// Умное замещение юнита в элементе:
//  • нет вложенных <a> → плоско ставим unit.replacement (быстрый путь; <b> для
//    жирности схлопывается в плейсхолдер — это норма, @@ восстановит жирность);
//  • есть <a> → реконструируем по частям (unit.parts), сохраняя ссылки: если
//    ссылка оборачивала переменную или кусок текста — оборачиваем плейсхолдер/литерал
//    в тот же <a href>. Так письмо со ссылками в тексте получает плейсхолдеры
//    логично: текст → плейсхолдеры, ссылка остаётся живой.
function applyUnitToElement(el, unit) {
  const links = [...el.querySelectorAll('a')];
  if (!links.length || !Array.isArray(unit.parts) || !unit.parts.length) {
    el.innerHTML = unit.replacement;
    return;
  }
  let html = '';
  for (const part of unit.parts) {
    const wrap = findLinkWrap(links, part.source);
    html += (part.sep || '') + (wrap ? wrap.open + part.token + wrap.close : part.token);
  }
  el.innerHTML = html;
}

// Pure-матчер: анкер-юниты (с сервера /api/wb/locale-normalize) → листовые DOM
// элементы. Юнит «текст + {{переменная}} + хвост» заменяет ВЕСЬ элемент на
// «${{ ns.block_NN }}$ {{переменная}}${{ ns.block_MM }}$» — переменная остаётся
// литералом для платформы рассылки.
function replaceUnitsWithPlaceholders(html, units) {
  const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
  if (!doc.body) return { html, count: 0, matched: [], missed: [] };
  const entries = (units || [])
    .filter(u => u && u.hasText && u.visibleText && u.visibleText.trim().length >= 2)
    .map(u => ({ unit: u, norm: normalizeCopyForMatch(u.visibleText) }))
    .sort((a, b) => b.norm.length - a.norm.length);
  if (!entries.length) return { html, count: 0, matched: [], missed: [] };
  const used = new Set();
  const matched = [];
  const contentSelector = 'p,h1,h2,h3,h4,h5,h6,a,span,li,td,th';
  const containerSelector = 'p,h1,h2,h3,h4,h5,h6,li,td,th,table,tr,div,center';
  const candidates = [...doc.body.querySelectorAll(contentSelector)].filter(el => {
    if (/script|style|noscript/i.test(el.tagName)) return false;
    if (/\$\{\{/.test(el.textContent || '')) return false;
    return !el.querySelector(containerSelector);
  });
  candidates.forEach(el => {
    const norm = normalizeCopyForMatch(el.textContent || '');
    if (!norm || norm.length > 1200) return;
    const hit = entries.find(e => {
      if (used.has(e.unit.unitIndex)) return false;
      if (norm === e.norm) return true;
      if (e.norm.length >= 28 && (norm.includes(e.norm) || e.norm.includes(norm))) {
        const ratio = norm.length / e.norm.length;
        return ratio > 0.6 && ratio < 1.67;
      }
      return false;
    });
    if (!hit) return;
    used.add(hit.unit.unitIndex);
    applyUnitToElement(el, hit.unit);
    matched.push({ unit: hit.unit.unitIndex });
  });
  const doctype = String(html || '').match(/^\s*<!doctype[^>]*>/i)?.[0] || '<!DOCTYPE html>';
  return {
    html: `${doctype}\n${doc.documentElement.outerHTML}`,
    count: matched.length,
    matched,
    missed: entries.filter(e => !used.has(e.unit.unitIndex)).map(e => e.unit.unitIndex),
  };
}

// Zero-AI конвейер расстановки плейсхолдеров. Он читает только reference
// локаль и меняет только открытый HTML. Загруженные TXT никогда не
// нормализуются и не выравниваются побочным эффектом этой команды.
// ─── Edit-intent detection ───────────────────────────────────────
// True when the user is asking the studio to CHANGE something (locales,
// text, placeholders, HTML, blocks) rather than just chatting / asking a
// question. Such messages are routed to the tool-use agent automatically
// so the user no longer has to discover the 🤖 toggle to get real edits.
function looksLikeEditIntent(text) {
  const t = String(text || '').toLowerCase().trim();
  if (!t) return false;
  // Pure questions are NOT edit intents.
  const isQuestion = /[?？]\s*$/.test(t)
    || /^(что|как|почему|зачем|какой|какая|какие|можно ли|умеешь|можешь ли|what|how|why|which|can you|do you|is it|правда ли|расскажи|объясни|поясни|explain|tell me)\b/.test(t);
  // Action verbs that imply a mutation of the email / locales.
  const editVerb = /(помен[яе]|измен[иь]|поправ[ьи]|исправ[ьи]|почини|перепиш[иь]|перепис|замен[иь]|сдела[йе]|сделать|добав[ьи]|встав[ьи]|убер[иь]|удал[иь]|вынес|разметь|расстав[ьи]|подстав[ьи]|переведи|перевед[иь]|локализ|приведи в порядок|приведи к|унифицируй|сократ[иь]|перенеси|собери|пересобери|обнови|примени|wrap|bold|сделай жирн|edit|change|replace|insert|remove|delete|add|translate|fix|create|update|move|swap|compose|build)/;
  // Targets that make a mutation meaningful in this studio.
  const target = /(локал|locale|плейсх|плэйсх|placeholder|токен|блок|block|кнопк|button|ссылк|link|href|лого|logo|текст|заголов|heading|перевод|жирн|секц|section|колонк|column|cta|письм|email|верстк|шаблон|template)/;
  if (isQuestion && !editVerb.test(t)) return false;
  // translate "на ar" type even without an explicit target word
  if (/(переведи|перевед[иь]|translate)\b/.test(t)) return true;
  // compare locales
  if (/(сравн|compare)\b/.test(t) && /(локал|locale|en|ru|ar|ur)\b/.test(t)) return true;
  return editVerb.test(t) && target.test(t);
}

async function maybeApplyPlaceholdersFromLocales(userText, bubble) {
  const text = String(userText || '');
  const asksForPlaceholders = /плейс|плэйс|placeholder|токен|namespace/i.test(text)
    && /расстав|подстав|замен|встав|сдел|примен|загруз/i.test(text);
  if (!asksForPlaceholders || !cm || state.srcCtx) return false;
  const picked = pickPlaceholderNamespace();
  if (!picked) return false;

  const currentHtml = cm.getValue();
  if (!currentHtml || !/<body\b/i.test(currentHtml)) return false;

  const ns = picked.ns;
  let units = null;
  try {
    ensureLocaleMeta(ns);
    const referenceTxt = ns.localeRaw?.[picked.code] || serializeTxt(ns.locales[picked.code] || []);
    const res = await fetch('/api/wb/locale-normalize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ namespace: ns.name, txt: referenceTxt }),
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const json = await res.json();
    if (json.ok) units = Array.isArray(json.units) ? json.units : null;
  } catch (err) {
    console.warn('[placeholders] locale-normalize failed, fallback to legacy matcher:', err);
  }

  let result;
  if (units && units.length) {
    result = replaceUnitsWithPlaceholders(currentHtml, units);
  } else {
    const blocks = ns.locales[picked.code] || [];
    result = replaceVisibleTextWithPlaceholders(currentHtml, ns.name, blocks);
  }
  if (!result.count) {
    return false;
  }

  pushUndoSnapshot('Плейсхолдеры по ' + picked.code.toUpperCase());
  cm.setValue(prettyHtml(result.html));
  updatePreview();
  updateEditorStats();
  saveToLocalStorage();
  bubble.classList.remove('streaming');
  const missedNote = result.missed && result.missed.length
    ? ` Для ${result.missed.length} блок(ов) не нашёл место в HTML — проверь вручную.` : '';
  bubble.textContent = `Расставил ${result.count} плейсхолдеров по ${picked.code.toUpperCase()}. Загруженные локали не изменены.${missedNote}`;
  addUndoButton(bubble);
  toast(`Плейсхолдеры: ${result.count}`, 'success');
  return true;
}

async function sendAiMessage() {
  const text = r.aiInput.value.trim();
  if (!text || state.aiStreaming) return;
  if (r.aiDrawer.dataset.state==='collapsed') r.aiDrawer.dataset.state='expanded';

  r.aiInput.value = ''; r.aiInput.style.height = '';
  const pendingImgs = [..._aiPendingImages];
  clearAiImages();
  addMessage('user', text, pendingImgs);

  // ─── Routing: agent vs zero-AI shortcut vs discussion ──────────
  // 1. Explicit 🤖 toggle → always the agent (force).
  // 2. The message LOOKS like an edit request AND live AI is available
  //    → the agent, automatically. This removes the old trap where the
  //    user had to know about the toggle to get real locale/HTML edits.
  // 3. Offline (no key) placeholder request → zero-AI shortcut fallback.
  // 4. Otherwise → regular discussion chat.
  const forceAgent = !!document.getElementById('aiAgentToggle')?.checked;
  const editIntent = looksLikeEditIntent(text);
  if (forceAgent || (editIntent && state.aiConfigured)) {
    await runAgentChat(text, pendingImgs);
    return;
  }

  const bubble = addMessage('assistant');
  if (await maybeApplyPlaceholdersFromLocales(text, bubble)) {
    state.chatHistory.push({ role: 'user', content: text });
    state.chatHistory.push({ role: 'assistant', content: bubble.textContent });
    return;
  }
  bubble.classList.add('streaming');
  state.aiStreaming = true;
  r.aiSendBtn.disabled = true;
  r.aiCancelRow.classList.remove('hidden');
  r.aiHandleLabel.textContent = 'AI думает...';
  state.aiAbortController = new AbortController();

  r.aiCancelBtn.onclick = () => {
    state.aiAbortController.abort();
    bubble.classList.remove('streaming');
    if (!bubble.textContent) bubble.textContent = '(отменено)';
  };

  // Build context with namespace + locale info
  const currentHtml = cm?.getValue() || '';
  const nsInfo = state.namespaces.map(ns => {
    const count = maxBlockCount(ns);
    const codes = Object.keys(ns.locales).join(', ');
    return `${ns.name}(${count} блоков, локали: ${codes})`;
  }).join(' | ');

  const localeContext = state.activeLocale !== 'original'
    ? (() => {
        const blocks = {};
        state.namespaces.forEach(ns => {
          if (ns.locales[state.activeLocale]) blocks[ns.name] = ns.locales[state.activeLocale];
        });
        return JSON.stringify(blocks).slice(0, 3000);
      })()
    : null;
  const priorAssistantText = [...state.chatHistory].reverse().find(message => message.role === 'assistant')?.content || '';
  const localePolicy = classifyLocaleChatRequest(text, priorAssistantText);
  const localeOpsRequested = localePolicy.hasLocaleContext
    || /локал|перевод|translate|translation|placeholder|плейс|плэйс|ссыл|link|жирн|bold|<b>|текст|англ|english|en\b|разб|split|блок|namespace/i.test(text);
  const localeAuditRequested = localePolicy.readOnlyAudit;
  // A request about loaded locale TXT is isolated from the email editor.
  // Only an explicit HTML/layout request may leave this mode. This is a hard
  // safety boundary: even a malformed server response cannot replace HTML.
  const explicitHtmlEdit = /(?:html|в[её]рстк|письм|шаблон|дизайн).{0,80}(?:исправ|измени|собер|созда|передел|подстав|замен)|(?:исправ|измени|собер|созда|передел|подстав|замен).{0,80}(?:html|в[её]рстк|письм|шаблон|дизайн)|(?:расстав|постав|встав|замен).{0,40}(?:пл[еэ]йсхолдер|placeholder)/i.test(text);
  const localeOnlyMode = localePolicy.hasLocaleContext && !explicitHtmlEdit;
  const localeAuditTarget = localeAuditRequested ? inferRequestedLocaleCode(text) : null;
  const localeBundleContext = localeOpsRequested && state.namespaces.length
    ? (localeAuditRequested
      ? buildLocaleAiAuditContext(localeAuditTarget).slice(0, 18000)
      : JSON.stringify(state.namespaces.map(ns => ({
          namespace: ns.name,
          referenceLocale: getReferenceLocaleCode(ns),
          blockCount: maxBlockCount(ns),
          diagnostics: collectLocaleAuditDiagnostics(ns).slice(0, 30),
          locales: ns.locales,
        }))).slice(0, 9000))
    : null;

  state.chatHistory.push({ role:'user', content: text });
  const recentHistory = state.chatHistory.slice(-8);

  // Source context: provide much richer info so AI can actually help
  const srcCtx = state.activeFileId ? null : state.srcCtx;
  const activeFileName = state.files.find(f => f.id===state.activeFileId)?.name;
  const contextNote = [
    srcCtx
      ? `Email: ${srcCtx.brand} / ${srcCtx.mail} | Редактируется: ${srcCtx.activeFile || 'нет'}`
      : (activeFileName ? `File: ${activeFileName}` : 'No HTML file'),
    nsInfo ? `Namespaces: ${nsInfo}` : null,
    state.activeLocale !== 'original' ? `Active locale: ${state.activeLocale}` : null,
    localeAuditTarget ? `Audit target: ${localeAuditTarget.toUpperCase()}; compare strictly with EN` : null,
    'Placeholder format: ${{namespace.block_N}}$',
    srcCtx ? 'Режим: исходные файлы (Pug+Stylus → скомпилированный HTML)' : null,
  ].filter(Boolean).join(' | ');

  // ── Source editing mode: send Pug/Stylus files to AI as a developer ──
  let pugSourceMode = false;
  let pugSourceFiles = null;

  if (srcCtx && !localeOnlyMode) {
    pugSourceMode = true;
    // Build map of source files to send: active file (from editor) + other key files
    pugSourceFiles = {};

    // Active file = whatever is in the editor right now
    if (srcCtx.activeFile && !srcCtx.viewingCompiledHtml) {
      pugSourceFiles[srcCtx.activeFile] = currentHtml;
    }

    // Also try to include other already-opened files from the server
    // (up to 2 additional files to stay within token limits)
    const otherFiles = (srcCtx.openedFiles || [])
      .filter(p => p !== srcCtx.activeFile)
      .slice(0, 2);

    if (otherFiles.length > 0) {
      try {
        const extraContents = await Promise.all(otherFiles.map(async fp => {
          const r = await fetch(`/api/wb/email-file?brand=${encodeURIComponent(srcCtx.brand)}&mail=${encodeURIComponent(srcCtx.mail)}&file=${encodeURIComponent(fp)}`);
          const d = await r.json();
          return [fp, d.content || ''];
        }));
        extraContents.forEach(([fp, content]) => {
          if (content) pugSourceFiles[fp] = content;
        });
      } catch {}
    }

    // If viewing compiled HTML or no active file, include compiled HTML as reference only
    if (srcCtx.viewingCompiledHtml && srcCtx.compiledHtml) {
      pugSourceFiles['[compiled preview - read only reference]'] = srcCtx.compiledHtml.slice(0, 4000);
    }
  }

  // Audit is read-only and has no reason to receive an editable HTML source.
  // This prevents a locale question from falling into clone/draft generation.
  const htmlForAi = currentHtml && !srcCtx && !localeOnlyMode ? currentHtml : null;

  try {
    const res = await fetch('/api/chat/stream', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      signal: state.aiAbortController.signal,
      body: JSON.stringify({
        messages: recentHistory,
        message: text,
        intent: localeAuditRequested ? 'discuss' : undefined,
        brief: {
          contentNotes: [contextNote, localeBundleContext ? `Locale bundle loaded in Studio:\n${localeBundleContext}` : null].filter(Boolean).join('\n\n'),
          goal: localeAuditRequested
            ? 'locale audit and translation QA'
            : (srcCtx
              ? 'edit the currently open email source files in Workbench; if the user mentions locales/placeholders/translations, use loaded TXT namespaces as context and preserve locale independence'
              : 'edit the currently open HTML email in Workbench; use loaded locale TXT blocks when placeholders/translations are requested'),
          localeBlocks: localeContext,
          sourceContext: srcCtx
            ? { brand: srcCtx.brand, mail: srcCtx.mail, activeFile: srcCtx.activeFile }
            : null,
        },
        pugSourceMode,
        localeAuditMode: localeAuditRequested,
        localeOnlyMode,
        localeAuditTarget,
        pugSourceFiles: pugSourceMode ? pugSourceFiles : undefined,
        baseEmailHtml: htmlForAi ? htmlForAi.slice(0, 18000) : null,
        // Always include a compact namespaces snapshot so the AI dispatcher
        // (server-side) can act on placeholderize/translate/fix-locale even
        // when the user's wording doesn't trigger localeOpsRequested.
        namespaces: state.namespaces.map(ns => ({
          id: ns.id,
          name: ns.name,
          builtin: Boolean(ns.builtin),
          referenceLocale: getReferenceLocaleCode(ns),
          locales: ns.locales || {},
          localeRaw: ns.localeRaw || {},
        })),
        // Hint to the server-side dispatcher which namespace the user is
        // currently focused on (active tab). When set, pickRelevantNamespace
        // uses it directly instead of guessing by block count / utility filter.
        activeNamespaceId: state.activeNamespaceId || null,
        activeNamespaceName: (() => {
          const id = state.activeNamespaceId;
          if (!id) return null;
          const ns = state.namespaces.find(n => n.id === id);
          return ns ? ns.name : null;
        })(),
        activeLocale: state.activeLocale || 'original',
        // Vision: first attached image (server reads screenshotUrl / dataUrl)
        ...(pendingImgs.length ? { screenshotUrl: pendingImgs[0], dataUrl: pendingImgs[0] } : {}),
      }),
    });

    if (!res.ok) throw new Error(`Server error ${res.status}`);

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf='', fullText='';

    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      buf += decoder.decode(value, {stream:true});
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const frame = JSON.parse(trimmed);
          if (frame.type==='assistant_delta' && frame.delta) {
            fullText += frame.delta;
            bubble.textContent = fullText;
            r.aiMessages.scrollTop = r.aiMessages.scrollHeight;
          } else if (frame.type==='final' && frame.payload) {
            const reply = frame.payload.assistantReply || '';
            if (reply.length > fullText.length) { fullText=reply; bubble.textContent=fullText; }
            if (frame.payload.tokenUsage) updateTokenDisplay(frame.payload.tokenUsage);
            // ── New: AI-tool dispatcher result (placeholderize / translate / fix-locale)
            // Server returns source-aware proposals: editorSource for Pug,
            // editorHtml for standalone HTML, plus optional locale updates.
            const tool = frame.payload.aiToolResult;
            if (!localeAuditRequested && tool && typeof tool === 'object') {
              const safeTool = localeOnlyMode ? { ...tool, editorHtml: undefined, editorSource: undefined } : tool;
              try { applyAiToolResult(safeTool, bubble); } catch (err) { console.warn('[AI] applyAiToolResult failed', err); }
            }
            // Auto-apply modified HTML from clone-edit mode
            const modHtml = frame.payload.draft?.html
                         || frame.payload.draft?.modifiedHtml
                         || frame.payload.modifiedHtml;
            console.log('[AI] final payload keys:', Object.keys(frame.payload), 'draft keys:', frame.payload.draft ? Object.keys(frame.payload.draft) : 'no draft', 'modHtml len:', modHtml?.length ?? 0);
            if (!localeOnlyMode && modHtml && modHtml.trim().length > 50 && modHtml.includes('<')) {
              _pendingAiModifiedHtml = modHtml;
            }
          }
        } catch {}
      }
    }

    bubble.classList.remove('streaming');
    if (fullText) state.chatHistory.push({role:'assistant', content:fullText});

    // Offer to apply: first try code blocks in text, then server-returned modifiedHtml
    if (!localeOnlyMode) {
      if (!offerHtmlApply(bubble, fullText) && _pendingAiModifiedHtml) {
        offerModifiedHtmlApply(bubble, _pendingAiModifiedHtml);
      }
    }
    _pendingAiModifiedHtml = null;

  } catch(err) {
    bubble.classList.remove('streaming');
    if (err.name!=='AbortError')
      bubble.innerHTML = `<span style="color:var(--danger)">⚠ ${escapeHtml(err.message)}</span>`;
  } finally {
    state.aiStreaming = false;
    state.aiAbortController = null;
    r.aiSendBtn.disabled = false;
    r.aiCancelRow.classList.add('hidden');
    r.aiHandleLabel.textContent = 'Спросить AI...';
    refreshAiStatus();
  }
}


// AI-tool results are proposals only. Source, HTML, and locale mutations all
// require an explicit diff review and a second accept action.
function applyAiToolResult(tool, bubble) {
  let proposed = 0;
  if (typeof tool.editorSource === 'string' && tool.editorSource.trim().length > 20 && state.srcCtx) {
    const ctx = state.srcCtx;
    const sourceFile = String(tool.sourceFile || ctx.activeFile || '');
    if (sourceFile && ctx.files?.some(file => file.path === sourceFile)) {
      if (offerSourceFileEditsApply(bubble, [{ path: sourceFile, content: tool.editorSource }])) proposed += 1;
    }
  }
  if (typeof tool.editorHtml === 'string' && tool.editorHtml.trim().length > 50) {
    if (offerModifiedHtmlApply(bubble, tool.editorHtml)) proposed += 1;
  }
  if (Array.isArray(tool.localeUpdates) && tool.localeUpdates.length) {
    const localeEdits = [];
    for (const u of tool.localeUpdates) {
      if (!u || !u.code || !u.txt) continue;
      const ns = (state.namespaces || []).find(n => n.name === u.namespace);
      if (!ns) continue;
      localeEdits.push({
        nsId: ns.id,
        namespace: ns.name,
        code: String(u.code).toLowerCase(),
        rawText: String(u.txt),
        parsed: parseTxtDetailed(u.txt),
      });
    }
    if (localeEdits.length && offerLocaleEditsApply(bubble, localeEdits)) proposed += localeEdits.length;
  }
  if (Array.isArray(tool.localeDeletes) && tool.localeDeletes.length) {
    if (bubble) {
      const note = document.createElement('div');
      note.className = 'ai-apply-warning';
      note.textContent = 'AI предложил удалить локаль. Автоматическое удаление заблокировано.';
      bubble.appendChild(note);
    }
  }
  if (proposed && bubble) {
    const note = document.createElement('div');
    note.className = 'ai-apply-warning';
    note.style.cssText = 'margin-top:8px;font-size:12px;color:var(--text-muted);';
    note.textContent = `AI подготовил ${proposed} правок. Код и локали не изменены — открой diff и прими нужное.`;
    bubble.appendChild(note);
  }
}

let _pendingAiModifiedHtml = null;

function currentHtmlForAiGuard() {
  if (state.srcCtx?.viewingCompiledHtml) return cm?.getValue?.() || state.srcCtx.compiledHtml || '';
  if (state.srcCtx?.compiledHtml) return state.srcCtx.compiledHtml;
  return cm?.getValue?.() || '';
}

function htmlBodyStats(html) {
  const source = String(html || '');
  let bodyHtml = '';
  let bodyText = '';
  let elementCount = 0;
  try {
    const doc = new DOMParser().parseFromString(source, 'text/html');
    bodyHtml = doc.body?.innerHTML?.trim() || '';
    bodyText = (doc.body?.textContent || '').replace(/\s+/g, ' ').trim();
    elementCount = doc.body?.querySelectorAll('*')?.length || 0;
  } catch {
    const m = source.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
    bodyHtml = (m?.[1] || '').trim();
    bodyText = bodyHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    elementCount = (bodyHtml.match(/<[^/!][^>]*>/g) || []).length;
  }
  return { bodyHtml, bodyText, elementCount, length: source.length };
}

function expandPlaceholdersForGuard(text) {
  return String(text || '').replace(/\$\{\{\s*([\w-]+)\.block_(\d+)\s*\}\}\$/g, (match, nsName, num) => {
    const ns = (state.namespaces || []).find((n) => n.name === nsName);
    const code = ns ? getReferenceLocaleCode(ns) : null;
    const block = code ? (ns.locales?.[code] || [])[Number(num)] : null;
    // Неизвестный блок считаем текстом средней длины: страж ловит пропажу
    // текста, а не ссылки, которые студия пока не может разрешить.
    return block ? String(block).replace(/@@/g, '') : 'x'.repeat(60);
  });
}

function inspectAiHtmlCandidate(candidate, baseline = currentHtmlForAiGuard()) {
  const html = String(candidate || '').trim();
  const base = String(baseline || '').trim();
  if (!/<body\b/i.test(html)) {
    return { ok: false, reason: 'AI вернул HTML без <body>; применение остановлено.' };
  }
  if (/<body\b[^>]*>\s*<\/body>/i.test(html)) {
    return { ok: false, reason: 'AI вернул пустой <body>; применение остановлено.' };
  }

  const next = htmlBodyStats(html);
  const prev = htmlBodyStats(base);
  // Плейсхолдер ${{ ns.block_NN }}$ — это не удалённый текст, а ссылка на
  // него в локали. Без этой подстановки любая расстановка плейсхолдеров
  // выглядела как «AI удалил большую часть текста» и блокировалась.
  next.bodyText = expandPlaceholdersForGuard(next.bodyText);
  prev.bodyText = expandPlaceholdersForGuard(prev.bodyText);
  if (!next.bodyHtml || (next.bodyText.length < 10 && next.elementCount < 3)) {
    return { ok: false, reason: 'В новом HTML почти нет содержимого письма.' };
  }
  if (prev.bodyText.length > 250 && next.bodyText.length < prev.bodyText.length * 0.35) {
    return { ok: false, reason: 'AI удалил большую часть текста письма; применение остановлено.' };
  }
  if (base.length > 1200 && html.length < base.length * 0.35) {
    return { ok: false, reason: 'AI вернул слишком короткий HTML относительно исходника.' };
  }
  return { ok: true };
}

function appendAiGuardWarning(bubble, reason) {
  if (bubble?.parentElement?.querySelector('.ai-apply-warning')) return;
  const note = document.createElement('div');
  note.className = 'ai-apply-warning';
  note.style.cssText = 'margin-top:8px;padding:7px 9px;border:1px solid rgba(245,158,11,.35);border-radius:6px;background:rgba(245,158,11,.1);color:var(--warning);font-size:12px;line-height:1.35';
  note.textContent = `${reason} Я не показываю кнопку применения, чтобы не сломать письмо. Попроси AI вернуть полный HTML или точечный diff.`;
  bubble.after(note);
}

function showAiCodeDiffPreview({ title, ownership, files }) {
  return new Promise(resolve => {
    document.getElementById('aiCodeDiffModal')?.remove();
    const host = document.createElement('div');
    host.id = 'aiCodeDiffModal';
    host.className = 'modal-backdrop locale-fix-diff-backdrop';
    const items = (Array.isArray(files) ? files : []).map(file => {
      const before = String(file.before ?? '');
      const after = String(file.after ?? '');
      const maxPreview = 60000;
      const beforePreview = before.slice(0, maxPreview);
      const afterPreview = after.slice(0, maxPreview);
      const beforeLines = before ? before.split('\n').length : 0;
      const afterLines = after ? after.split('\n').length : 0;
      const truncated = before.length > maxPreview || after.length > maxPreview;
      return `<section class="ai-code-diff-file">
        <div class="ai-code-diff-file-head">
          <strong>${escapeHtml(file.path || 'HTML')}</strong>
          <span>${beforeLines} → ${afterLines} строк${truncated ? ' · preview сокращён' : ''}</span>
        </div>
        <div class="ai-code-diff-columns">
          <div><span class="ai-code-diff-label">Сейчас</span><pre>${escapeHtml(beforePreview)}</pre></div>
          <div><span class="ai-code-diff-label">Предложение AI</span><pre>${escapeHtml(afterPreview)}</pre></div>
        </div>
      </section>`;
    }).join('');
    host.innerHTML = `
      <div class="locale-fix-diff-modal ai-code-diff-modal">
        <div class="diff-header">
          <span class="diff-title">${escapeHtml(title || 'AI diff')}</span>
          <button class="diff-close" type="button">✕</button>
        </div>
        <div class="diff-summary ai-code-ownership">${escapeHtml(ownership || 'Ничего не изменено. Проверь diff перед применением.')}</div>
        <div class="diff-rows-wrap">${items || '<p>Нет изменений для сравнения.</p>'}</div>
        <div class="diff-footer">
          <button class="diff-cancel" type="button">Отклонить</button>
          <button class="diff-apply" type="button">Принять изменения</button>
        </div>
      </div>
    `;
    document.body.appendChild(host);
    const done = value => {
      host.remove();
      resolve(value);
    };
    host.querySelector('.diff-close').addEventListener('click', () => done(false));
    host.querySelector('.diff-cancel').addEventListener('click', () => done(false));
    host.querySelector('.diff-apply').addEventListener('click', () => done(true));
    host.addEventListener('click', event => {
      if (event.target === host) done(false);
    });
  });
}

async function readCurrentSourceForAiReview(ctx, filePath) {
  if (state.srcCtx === ctx && !ctx.viewingCompiledHtml && ctx.activeFile === filePath && cm) {
    return stripPreviewArtifacts(cm.getValue());
  }
  const persisted = await readPersistedSourceForAiReview(ctx, filePath);
  return persisted.content;
}

async function readPersistedSourceForAiReview(ctx, filePath) {
  const res = await fetch(`/api/wb/email-file?brand=${encodeURIComponent(ctx.brand)}&mail=${encodeURIComponent(ctx.mail)}&file=${encodeURIComponent(filePath)}`);
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error(data.error || `Не удалось прочитать ${filePath}`);
  const sourceHash = String(data.sourceHash || '').toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(sourceHash)) {
    throw new Error(`Сервер не вернул baseline SHA-256 для ${filePath}`);
  }
  return {
    content: String(data.content || ''),
    sourceHash,
  };
}

async function prepareAiSourceReview(ctx, edits) {
  return Promise.all(edits.map(async edit => {
    const [before, persisted] = await Promise.all([
      readCurrentSourceForAiReview(ctx, edit.path),
      readPersistedSourceForAiReview(ctx, edit.path),
    ]);
    if (before !== persisted.content) {
      throw new Error(`Локальный редактор ${edit.path} ещё не совпадает с сохранённым исходником`);
    }
    return {
      path: edit.path,
      before,
      after: String(edit.content ?? ''),
      expectedHash: persisted.sourceHash,
    };
  }));
}

async function aiSourceReviewIsCurrent(ctx, reviewedFiles) {
  if (state.srcCtx !== ctx) return false;
  const latest = await Promise.all(reviewedFiles.map(async file => ({
    visible: await readCurrentSourceForAiReview(ctx, file.path),
    persisted: await readPersistedSourceForAiReview(ctx, file.path),
  })));
  return reviewedFiles.every((file, index) => (
    file.before === latest[index].visible
    && file.expectedHash === latest[index].persisted.sourceHash
    && file.before === latest[index].persisted.content
  ));
}

// Apply the server-returned full modified HTML (from clone-edit mode)
function offerModifiedHtmlApply(bubble, modifiedHtml) {
  const guard = inspectAiHtmlCandidate(modifiedHtml);
  if (!guard.ok) {
    appendAiGuardWarning(bubble, guard.reason);
    return false;
  }
  const ctx = state.srcCtx;
  const btn = document.createElement('button');
  btn.className = 'btn-primary';
  btn.style.cssText = 'margin-top:8px;font-size:12px;padding:5px 14px;display:block;background:var(--success)';

  if (ctx) {
    // In source context every direct HTML change becomes a persisted override
    // for the selected locale; source Pug remains untouched and restorable.
    const locale = ctx.activeHtmlLocale || HTML_BASE_LOCALE;
    const localeLabel = locale === HTML_BASE_LOCALE ? 'Original' : locale.toUpperCase();
    const initialLabel = `Посмотреть HTML diff · ${localeLabel}`;
    btn.textContent = initialLabel;
    btn.onclick = async () => {
      btn.disabled = true;
      btn.textContent = 'Готовлю diff…';
      try {
        if (state.srcCtx !== ctx || (ctx.activeHtmlLocale || HTML_BASE_LOCALE) !== locale) {
          throw new Error('Открыто другое письмо или локаль — предложение устарело');
        }
        const baseline = currentHtmlForAiGuard();
        const currentGuard = inspectAiHtmlCandidate(modifiedHtml, baseline);
        if (!currentGuard.ok) throw new Error(currentGuard.reason);
        const accepted = await showAiCodeDiffPreview({
          title: `AI HTML · ${localeLabel}`,
          ownership: `Pug/Stylus останутся исходником. После принятия только ${localeLabel} станет отдельным HTML override; вернуть связь можно кнопкой «Удалить override · вернуть Pug».`,
          files: [{ path: `HTML · ${localeLabel}`, before: baseline, after: modifiedHtml }],
        });
        if (!accepted) {
          btn.disabled = false;
          btn.textContent = initialLabel;
          return;
        }
        if (state.srcCtx !== ctx
          || (ctx.activeHtmlLocale || HTML_BASE_LOCALE) !== locale
          || currentHtmlForAiGuard() !== baseline) {
          throw new Error('Код изменился во время проверки. Открой diff ещё раз.');
        }
        btn.textContent = 'Сохраняю ручную версию…';
        const res = await fetch('/api/wb/code-html', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ brand: ctx.brand, mail: ctx.mail, locale, content: modifiedHtml }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || 'Не удалось сохранить HTML');
        ctx.htmlLocales = data.locales || ctx.htmlLocales;
        invalidateLocalePreflight(ctx, `AI создал ручной HTML override для ${localeLabel}`);
        useCompiledHtml(ctx, { ...data, detached: true });
        if (ctx.viewingCompiledHtml) applyCompiledHtmlToEditor(ctx, data, false);
        else {
          updatePreview();
          renderSrcFileTabs();
        }
        btn.textContent = `✓ ${localeLabel} отвязана от Pug`;
        toast('AI-версия сохранена отдельно; Pug не изменён', 'success');
      } catch (error) {
        btn.disabled = false;
        btn.textContent = initialLabel;
        toast('Ошибка сохранения AI HTML: ' + error.message, 'error');
      }
    };
  } else {
    // Plain HTML mode still requires an explicit diff review before mutation.
    const initialLabel = 'Посмотреть HTML diff';
    btn.textContent = initialLabel;
    btn.onclick = async () => {
      if (!cm || state.srcCtx) return;
      btn.disabled = true;
      btn.textContent = 'Готовлю diff…';
      const baseline = cm.getValue();
      const accepted = await showAiCodeDiffPreview({
        title: 'AI HTML · открытый файл',
        ownership: 'Ничего ещё не изменено. После принятия будет обновлён только открытый HTML; действие можно откатить.',
        files: [{ path: 'Открытый HTML', before: baseline, after: modifiedHtml }],
      });
      if (!accepted) {
        btn.disabled = false;
        btn.textContent = initialLabel;
        return;
      }
      if (state.srcCtx || cm.getValue() !== baseline) {
        btn.disabled = false;
        btn.textContent = initialLabel;
        toast('Код изменился во время проверки. Открой diff ещё раз.', 'warning');
        return;
      }
      pushUndoSnapshot('AI HTML');
      cm.setValue(prettyHtml(modifiedHtml));
      updatePreview(); saveToLocalStorage();
      btn.textContent = '✓ Применено'; btn.disabled = true;
      addUndoButton(btn);
      toast('HTML обновлён из ответа AI', 'success');
    };
  }
  bubble.after(btn);
  return true;
}

function sourceFenceMatchesPath(lang, filePath) {
  const ext = (filePath.split('.').pop() || '').toLowerCase();
  const normalized = String(lang || '').toLowerCase();
  if (!normalized) return true;
  if (['pug', 'jade'].includes(normalized)) return ['pug', 'jade'].includes(ext);
  if (['styl', 'stylus', 'css'].includes(normalized)) return ['styl', 'css'].includes(ext);
  return false;
}

function parseAiSourceFileEdits(text) {
  const ctx = state.activeFileId ? null : state.srcCtx;
  if (!ctx || !text) return [];

  const knownPaths = new Set((ctx.files || []).map(f => f.path));
  const editsByPath = new Map();
  const fenceRe = /```([a-zA-Z0-9_-]*)\s*\n([\s\S]*?)```/g;
  let match;

  while ((match = fenceRe.exec(text))) {
    const lang = (match[1] || '').toLowerCase();
    let content = match[2].replace(/\s+$/g, '');
    if (content.length < 20) continue;

    const lines = content.split('\n');
    let filePath = '';
    const first = lines[0] || '';
    const marker = first.match(/^\s*(?:(?:\/\/-?|#)\s*)?(?:file|path)\s*:\s*["'`]?([^"'`]+?)["'`]?\s*$/i)
      || first.match(/^\s*={3,}\s*([^=]+?\.(?:pug|jade|styl|css))\s*={3,}\s*$/i);
    if (marker) {
      filePath = marker[1].trim().replace(/^app\//, '');
      content = lines.slice(1).join('\n').replace(/\s+$/g, '');
    } else if (ctx.activeFile && sourceFenceMatchesPath(lang, ctx.activeFile)) {
      filePath = ctx.activeFile;
    }

    if (filePath && !knownPaths.has(filePath)) {
      const suffixMatches = [...knownPaths].filter(p => p.endsWith('/' + filePath) || p.endsWith(filePath));
      if (suffixMatches.length === 1) filePath = suffixMatches[0];
    }
    if (!filePath || !knownPaths.has(filePath) || !sourceFenceMatchesPath(lang, filePath)) continue;
    editsByPath.set(filePath, { path: filePath, content });
  }

  return [...editsByPath.values()];
}

function normalizeAiSourceEditsForSave(ctx, edits) {
  ensureValidNamespaceNames(state.srcCtx === ctx ? state.namespaces : readNamespaceScope(ctx.brand, ctx.mail));
  if (state.srcCtx === ctx) persistNamespaceScope(ctx.brand, ctx.mail, state.namespaces);
  return edits.map(edit => {
    const rawContent = stripPreviewArtifacts(String(edit.content ?? ''));
    return {
      path: edit.path,
      content: /\.(?:pug|jade)$/i.test(edit.path)
        ? repairInvalidNamespaceTokens(rawContent)
        : rawContent,
    };
  });
}

async function saveAiSourceFilesAtomically(ctx, edits, reviewedFiles) {
  if (!ctx?.brand || !ctx?.mail || !Array.isArray(edits) || !edits.length) {
    throw new Error('Нет исходников для применения');
  }
  const reviewedByPath = new Map(
    (Array.isArray(reviewedFiles) ? reviewedFiles : [])
      .map(file => [String(file?.path || ''), file]),
  );
  const files = await Promise.all(edits.map(async edit => {
    const reviewed = reviewedByPath.get(edit.path);
    if (!reviewed || typeof reviewed.before !== 'string') {
      throw new Error(`Нет проверенного baseline для ${edit.path}`);
    }
    const expectedHash = String(reviewed.expectedHash || '').toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(expectedHash)) {
      throw new Error(`Нет проверенного baseline SHA-256 для ${edit.path}`);
    }
    return {
      file: edit.path,
      content: edit.content,
      expectedHash,
    };
  }));
  const res = await fetch('/api/wb/email-files', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      brand: ctx.brand,
      mail: ctx.mail,
      files,
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    const error = new Error(data.error || 'Не удалось атомарно сохранить исходники');
    error.code = data.code || '';
    throw error;
  }
  return data;
}

function offerSourceFileEditsApply(bubble, edits) {
  const ctx = state.srcCtx;
  if (!ctx || !edits.length) return false;

  const btn = document.createElement('button');
  btn.className = 'btn-primary';
  btn.style.cssText = 'margin-top:8px;font-size:12px;padding:5px 14px;display:block;background:var(--success)';
  const initialLabel = edits.length === 1
    ? `Посмотреть diff · ${edits[0].path}`
    : `Посмотреть diff · ${edits.length} файла`;
  btn.textContent = initialLabel;

  btn.onclick = async () => {
    btn.disabled = true;
    btn.textContent = 'Готовлю diff…';
    try {
      // Do not let a still-running manual/autosave overwrite an accepted AI
      // revision after this operation finishes.
      if (ctx.modified && ctx.activeFile && !ctx.viewingCompiledHtml) {
        await saveCurrentSourceFile();
      }
      if (ctx.sourceSavePromise) await ctx.sourceSavePromise;
      if (state.srcCtx !== ctx) throw new Error('Открыто другое письмо — предложение устарело');
      const persistableEdits = normalizeAiSourceEditsForSave(ctx, edits);
      const reviewedFiles = await prepareAiSourceReview(ctx, persistableEdits);
      const accepted = await showAiCodeDiffPreview({
        title: edits.length === 1 ? `AI source · ${edits[0].path}` : `AI source · ${edits.length} файла`,
        ownership: 'После принятия изменятся указанные Pug/Stylus-файлы, затем письмо пересоберётся. Связанные HTML-локали обновятся; ручные HTML overrides останутся отдельными.',
        files: reviewedFiles,
      });
      if (!accepted) {
        btn.disabled = false;
        btn.textContent = initialLabel;
        return;
      }
      if (!(await aiSourceReviewIsCurrent(ctx, reviewedFiles))) {
        throw new Error('Исходник изменился во время проверки. Открой diff ещё раз.');
      }
      btn.textContent = 'Сохраняю файлы атомарно…';
      await saveAiSourceFilesAtomically(ctx, persistableEdits, reviewedFiles);
      pushUndoSnapshot('AI source files');
      for (const edit of persistableEdits) {
        if (!ctx.openedFiles) ctx.openedFiles = [];
        if (!ctx.openedFiles.includes(edit.path)) ctx.openedFiles.push(edit.path);
      }

      const visibleEdit = persistableEdits.find(edit => edit.path === ctx.activeFile) || persistableEdits[0];
      ctx.activeFile = visibleEdit.path;
      ctx.modified = false;
      ctx.viewingCompiledHtml = false;
      state.activeFileId = null;
      if (cm) {
        const ext = visibleEdit.path.split('.').pop().toLowerCase();
        _suppressSrcModified = true;
        cm.setOption('readOnly', false);
        cm.setValue(visibleEdit.content);
        cm.setOption('mode', EXT_MODE[ext] || 'htmlmixed');
        setTimeout(() => { _suppressSrcModified = false; }, 0);
      }
      renderSrcFileTabs();
      saveToLocalStorage();

      btn.textContent = 'Собираю письмо…';
      await rebuildSourceEmail();
      btn.textContent = '✓ Применено и пересобрано';
      addUndoButton(btn, 'Откатить состояние редактора');
      toast(`AI применил ${edits.length} файл(а)`, 'success');
    } catch (err) {
      btn.disabled = false;
      btn.textContent = initialLabel;
      toast('Ошибка применения AI-правок: ' + err.message, 'error');
    }
  };

  bubble.after(btn);
  return true;
}

function parseAiLocaleEdits(text) {
  if (!text || !state.namespaces.length) return [];
  const nsByName = new Map(state.namespaces.map(ns => [ns.name, ns]));
  const edits = [];
  const fenceRe = /```(?:txt|text|locale|locales)?\s*\n([\s\S]*?)```/gi;
  let match;
  while ((match = fenceRe.exec(text))) {
    const rawFence = match[1].replace(/\s+$/g, '');
    const lines = rawFence.split('\n');
    const first = lines[0] || '';
    const marker = first.match(/^\s*(?:#|\/\/)?\s*locale\s*:\s*([^/\s]+)\s*\/\s*([a-z]{2}(?:[-_][a-z]{2,3})?)\s*$/i);
    if (!marker) continue;
    const nsName = marker[1].trim();
    const code = marker[2].toLowerCase();
    const ns = nsByName.get(nsName);
    if (!ns) continue;
    const rawText = lines.slice(1).join('\n').trim();
    if (!rawText || rawText.length < 4) continue;
    edits.push({ nsId: ns.id, namespace: ns.name, code, rawText, parsed: parseTxtDetailed(rawText) });
  }
  return edits;
}

function offerLocaleEditsApply(bubble, edits) {
  const safeEdits = edits.filter(edit => !/\{\{\s*\$\{\{|\$\{\{[\s\S]*?\}\}\$/.test(String(edit.rawText || '')));
  if (!safeEdits.length) {
    appendAiGuardWarning(bubble, 'AI вернул плейсхолдеры внутри текста локали; предложение отклонено.');
    return false;
  }
  const btn = document.createElement('button');
  btn.className = 'btn-primary';
  btn.style.cssText = 'margin-top:8px;font-size:12px;padding:5px 14px;display:block;background:var(--success)';
  btn.textContent = safeEdits.length === 1
    ? `Посмотреть diff · ${safeEdits[0].namespace}/${safeEdits[0].code.toUpperCase()}`
    : `Посмотреть diff · ${safeEdits.length} локалей`;

  btn.onclick = async () => {
    const approved = [];
    for (const edit of safeEdits) {
      const ns = getNs(edit.nsId);
      if (!ns) continue;
      const beforeRaw = ns.localeRaw?.[edit.code] ?? serializeTxt(ns.locales?.[edit.code] || []);
      const apply = await showLocaleFixDiffPreview({
        code: edit.code,
        nsName: edit.namespace,
        before: parseTxt(beforeRaw),
        after: edit.parsed.blocks,
      });
      if (apply) approved.push({ edit, ns, beforeRaw });
    }
    if (!approved.length) return;
    btn.disabled = true;
    pushUndoSnapshot('AI локали');
    approved.forEach(({ edit, ns, beforeRaw }) => {
      _lastLocaleFixSnapshot = { nsId: ns.id, code: edit.code, prevRawTxt: beforeRaw };
      setLocaleRawContent(ns, edit.code, edit.rawText);
    });
    refreshLocaleUiAfterStructureChange();
    if (state._editNsId && state._editLocale) loadLocaleIntoLocaleCM(state._editNsId, state._editLocale);
    saveToLocalStorage();
    btn.textContent = '✓ Локали применены';
    addUndoButton(btn);
    toast(`Применено после проверки: ${approved.length} локаль(и)`, 'success');
  };

  bubble.after(btn);
  return true;
}

function offerHtmlApply(bubble, text) {
  const localeEdits = parseAiLocaleEdits(text);
  if (localeEdits.length && offerLocaleEditsApply(bubble, localeEdits)) return true;

  const sourceEdits = parseAiSourceFileEdits(text);
  if (sourceEdits.length && offerSourceFileEditsApply(bubble, sourceEdits)) return true;

  // Try to find code blocks (html, pug, css, or generic)
  const htmlMatch = text.match(/```(?:html)?\n([\s\S]*?)```/i);
  const pugMatch  = text.match(/```(?:pug|jade)\n([\s\S]*?)```/i);
  const stylMatch = text.match(/```(?:styl|stylus|css)\n([\s\S]*?)```/i);

  const match = pugMatch || stylMatch || htmlMatch;
  if (!match) return false;
  const candidate = match[1].trim();
  if (candidate.length < 20) return false;

  const isPug  = Boolean(pugMatch);
  const isStyl = Boolean(stylMatch);
  const isHtml = !isPug && !isStyl && candidate.includes('<');

  const ctx = state.srcCtx;
  if (isPug && ctx?.activeFile?.match(/\.(pug|jade)$/)) {
    return offerSourceFileEditsApply(bubble, [{ path: ctx.activeFile, content: candidate }]);
  }
  if (isStyl && ctx?.activeFile?.match(/\.(styl|css)$/)) {
    return offerSourceFileEditsApply(bubble, [{ path: ctx.activeFile, content: candidate }]);
  }
  if (isHtml) return offerModifiedHtmlApply(bubble, candidate);
  return false;
}

// ═══════════════════════════════════════════════════════════════
// AI STATUS & SETTINGS
// ═══════════════════════════════════════════════════════════════

async function refreshAiStatus() {
  try {
    const res = await fetch('/api/status', {signal: AbortSignal.timeout(5000)});
    if (!res.ok) throw new Error('bad');
    const data = await res.json();
    const ok = !!(data.openAiConfigured || data.openAiApiKey || data.hasOpenAiKey || data.status==='ok');
    state.aiConfigured = ok;
    r.aiDot.dataset.state = ok ? 'connected' : 'error';
    if (r.aiKeyStatus)   r.aiKeyStatus.textContent   = ok ? '✅ Подключён' : '❌ Нет ключа';
    if (r.aiModelStatus) r.aiModelStatus.textContent = data.cloneEditModel || data.model || '—';
    if (data.tokenUsage) updateTokenDisplay(data.tokenUsage);
  } catch {
    r.aiDot.dataset.state = 'error';
    if (r.aiKeyStatus) r.aiKeyStatus.textContent = '❌ Сервер недоступен';
  }
}

function updateTokenDisplay(usage) {
  if (!usage) return;
  const total = usage.totalTokens||0, calls = usage.calls||0;
  if (calls > 0) {
    r.aiTokenCounter.textContent = `🪙 ${total>=1000?(total/1000).toFixed(1)+'k':total} · ${calls} req`;
    r.aiTokenCounter.hidden = false;
  }
  if (r.aiTokenStatus) r.aiTokenStatus.textContent = `${total.toLocaleString()} (${calls} запросов)`;
}

r.aiSettingsBtn.addEventListener('click', () => {
  r.aiSettingsModal.classList.remove('hidden');
  r.aiSettingsBackdrop.classList.remove('hidden');
  refreshAiStatus();
  // В настройках мастер показываем всегда: сюда приходят именно за тем,
  // чтобы разобраться с подключением модели.
  const host = document.getElementById('aiSettingsConnect');
  if (host) offerAgentIfNeeded(host);
});
r.closeAiSettingsBtn.addEventListener('click', () => {
  r.aiSettingsModal.classList.add('hidden'); r.aiSettingsBackdrop.classList.add('hidden');
});
r.aiSettingsBackdrop.addEventListener('click', () => {
  r.aiSettingsModal.classList.add('hidden'); r.aiSettingsBackdrop.classList.add('hidden');
});

r.validationClose.addEventListener('click', () => r.validationBar.classList.add('hidden'));

// ═══════════════════════════════════════════════════════════════
// TOAST
// ═══════════════════════════════════════════════════════════════

const recentToasts = new Map();
function toast(msg, type='info', ms=3000) {
  // Одно и то же сообщение дважды подряд — шум (сборка и предпросмотр
  // сообщают об одной ошибке каждый): показываем один раз.
  const toastKey = type + '|' + String(msg);
  const now = Date.now();
  if (now - (recentToasts.get(toastKey) || 0) < Math.max(ms, 4000)) return;
  recentToasts.set(toastKey, now);
  if (recentToasts.size > 50) recentToasts.clear();
  const icons = {success:'✅',error:'❌',warning:'⚠️',info:'ℹ️'};
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${icons[type]||'ℹ️'}</span><span>${escapeHtml(msg)}</span>`;
  r.toastContainer.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity 300ms'; el.style.opacity = '0';
    setTimeout(() => el.remove(), 310);
  }, ms);
}

// ═══════════════════════════════════════════════════════════════
// DRAG & DROP + PASTE
// ═══════════════════════════════════════════════════════════════

document.addEventListener('dragover', e => e.preventDefault());
document.addEventListener('drop', e => {
  e.preventDefault();

  // ── Images dropped on AI drawer → attach to chat ──────────────
  if (e.target.closest('#aiDrawer, #aiMessages, #aiInput, #aiImageStrip')) {
    const imgFiles = [...e.dataTransfer.files].filter(f => f.type.startsWith('image/'));
    if (imgFiles.length) {
      imgFiles.forEach(file => {
        if (_aiPendingImages.length >= 4) { toast('Максимум 4 изображения', 'warning'); return; }
        const reader = new FileReader();
        reader.onload = ev => {
          _aiPendingImages.push(ev.target.result);
          renderAiImageStrip();
          // Expand drawer if collapsed
          if (r.aiDrawer.dataset.state !== 'expanded') r.aiDrawer.dataset.state = 'expanded';
        };
        reader.readAsDataURL(file);
      });
      toast(`📷 ${imgFiles.length > 1 ? imgFiles.length + ' изображений' : 'Изображение'} прикреплено`, 'info', 1500);
      return;
    }
  }

  const htmlFiles = [...e.dataTransfer.files].filter(f => /\.html?$/i.test(f.name));
  const txtFiles  = [...e.dataTransfer.files].filter(f => /\.txt$/i.test(f.name));
  if (htmlFiles.length) openFiles(htmlFiles);
  if (txtFiles.length)  importFilesIntoNamespace(txtFiles, 'dropped');
});

// ─── AI drawer drag-over highlight ───────────────────────────────
r.aiDrawer?.addEventListener('dragover', e => {
  const hasImages = [...(e.dataTransfer.types || [])].some(t => t === 'Files');
  if (hasImages) {
    e.preventDefault();
    r.aiDrawer.classList.add('ai-drop-active');
  }
});
r.aiDrawer?.addEventListener('dragleave', e => {
  if (!r.aiDrawer.contains(e.relatedTarget)) {
    r.aiDrawer.classList.remove('ai-drop-active');
  }
});
r.aiDrawer?.addEventListener('drop', () => {
  r.aiDrawer.classList.remove('ai-drop-active');
});

document.addEventListener('paste', e => {
  if (e.target.closest('#aiInput, .ai-drawer, #localeCmWrap')) return;
  if (state.activeFileId) return;
  const html = e.clipboardData.getData('text/html') || e.clipboardData.getData('text/plain');
  if (html && html.includes('<') && html.length > 100) {
    e.preventDefault();
    const id = `paste-${uid()}`;
    const fo = { id, name:'pasted.html', html };
    state.files.push(fo);
    renderFileTab(fo); activateFile(id); saveToLocalStorage();
  }
});

// ═══════════════════════════════════════════════════════════════
// LOCALSTORAGE PERSISTENCE
// ═══════════════════════════════════════════════════════════════

function saveToLocalStorage() {
  try {
    if (state.activeFileId && cm) {
      const f = state.files.find(f => f.id === state.activeFileId);
      if (f) f.html = cm.getValue();
    }
    localStorage.setItem(LS_FILES,      JSON.stringify(state.files));
    localStorage.setItem(LS_ACTIVE_FILE, state.activeFileId || '');
    persistNamespaceScope(state.srcCtx?.brand || '', state.srcCtx?.mail || '', state.namespaces);
    localStorage.setItem(LS_BRANDS,     JSON.stringify({ brands: state.brands, activeBrandId: state.activeBrandId }));
    // Save current email source context (brand/mail/opened files)
    if (state.srcCtx) {
      localStorage.setItem(LS_SRC_CTX, JSON.stringify({
        brand: state.srcCtx.brand, mail: state.srcCtx.mail,
        openedFiles: state.srcCtx.openedFiles, activeFile: state.srcCtx.activeFile,
      }));
    } else {
      localStorage.removeItem(LS_SRC_CTX);
    }
  } catch(e) { console.warn('localStorage save failed:', e); warnSaveFailed('черновик в браузере', e); }
}

// Surface save failures instead of swallowing them (at most once per 20 s per kind).
const _saveFailWarnedAt = {};
function warnSaveFailed(what, err) {
  try { console.warn('[save failed]', what, err); } catch {}
  const now = Date.now();
  if (_saveFailWarnedAt[what] && now - _saveFailWarnedAt[what] < 20000) return;
  _saveFailWarnedAt[what] = now;
  const quota = err && (err.name === 'QuotaExceededError' || /quota/i.test(String(err.message || '')));
  const msg = quota
    ? `Не сохранилось (${what}): в браузере кончилось место. Скачайте/сохраните письмо в файл.`
    : `Не сохранилось (${what}): ${String(err && err.message || err || 'ошибка').slice(0, 120)}`;
  try { toast(msg, 'error', 6000); } catch {}
}

function loadFromLocalStorage() {
  try {
    const sf = localStorage.getItem(LS_FILES);
    if (sf) state.files = JSON.parse(sf) || [];
    const activeFileId = localStorage.getItem(LS_ACTIVE_FILE);
    if (activeFileId && state.files.some(f => f.id === activeFileId)) {
      state.activeFileId = activeFileId;
    }
    const sn = localStorage.getItem(LS_NAMESPACES);
    if (sn) {
      state.namespaces = JSON.parse(sn) || [];
      // Self-heal: старые сохранения могли содержать имена с запрещёнными
      // символами (например "!TESTEBTVOUMAT") — сервер такие отвергает при сборке.
      const healed = ensureValidNamespaceNames(state.namespaces);
      if (healed.length) console.warn('[load] namespace names repaired:', healed);
      // Diagnostics — flag broken saves at boot. Helps catch the
      // "namespace persists but locale tabs empty" bug.
      for (const ns of state.namespaces) {
        if (!ns.locales || typeof ns.locales !== 'object' || !Object.keys(ns.locales).length) {
          const rawKeys = ns.localeRaw ? Object.keys(ns.localeRaw).length : 0;
          console.warn(`[load] namespace "${ns.name}" loaded with empty/missing locales (localeRaw keys: ${rawKeys}) — will try to rebuild on render`);
        }
      }
    }
    const sb = localStorage.getItem(LS_BRANDS);
    if (sb) {
      const parsed = JSON.parse(sb);
      state.brands       = parsed.brands       || [];
      state.activeBrandId= parsed.activeBrandId|| null;
    }
  } catch(e) { console.warn('localStorage load failed:', e); }
}

/** Убрать brand/mail из адреса, не перезагружая страницу. */
function forgetDirectMailHandoff() {
  try {
    const url = new URL(location.href);
    if (!url.searchParams.has('brand') && !url.searchParams.has('mail')) return;
    url.searchParams.delete('brand');
    url.searchParams.delete('mail');
    history.replaceState(null, '', url.pathname + (url.search || '') + url.hash);
  } catch { /* старый браузер — не критично */ }
}

function getDirectMailHandoff() {
  try {
    const query = new URLSearchParams(location.search);
    const brand = query.get('brand');
    const mail = query.get('mail');
    return brand && mail ? { brand, mail } : null;
  } catch {
    return null;
  }
}

function restoreUiFromState(options = {}) {
  if (!options.skipWorkspace && state.files.length) {
    r.fileTabs.querySelector('[data-file-id="__empty__"]')?.remove();
    state.files.forEach(fo => renderFileTab(fo));
    const activeId = state.activeFileId && state.files.some(f => f.id === state.activeFileId)
      ? state.activeFileId
      : state.files[state.files.length - 1].id;
    activateFile(activeId);
  }
  if (state.namespaces.length) {
    renderLocalesBar();
    renderNamespaceBar();
    validateLocales();
  }
  activateLocale('original');
  // Restore brand badge
  if (state.activeBrandId && r.previewBrandBadge) {
    const b = state.brands.find(x => x.id === state.activeBrandId);
    if (b) {
      r.previewBrandBadge.textContent = b.name;
      r.previewBrandBadge.classList.remove('hidden');
    }
  }
  const restoreSplit = localStorage.getItem(LS_CODE_SPLIT_ACTIVE) === '1';
  splitState.active = restoreSplit;
  r.etypeSplitBtn?.classList.toggle('split-active', restoreSplit);
  r.cmWrapSplit?.classList.toggle('hidden', !restoreSplit);
  r.cmSplitDivider?.classList.toggle('hidden', !restoreSplit);
  r.editorBody?.classList.toggle('split-mode', restoreSplit);
  if (restoreSplit) {
    initCmSplit();
    if (!state.srcCtx && cmSplit && cm) {
      cmSplit.setValue(cm.getValue());
      cmSplit.setOption('mode', cm.getOption('mode'));
      splitState.rightFile = state.activeFileId ? { kind: 'plain', id: state.activeFileId } : null;
      if (r.cmSplitLabel) r.cmSplitLabel.textContent = 'Копия';
    }
    renderSplitPaneControls();
    setTimeout(() => { restoreCodeSplitRatio(); cm?.refresh(); cmSplit?.refresh(); }, 50);
  } else {
    if (r.cmWrap)      r.cmWrap.style.flex = '';
    if (r.cmWrapSplit) r.cmWrapSplit.style.flex = '';
    renderSplitPaneControls();
  }

  // Restore email source context (re-open letter from base)
  try {
    if (options.skipWorkspace) return;
    const savedCtx = localStorage.getItem(LS_SRC_CTX);
    if (savedCtx) {
      const { brand, mail, openedFiles, activeFile } = JSON.parse(savedCtx);
      if (brand && mail) {
        // Re-open the email context in background
        setTimeout(() => {
          openSourceContext(brand, mail).then(() => {
            // Restore active file if it was a source file
            if (activeFile && state.srcCtx) {
              loadSourceFile(activeFile);
            }
          }).catch(() => {});
        }, 200);
      }
    }
  } catch {}
}

// ═══════════════════════════════════════════════════════════════
// FIND & REPLACE
// ═══════════════════════════════════════════════════════════════

let _findMarks   = [];
let _findMatches = [];
let _findIdx     = -1;
let _findCm      = null;

function getFindCm() {
  if (_findCm) return _findCm;
  _findCm = getFocusedCodeMirror() || getActiveCm() || cm;
  return _findCm;
}

function openFindBar(targetCm, opts = {}) {
  const bar = $('findBar');
  if (!bar) return;
  _findCm = targetCm || getFocusedCodeMirror() || getActiveCm() || cm;
  bar.classList.remove('hidden');
  bar.classList.toggle('find-floating', isFullscreenOpen());
  const inp = $('findInput');
  const repl = $('replaceInput');
  // Pre-fill with selection if any
  if (_findCm) {
    const sel = _findCm.getSelection();
    if (sel && sel.length < 200) { inp.value = sel; doFindAll(sel); }
    else if (inp?.value) doFindAll(inp.value);
  }
  const focusEl = opts.focusReplace ? repl : inp;
  focusEl?.focus();
  focusEl?.select();
}

function closeFindBar() {
  const bar = $('findBar');
  bar?.classList.add('hidden');
  bar?.classList.remove('find-floating');
  clearFindHighlights();
  _findMatches = []; _findIdx = -1;
  _findCm = null;
  updateFindCount();
}

function clearFindHighlights() {
  _findMarks.forEach(m => { try { m.clear(); } catch {} });
  _findMarks = [];
}

function doFindAll(query) {
  clearFindHighlights();
  _findMatches = []; _findIdx = -1;
  const editor = getFindCm();
  if (!editor || !query) { updateFindCount(); return; }
  try {
    // Use cm.operation() to batch all DOM updates in one pass (prevents freeze)
    editor.operation(() => {
      const cur = editor.getSearchCursor(query, CodeMirror.Pos(0, 0), { caseFold: true });
      const tmpMarks = [];
      while (cur.findNext()) {
        tmpMarks.push({ from: cur.from(), to: cur.to() });
        if (tmpMarks.length > 2000) break; // safety limit
      }
      tmpMarks.forEach(m => {
        const mark = editor.markText(m.from, m.to, { className: 'find-highlight' });
        _findMarks.push(mark);
        _findMatches.push({ from: m.from, to: m.to, mark });
      });
    });
  } catch {}
  if (_findMatches.length) { _findIdx = 0; scrollToMatch(0, true); }
  updateFindCount();
}

const _debouncedDoFindAll = debounce(doFindAll, 200);

function scrollToMatch(idx, center = false) {
  if (!_findMatches[idx]) return;
  const editor = getFindCm();
  if (!editor) return;
  const m = _findMatches[idx];
  // Remove old "active" mark, re-add with active class
  _findMarks.forEach(mk => { try { mk.clear(); } catch {} });
  _findMarks = [];
  _findMatches.forEach((match, i) => {
    const mk = editor.markText(match.from, match.to, {
      className: i === idx ? 'find-highlight find-active' : 'find-highlight',
    });
    _findMarks.push(mk);
    match.mark = mk;
  });
  editor.scrollIntoView({ from: m.from, to: m.to }, center ? 100 : 40);
  editor.setCursor(m.to);
}

function updateFindCount() {
  const el = $('findCount');
  if (!el) return;
  if (_findMatches.length === 0) {
    el.textContent = $('findInput')?.value ? '0 совпадений' : '';
    el.style.color = $('findInput')?.value ? '#f87171' : 'var(--text-3)';
  } else {
    el.textContent = `${_findIdx + 1} / ${_findMatches.length}`;
    el.style.color = 'var(--text-3)';
  }
}

$('findInput')?.addEventListener('input', e => _debouncedDoFindAll(e.target.value));
$('findInput')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') { e.preventDefault(); e.shiftKey ? findPrev() : findNext(); }
  if (e.key === 'Escape') closeFindBar();
});
$('replaceInput')?.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeFindBar();
});

function findNext() {
  if (!_findMatches.length) return;
  _findIdx = (_findIdx + 1) % _findMatches.length;
  scrollToMatch(_findIdx);
  updateFindCount();
}
function findPrev() {
  if (!_findMatches.length) return;
  _findIdx = (_findIdx - 1 + _findMatches.length) % _findMatches.length;
  scrollToMatch(_findIdx);
  updateFindCount();
}

$('findPrevBtn')?.addEventListener('click', findPrev);
$('findNextBtn')?.addEventListener('click', findNext);

$('replaceOneBtn')?.addEventListener('click', () => {
  const editor = getFindCm();
  if (!editor || _findIdx < 0 || !_findMatches[_findIdx]) return;
  const m = _findMatches[_findIdx];
  const repl = $('replaceInput')?.value || '';
  editor.replaceRange(repl, m.from, m.to);
  doFindAll($('findInput')?.value);
});

$('replaceAllBtn')?.addEventListener('click', () => {
  const editor = getFindCm();
  if (!editor || !_findMatches.length) return;
  const query = $('findInput')?.value;
  const repl  = $('replaceInput')?.value || '';
  editor.operation(() => {
    // Replace in reverse order to preserve positions
    for (let i = _findMatches.length - 1; i >= 0; i--) {
      const m = _findMatches[i];
      editor.replaceRange(repl, m.from, m.to);
    }
  });
  toast(`Заменено: ${_findMatches.length}`, 'success', 1500);
  doFindAll(query);
});

$('findCloseBtn')?.addEventListener('click', closeFindBar);

// Ctrl+F / Cmd+F
document.addEventListener('keydown', e => {
  const key = e.key?.toLowerCase?.();
  if ((e.metaKey || e.ctrlKey) && (key === 'f' || key === 'h')) {
    const tag = document.activeElement?.tagName;
    // If email base panel open → toggle its search instead
    if (key === 'f' && !$('panel-emailbase')?.classList.contains('hidden')) {
      e.preventDefault();
      $('ebSearchToggleBtn')?.click();
      return;
    }
    // Don't intercept native browser find if focus is in a plain input
    if (tag === 'INPUT' || tag === 'SELECT') return;
    e.preventDefault();
    openFindBar(getFocusedCodeMirror(), { focusReplace: key === 'h' });
  }
  if (e.key === 'Escape') {
    if (!$('findBar')?.classList.contains('hidden')) { closeFindBar(); return; }
    if (!$('ebSearchWrap')?.classList.contains('hidden')) {
      $('ebSearchToggleBtn')?.click();
    }
  }
});

// ═══════════════════════════════════════════════════════════════
// EMAIL BASE SEARCH
// ═══════════════════════════════════════════════════════════════

// Toggle search bar in email base
$('ebSearchToggleBtn')?.addEventListener('click', () => {
  const wrap = $('ebSearchWrap');
  if (!wrap) return;
  const visible = !wrap.classList.contains('hidden');
  wrap.classList.toggle('hidden', visible);
  if (!visible) {
    $('ebSearchInput')?.focus();
  } else {
    // Clear search when closing
    if ($('ebSearchInput')) $('ebSearchInput').value = '';
    _ebSearchQuery = '';
    renderEbMailList(ebState.activeBrand);
  }
  $('ebSearchToggleBtn')?.classList.toggle('active', !visible);
});

$('ebSearchInput')?.addEventListener('input', e => {
  _ebSearchQuery = e.target.value.toLowerCase().trim();
  renderEbMailList(ebState.activeBrand);
});

$('ebSearchInput')?.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    $('ebSearchWrap')?.classList.add('hidden');
    $('ebSearchToggleBtn')?.classList.remove('active');
    e.target.value = ''; _ebSearchQuery = '';
    renderEbMailList(ebState.activeBrand);
  }
});

// ═══════════════════════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════════════════════

const RETKIT_BUILD = '2026-06-25p: pencil styles selected Pug node';
function init() {
  try { console.log('%c[RetKit] build ' + RETKIT_BUILD, 'color:#f70;font-weight:bold'); } catch {}
  setTheme(localStorage.getItem(LS_THEME) || 'dark');
  loadFromLocalStorage();
  initCodeMirror();
  // Apply wrap mode renderLine handler if restored from localStorage
  if (state.wrapMode) applyWrapRenderLine(cm);
  // Show decompile btn by default (HTML tab is active on start)
  switchEditorType('html');
  r.bottomBar.dataset.state = 'collapsed';
  r.aiDrawer.dataset.state  = 'collapsed';
  // A constructor handoff is authoritative: do not briefly restore the old
  // HTML/source tab from localStorage and let it race with the requested mail.
  const directMailHandoff = getDirectMailHandoff();
  if (directMailHandoff) state.namespaces = [];
  restoreUiFromState({ skipWorkspace: Boolean(directMailHandoff) });
  refreshAiStatus();
  setInterval(refreshAiStatus, 30_000);
  setupBlocksDragDrop();

  // Hard reset button
  $('hardResetBtn')?.addEventListener('click', () => {
    if (!confirm('Сбросить всё? Закроется письмо, очистятся файлы, локали и встроенные namespace. Продолжить?')) return;
    // FULL clear: every wb-* key (covers LS_THEME/LS_BRANDS/LS_WORKSPACE_SPLIT
    // etc. that the old version forgot). Also kill builtins for this session.
    const keysToKeep = new Set(['wb-theme']); // keep theme so dark/light persists
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith('wb-') && !keysToKeep.has(k)) {
        localStorage.removeItem(k);
      }
    }
    // Prevent _doLoadBuiltinNamespaces from re-adding builtins during this
    // session (it reads window._wbSuppressBuiltins).
    window._wbSuppressBuiltins = true;
    // Clear state
    state.srcCtx = null;
    state.files = [];
    state.activeFileId = null;
    state.namespaces = [];
    state.activeLocale = 'original';
    state.chatHistory = [];
    // Clear UI
    hideBlocksCarousel();
    r.blocksCarouselToggleBtn?.classList.add('hidden');
    r.compiledViewBanner?.classList.add('hidden');
    r.blocksShelf?.classList.add('hidden');
    r.srcFileTabs?.classList.add('hidden');
    if (cm) { _suppressSrcModified = true; cm.setValue(''); setTimeout(() => { _suppressSrcModified = false; }, 0); cm.setOption('readOnly', false); }
    // Clear file tabs
    if (r.fileTabs) r.fileTabs.querySelectorAll('.file-tab:not([data-file-id="__empty__"])').forEach(t => t.remove());
    // Clear locale bar
    renderLocalesBar();
    // Clear AI messages
    if (r.aiMessages) r.aiMessages.innerHTML = '';
    // Clear preview
    updatePreview();
    renderSrcFileTabs();
    updateTopbarSrcTab(null);
    toast('Рабочее пространство сброшено', 'success');
  });

  r.blocksCarouselClose?.addEventListener('click', () => {
    hideBlocksCarousel();
    r.blocksCarouselToggleBtn?.classList.remove('active');
  });

  // Fullscreen file picker toggle
  r.fsFilePickerBtn?.addEventListener('click', e => {
    e.stopPropagation();
    r.fsFilePickerDropdown?.classList.toggle('hidden');
  });
  document.addEventListener('click', e => {
    if (r.fsFilePickerWrap && !r.fsFilePickerWrap.contains(e.target)) {
      r.fsFilePickerDropdown?.classList.add('hidden');
    }
  });
  r.blocksCarouselToggleBtn?.addEventListener('click', () => {
    const isOpen = !r.blocksCarousel?.classList.contains('hidden');
    if (isOpen) {
      hideBlocksCarousel();
      r.blocksCarouselToggleBtn.classList.remove('active');
    } else {
      showBlocksCarousel();
      r.blocksCarouselToggleBtn.classList.add('active');
    }
  });
  console.log('%cRetKit Workbench v2.1 ready ✦', 'color:#2563eb;font-weight:700;font-size:14px');
}

document.addEventListener('DOMContentLoaded', init);
// Auto-open a mail passed from the constructor handoff: /workbench?brand=..&mail=..
document.addEventListener('DOMContentLoaded', () => {
  const handoff = getDirectMailHandoff();
  if (!handoff || typeof loadEmailFromBase !== 'function') return;
  // `init` is registered first, so CodeMirror is ready here.
  //
  // Из конструктора приходит менеджер, а не верстальщик: ему нужно поправить
  // тексты и плейсхолдеры в готовом письме. Поэтому открываем скомпилированный
  // HTML и сразу разрешаем правку — вкладка Pug остаётся рядом и открывается
  // кнопкой «← Вернуться к Pug» для тех, кому нужна вёрстка.
  // Рабочая копия могла исчезнуть с диска сервера (деплой/перезапуск):
  // сначала вернём её из снимка этой вкладки, потом откроем.
  const ready = handoff.brand === 'X_preview' && typeof window.__retkitRestoreWorkingCopy === 'function'
    ? window.__retkitRestoreWorkingCopy(handoff.mail, { quietIfPresent: true }).catch(() => false)
    : Promise.resolve(false);
  ready.then(() => loadEmailFromBase(handoff.brand, handoff.mail, null, { initialView: 'html', editHtml: true }))
    .catch(() => {});
});


// ─── Placeholders in Pug/HTML + AI translate/fix locale TXT ───────────
// Three operations wired into the locale-bar buttons:
//   ✱ aiPlaceholdersBtn  → /api/wb/placeholderize-source    (Pug → ${{ ns.block_NN }}$)
//                         → /api/wb/ai/placeholderize        (plain HTML fallback)
//   🌐 aiTranslateBtn     → /api/wb/ai/translate-locale-txt  (en TXT → target TXT)
//   🩹 aiFixLocaleBtn     → /api/wb/ai/fix-locale-txt        (broken TXT → fixed TXT)
(function setupAiLocaleButtons() {
  const tBtn = document.getElementById('aiTranslateBtn');
  const pBtn = document.getElementById('aiPlaceholdersBtn');
  let fBtn = document.getElementById('aiFixLocaleBtn');
  if (!pBtn) return;

  // Inject the third "fix locale" button if missing — keeps HTML changes minimal.
  if (tBtn && !fBtn) {
    fBtn = document.createElement('button');
    fBtn.id = 'aiFixLocaleBtn';
    fBtn.className = 'locale-add-manual-btn';
    fBtn.title = 'AI: починить текущую локаль (пары {{}}, @@, выровнять с reference)';
    fBtn.style.marginRight = '4px';
    fBtn.textContent = '🩹';
    pBtn.parentElement?.insertBefore(fBtn, pBtn.nextSibling);
  }

  const setBusy = (btn, original) => {
    btn._origText = original;
    btn.disabled = true;
    btn.textContent = '…';
  };
  const clearBusy = (btn) => {
    btn.disabled = false;
    btn.textContent = btn._origText;
  };

  function getActiveNs() {
    if (!Array.isArray(state.namespaces) || !state.namespaces.length) return null;
    // Prefer active id if state tracks it; fall back to first.
    const id = state.activeNamespaceId || state.activeNs;
    return state.namespaces.find(n => n.id === id) || state.namespaces[0];
  }

  function rawTxtFor(ns, code) {
    if (!ns) return '';
    if (ns.localeRaw && typeof ns.localeRaw[code] === 'string' && ns.localeRaw[code].trim()) {
      return ns.localeRaw[code];
    }
    const blocks = ns.locales?.[code];
    if (Array.isArray(blocks) && blocks.length) return serializeTxt(blocks);
    return '';
  }

  // ── Placeholderize editable Pug source (or a standalone HTML file) ──────
  pBtn.addEventListener('click', async () => {
    if (!cm) { toast('Редактор не готов', 'warning'); return; }
    let ctx = state.srcCtx;
    if (ctx) {
      // The action always owns Pug. If the user is looking at linked/detached
      // HTML or Stylus, return to the primary Pug first instead of mutating a
      // compiled document by accident.
      const currentExt = ctx.activeFile?.split('.').pop()?.toLowerCase();
      if (ctx.viewingCompiledHtml || !['pug', 'jade'].includes(currentExt)) {
        const pugFile = ctx.files?.find(file => /templates\/blocks\/header\.(?:pug|jade)$/.test(file.path))?.path
          || ctx.files?.find(file => file.ext === 'pug' || file.ext === 'jade')?.path;
        if (!pugFile) { toast('В этом письме нет Pug/Jade-исходника', 'warning'); return; }
        if (ctx.viewingCompiledHtml && !confirmDiscardHtmlDraft()) return;
        await loadSourceFile(pugFile, { force: true });
        ctx = state.srcCtx;
      }
    }
    const editorSource = cm.getValue();
    if (!editorSource.trim()) { toast('Редактор пуст', 'warning'); return; }
    const ns = getActiveNs();
    if (!ns) { toast('Сначала загрузите namespace с локалями', 'warning'); return; }
    const refLocale = (rawTxtFor(ns, 'en') ? 'en' : Object.keys(ns.locales || {})[0]);
    const refTxt = rawTxtFor(ns, refLocale);
    if (!refTxt) { toast('Нет reference TXT в этом namespace', 'warning'); return; }
    const sourceMode = Boolean(ctx && !ctx.viewingCompiledHtml && /\.(?:pug|jade)$/i.test(ctx.activeFile || ''));
    setBusy(pBtn, '✱ Плейсхолдеры');
    // Без ИИ. Pug: сначала ищем тексты TXT в исходнике дословно; если нашлись
    // не все — расставляем по порядку (N-й текст письма ← N-й блок TXT).
    // HTML — сразу по порядку. Счёт не сошёлся — отказ и уведомление.
    const applyResult = (nextSource, count, label) => {
      pushUndoSnapshot('Плейсхолдеры по ' + String(refLocale || '').toUpperCase());
      _suppressSrcModified = true;
      cm.operation(() => {
        const lastLine = cm.lastLine();
        const lastCh = cm.getLine(lastLine)?.length ?? 0;
        cm.replaceRange(nextSource, { line: 0, ch: 0 }, { line: lastLine, ch: lastCh });
      });
      setTimeout(() => { _suppressSrcModified = false; }, 0);
      if (sourceMode && ctx) {
        // The user has confirmed this bulk edit, so do not show the separate
        // first-keystroke backup dialog over it. Keep normal undo/autosave.
        _backupOffered = true;
        markSourceModified(ctx);
        renderSrcFileTabs();
      }
      updatePreview();
      updateEditorStats();
      toast(`✓ ${count} плейсхолдеров ${label}`, 'success', 3200);
    };
    try {
      if (sourceMode) {
        const res = await fetch('/api/wb/placeholderize-source', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pug: editorSource, refLocaleTxt: refTxt, namespace: ns.name }),
        });
        const json = await res.json();
        if (res.status === 404) throw new Error('Сервер не подхватил новый редактор исходников. Перезапусти студию и попробуй снова.');
        if (!res.ok || !json.ok) throw new Error(json.error || `HTTP ${res.status}`);
        const total = Number(json.total ?? parseTxt(refTxt).length);
        if (json.anchors && json.anchors === total) {
          if (!confirm(`В Pug найдены все ${total} текстов TXT дословно.\n\nПрименить к Pug-исходнику?`)) { toast('Плейсхолдеры не применены', 'info'); return; }
          applyResult(json.pug, json.anchors, 'применено к Pug (совпадение текстов)');
          return;
        }
      }
      const res = await fetch('/api/wb/placeholderize-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: editorSource, kind: sourceMode ? 'pug' : 'html', refLocaleTxt: refTxt, namespace: ns.name }),
      });
      const json = await res.json();
      if (res.status === 404) throw new Error('Сервер не подхватил расстановку по порядку. Перезапусти студию и попробуй снова.');
      if (json.refused) {
        const extra = (json.extra || []).length ? `\nЛишнее: «${json.extra.join('», «')}»` : '';
        notifyPlaceholderRefusal(json.error + extra);
        return;
      }
      if (!res.ok || !json.ok) throw new Error(json.error || `HTTP ${res.status}`);
      const preview = (json.pairs || []).slice(0, 6)
        .map((pair) => `«${String(pair.text).slice(0, 40)}» → ${pair.token.replace(/^\$\{\{\s*|\s*\}\}\$$/g, '')}`).join('\n');
      const more = (json.pairs || []).length > 6 ? `\n… и ещё ${(json.pairs || []).length - 6}` : '';
      const already = json.alreadyPlaced ? `Уже стояло: ${json.alreadyPlaced}.\n` : '';
      if (!confirm(`По порядку: ${json.placed} текстов письма ← ${json.placed} блоков ${String(refLocale).toUpperCase()}-TXT.\n${already}\n${preview}${more}\n\nПрименить к ${sourceMode ? 'Pug-исходнику' : 'HTML'}?`)) {
        toast('Плейсхолдеры не применены', 'info');
        return;
      }
      applyResult(json.source, json.placed, `расставлено по порядку в ${sourceMode ? 'Pug' : 'HTML'}`);
    } catch (err) {
      toast(`Не удалось расставить плейсхолдеры: ${err.message}`, 'error');
    } finally {
      clearBusy(pBtn);
    }
  });

  // Отказ расставлять — громко: тост в студии и системное уведомление
  // (если браузер разрешил), чтобы не пропустить, переключившись в другое окно.
  function notifyPlaceholderRefusal(message) {
    toast(`✋ ${message}`, 'error', 9000);
    try {
      const Notify = window.Notification;
      if (!Notify) return;
      const show = () => new Notify('Плейсхолдеры не расставлены', { body: message, tag: 'retkit-placeholders' });
      if (Notify.permission === 'granted') show();
      else if (Notify.permission !== 'denied') Notify.requestPermission().then((p) => { if (p === 'granted') show(); });
    } catch { /* уведомления недоступны — тоста достаточно */ }
  }

  // ── Translate active locale's TXT from EN (or chosen src) ───────────────
  tBtn?.addEventListener('click', async () => {
    const target = (state.activeLocale || '').trim();
    if (!target || target === 'original') {
      toast('Сначала переключитесь на конкретную локаль (ar, ur, ru, ...)', 'warning'); return;
    }
    const ns = getActiveNs();
    if (!ns) { toast('Сначала загрузите namespace с локалями', 'warning'); return; }
    const from = prompt(`Перевести из какой локали → ${target}? (по умолчанию en)`, 'en');
    if (!from) return;
    const srcTxt = rawTxtFor(ns, from);
    if (!srcTxt) { toast(`В этом namespace нет локали ${from}`, 'warning'); return; }
    setBusy(tBtn, '🌐');
    try {
      const res = await fetch('/api/wb/ai/translate-locale-txt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ srcTxt, fromLang: from, toLang: target }),
      });
      const json = await res.json();
      if (res.status === 404) throw new Error('Сервер не подхватил новые AI-endpoints. Перезапусти `npm start` и попробуй снова.');
      if (!res.ok || !json.ok) throw new Error(json.error || `HTTP ${res.status}`);
      setLocaleRawContent(ns, target, json.translatedTxt);
      renderLocalesBar();
      activateLocale(target);
      const skipped = json.skipped?.length ? ` (пропущено ${json.skipped.length})` : '';
      toast(`✓ Перевод ${from}→${target}: ${json.blocks.length} блоков${skipped}`, 'success', 3000);
    } catch (err) {
      toast(`AI translate failed: ${err.message}`, 'error');
    } finally {
      clearBusy(tBtn);
    }
  });

  // ── Fix the active locale TXT — with dry-run preview + rollback ─────────
  fBtn?.addEventListener('click', async () => {
    const code = (state.activeLocale || '').trim();
    if (!code || code === 'original') {
      toast('Сначала переключитесь на конкретную локаль', 'warning'); return;
    }
    const ns = getActiveNs();
    if (!ns) { toast('Нет namespace', 'warning'); return; }
    const txt = rawTxtFor(ns, code);
    if (!txt) { toast(`Нет содержимого для локали ${code}`, 'warning'); return; }
    const refCode = code === 'en' ? null : (rawTxtFor(ns, 'en') ? 'en' : null);
    const refTxt = refCode ? rawTxtFor(ns, refCode) : '';
    setBusy(fBtn, '🩹');
    try {
      const res = await fetch('/api/wb/ai/fix-locale-txt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ txt, refTxt, language: code }),
      });
      const json = await res.json();
      if (res.status === 404) throw new Error('Сервер не подхватил новые AI-endpoints. Перезапусти `npm start` и попробуй снова.');
      if (!res.ok || !json.ok) throw new Error(json.error || `HTTP ${res.status}`);
      const beforeBlocks = parseTxt(txt) || [];
      const afterBlocks = json.blocks || [];
      // Show structured diff preview + Apply/Cancel.
      const apply = await showLocaleFixDiffPreview({
        code,
        nsName: ns.name,
        before: beforeBlocks,
        after: afterBlocks,
      });
      if (!apply) { toast('Исправление не применено', 'info'); return; }
      // Save snapshot before mutating so user can rollback.
      _lastLocaleFixSnapshot = { nsId: ns.id, code, prevRawTxt: txt, ts: Date.now() };
      setLocaleRawContent(ns, code, json.fixedTxt);
      renderLocalesBar();
      activateLocale(code);
      // Show toast with Rollback button.
      toastWithAction(
        `✓ Локаль ${code} исправлена: было ${beforeBlocks.length} → стало ${afterBlocks.length} блоков`,
        'Откатить',
        () => rollbackLastLocaleFix(),
        'success',
        8000
      );
    } catch (err) {
      toast(`AI fix-locale failed: ${err.message}`, 'error');
    } finally {
      clearBusy(fBtn);
    }
  });
})();


// ─── AI preset chips → autosubmit ────────────────────────────────
(function setupAiPresets() {
  const PRESETS = {
    'placeholderize':    'Расставь плейсхолдеры в открытом Pug-исходнике по EN-локали (по порядку blockов).',
  };
  const root = document.getElementById('aiPresets');
  if (!root || !r.aiInput || !r.aiSendBtn) return;
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('.ai-preset');
    if (!btn) return;
    const key = btn.dataset.preset;
    const text = PRESETS[key];
    if (!text) return;
    r.aiInput.value = text;
    r.aiInput.dispatchEvent(new Event('input', { bubbles: true }));
    r.aiSendBtn.click();
  });
})();


// ─── Inline inspector (preview-side editor) ────────────────────────────────
let _inspectorPanel = null;
let _inspectorTarget = null; // { outerHtml, ... } — last clicked element snapshot
let _inspectorChain = [];     // ancestor chain [clicked, parent, ...] for depth navigation
let _inspectorDepth = 0;      // index into _inspectorChain currently shown

function ensureInspectorPanel() {
  if (_inspectorPanel) return _inspectorPanel;
  const panel = document.createElement('div');
  panel.id = 'inlineInspector';
  panel.className = 'inline-inspector hidden';
  panel.innerHTML = `
    <div class="inspector-header">
      <span class="inspector-title">Инспектор</span>
      <span class="inspector-depth" id="inspectorDepth">
        <button class="inspector-depth-btn" id="inspectorDepthUp" type="button" title="Наружу — к родительскому блоку">⬆</button>
        <span class="inspector-depth-label" id="inspectorDepthLabel"></span>
        <button class="inspector-depth-btn" id="inspectorDepthDown" type="button" title="Внутрь — к вложенному блоку">⬇</button>
      </span>
      <button class="inspector-collapse" type="button" title="Свернуть / развернуть">▁</button>
      <button class="inspector-close" type="button" title="Закрыть">✕</button>
    </div>
    <div class="inspector-body" id="inspectorBody"></div>
    <div class="inspector-footer">
      <button class="inspector-apply" type="button">Применить</button>
      <button class="inspector-cancel" type="button">Отмена</button>
    </div>
  `;
  document.body.appendChild(panel);
  panel.querySelector('.inspector-close').addEventListener('click', closeInspector);
  panel.querySelector('.inspector-cancel').addEventListener('click', closeInspector);
  panel.querySelector('.inspector-apply').addEventListener('click', applyInspectorChanges);
  panel.querySelector('#inspectorDepthUp').addEventListener('click', () => stepInspectorDepth(1));
  panel.querySelector('#inspectorDepthDown').addEventListener('click', () => stepInspectorDepth(-1));
  panel.querySelector('.inspector-collapse').addEventListener('click', () => {
    panel.classList.toggle('collapsed');
  });
  // Draggable by its header — move anywhere on screen.
  (function makeDraggable() {
    const head = panel.querySelector('.inspector-header');
    let sx = 0, sy = 0, ox = 0, oy = 0, dragging = false;
    const onMove = (e) => {
      if (!dragging) return;
      panel.style.left = (ox + e.clientX - sx) + 'px';
      panel.style.top  = Math.max(8, oy + e.clientY - sy) + 'px';
      panel.style.right = 'auto';
    };
    const onUp = () => { dragging = false; document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); document.body.style.userSelect = ''; };
    head.addEventListener('mousedown', (e) => {
      if (e.target.closest('button')) return;        // buttons still clickable
      const r = panel.getBoundingClientRect();
      ox = r.left; oy = r.top; sx = e.clientX; sy = e.clientY; dragging = true;
      document.body.style.userSelect = 'none';
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });
  })();
  _inspectorPanel = panel;
  return panel;
}

function closeInspector() {
  _inspectorTarget = null;
  if (_inspectorPanel) _inspectorPanel.classList.add('hidden');
  try { r.previewFrame?.contentWindow?.postMessage({ type: 'retkit-clear-highlight' }, '*'); } catch {}
}

function stepInspectorDepth(delta) {
  if (!_inspectorChain.length) return;
  const next = _inspectorDepth + delta;
  if (next < 0 || next >= _inspectorChain.length) return;
  _inspectorDepth = next;
  openInspector(_inspectorChain[_inspectorDepth], { keepChain: true });
}

function updateInspectorDepthUI() {
  if (!_inspectorPanel) return;
  const wrap = _inspectorPanel.querySelector('#inspectorDepth');
  const label = _inspectorPanel.querySelector('#inspectorDepthLabel');
  const up = _inspectorPanel.querySelector('#inspectorDepthUp');
  const down = _inspectorPanel.querySelector('#inspectorDepthDown');
  if (!wrap) return;
  // Always show the depth controls so "select the parent" is discoverable.
  wrap.style.display = '';
  const cur = _inspectorChain[_inspectorDepth] || {};
  const multi = _inspectorChain.length > 1;
  label.textContent = multi
    ? `<${cur.tag || '?'}> ${_inspectorDepth + 1}/${_inspectorChain.length}`
    : `<${cur.tag || '?'}>`;
  up.disabled = _inspectorDepth >= _inspectorChain.length - 1;   // ⬆ = toward parent (outer)
  down.disabled = _inspectorDepth <= 0;                          // ⬇ = toward clicked (inner)
}

function openInspector(payload, opts = {}) {
  const panel = ensureInspectorPanel();
  if (!opts.keepChain) {
    _inspectorChain = Array.isArray(payload.chain) && payload.chain.length ? payload.chain : [payload];
    _inspectorDepth = 0;
    payload = _inspectorChain[0];
  }
  _inspectorTarget = payload;
  const body = panel.querySelector('#inspectorBody');
  const c = payload.computed || {};
  const isImg = payload.tag === 'img';
  body.innerHTML = `
    ${isImg ? '' : `
    <label class="ins-row"><span>Текст</span>
      <textarea data-field="text" rows="2">${escapeHtml(payload.text || '')}</textarea>
    </label>`}
    ${isImg ? `
    <label class="ins-row"><span>Image src</span>
      <input data-field="src" type="text" value="${escapeHtml(payload.src || '')}" />
    </label>
    <label class="ins-row"><span>Alt text</span>
      <input data-field="alt" type="text" value="${escapeHtml(payload.alt || '')}" />
    </label>` : ''}
    ${payload.tag === 'a' ? `
    <label class="ins-row"><span>Ссылка (href)</span>
      <input data-field="href" type="text" value="${escapeHtml(payload.href || '')}" placeholder="https://… или {{embedded.domain}}" />
    </label>` : ''}
    <label class="ins-row"><span>Цвет текста</span>
      <span class="ins-color">
        <input data-sync="color" type="color" value="${rgbToHex(c.color) || '#000000'}" />
        <input data-field="color" type="text" class="ins-hex" maxlength="7" value="${rgbToHexOrEmpty(c.color)}" placeholder="#000000" />
      </span>
    </label>
    <label class="ins-row"><span>Фон</span>
      <span class="ins-color">
        <input data-sync="backgroundColor" type="color" value="${rgbToHex(c.backgroundColor) || '#ffffff'}" />
        <input data-field="backgroundColor" type="text" class="ins-hex" maxlength="7" value="${rgbToHexOrEmpty(c.backgroundColor)}" placeholder="прозрачный" />
      </span>
    </label>
    <label class="ins-row"><span>Фоновая картинка (URL)</span>
      <input data-field="backgroundImage" type="text" value="${escapeHtml(bgImageUrl(c.backgroundImage) || payload.bgAttr || '')}" placeholder="https://…/bg.png (пусто — убрать фон)" />
    </label>
    <label class="ins-row"><span>Размер шрифта (px)</span>
      <input data-field="fontSize" type="number" min="8" max="80" value="${parseInt(c.fontSize) || 14}" />
    </label>
    <label class="ins-row"><span>Высота строки</span>
      <input data-field="lineHeight" type="text" value="${escapeHtml(c.lineHeight && c.lineHeight !== 'normal' ? c.lineHeight : '')}" placeholder="28px или 1.5" />
    </label>
    <label class="ins-row"><span>Жирность</span>
      <select data-field="fontWeight">
        <option value="">—</option>
        <option value="400" ${c.fontWeight==='400'?'selected':''}>Regular</option>
        <option value="500" ${c.fontWeight==='500'?'selected':''}>Medium</option>
        <option value="700" ${c.fontWeight==='700'?'selected':''}>Bold</option>
      </select>
    </label>
    <label class="ins-row"><span>Выравнивание</span>
      <select data-field="textAlign">
        <option value="">—</option>
        <option value="left"   ${c.textAlign==='left'?'selected':''}>Left</option>
        <option value="center" ${c.textAlign==='center'?'selected':''}>Center</option>
        <option value="right"  ${c.textAlign==='right'?'selected':''}>Right</option>
      </select>
    </label>
    <label class="ins-row"><span>Паддинг</span>
      <input data-field="padding" type="text" value="${escapeHtml(c.padding || '')}" placeholder="10px 20px" />
    </label>
    <label class="ins-row"><span>Border-radius</span>
      <input data-field="borderRadius" type="text" value="${escapeHtml(c.borderRadius || '')}" placeholder="4px" />
    </label>
    <label class="ins-row"><span>Граница (border)</span>
      <input data-field="border" type="text" value="${escapeHtml(c.border || '')}" placeholder="1px solid #d9d9db" />
    </label>
  `;
  // Sync each colour picker with its hex text twin (hex is the data-field).
  body.querySelectorAll('[data-sync]').forEach(picker => {
    const key = picker.getAttribute('data-sync');
    const hex = body.querySelector(`[data-field="${key}"]`);
    if (!hex) return;
    picker.addEventListener('input', () => { hex.value = picker.value; });
    hex.addEventListener('input', () => { if (/^#[0-9a-fA-F]{6}$/.test(hex.value)) picker.value = hex.value; });
  });
  panel.classList.remove('hidden');
  updateInspectorDepthUI();
  try { r.previewFrame?.contentWindow?.postMessage({ type: 'retkit-highlight', depth: _inspectorDepth }, '*'); } catch {}
  // Position: top-right of preview pane.
  const rect = (r.previewFrameWrap || document.body).getBoundingClientRect();
  panel.style.top = `${Math.max(20, rect.top + 12)}px`;
  panel.style.left = `${Math.max(20, rect.right - panel.offsetWidth - 12)}px`;
}

function bgImageUrl(v) {
  const s = String(v || '');
  if (!s || s === 'none') return '';
  const m = s.match(/url\((["']?)(.*?)\1\)/);
  return m ? m[2] : '';
}
function rgbToHexOrEmpty(rgb) {
  // Transparent / no colour → empty (so the inspector shows blank, not #000000).
  const v = String(rgb || '').trim().toLowerCase();
  if (!v || v === 'transparent') return '';
  const m = v.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([0-9.]+))?\)/);
  if (m && m[4] !== undefined && parseFloat(m[4]) === 0) return ''; // alpha 0
  return rgbToHex(rgb);
}
function rgbToHex(rgb) {
  if (!rgb) return '#000000';
  const m = String(rgb).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!m) return '#000000';
  const toHex = (n) => Number(n).toString(16).padStart(2, '0');
  return '#' + toHex(m[1]) + toHex(m[2]) + toHex(m[3]);
}

// ─── Pug-aware pencil: edit Pug-source emails via the placeholder token ──────
// Bridge: the token ${{ ns.block_NN }}$ exists literally in BOTH the Pug source
// and the rendered HTML, so we locate the Pug line by the token. Styles → an
// inline (style="…") on that line; text → the active locale's block.
function mergeStyleDecls(existing, incoming) {
  const map = new Map();
  const parse = (str) => String(str || '').split(';').forEach(d => {
    const i = d.indexOf(':'); if (i < 0) return;
    const k = d.slice(0, i).trim().toLowerCase(); const v = d.slice(i + 1).trim();
    if (k && v) map.set(k, v);
  });
  parse(existing); parse(incoming);
  return Array.from(map, ([k, v]) => k + ': ' + v).join('; ');
}

function injectInlinePugStyle(pug, token, styleStr) {
  if (!pug || !token || !styleStr) return { error: 'missing args' };
  const lines = String(pug).split('\n');
  const hits = [];
  lines.forEach((ln, i) => { if (ln.indexOf(token) !== -1) hits.push(i); });
  if (hits.length === 0) return { error: 'плейсхолдер не найден в коде' };
  if (hits.length > 1) return { error: 'плейсхолдер встречается ' + hits.length + ' раз — неоднозначно' };
  return injectInlinePugStyleAtLine(lines, hits[0], styleStr);
}

function injectInlinePugStyleAtLine(linesOrPug, lineIndex, styleStr) {
  if (!styleStr) return { error: 'empty style' };
  const lines = Array.isArray(linesOrPug) ? [...linesOrPug] : String(linesOrPug || '').split('\n');
  const i = Number(lineIndex);
  if (!Number.isInteger(i) || i < 0 || i >= lines.length) return { error: 'неверная строка Pug' };
  const line = lines[i];
  const m = /^(\s*)([A-Za-z][\w-]*(?:[.#][\w-]+)*|[.#][\w-]+(?:[.#][\w-]+)*)(\((?:[^()]|\([^()]*\))*\))?(.*)$/.exec(line);
  if (!m) return { error: 'не разобрал Pug-селектор строки' };
  const [, indent, selector, attrs, rest] = m;
  let newLine;
  if (attrs) {
    const inner = attrs.slice(1, -1);
    if (/\bstyle\s*=/.test(inner)) {
      const merged = inner.replace(/\bstyle\s*=\s*(["'])([\s\S]*?)\1/, (mm, q, body) =>
        'style=' + q + mergeStyleDecls(body, styleStr) + q);
      newLine = indent + selector + '(' + merged + ')' + rest;
    } else {
      newLine = indent + selector + '(' + inner.trim() + ' style="' + styleStr + '")' + rest;
    }
  } else {
    newLine = indent + selector + '(style="' + styleStr + '")' + rest;
  }
  lines[i] = newLine;
  return { pug: lines.join('\n'), line: i };
}

function parsePugSelectorLine(line) {
  const m = /^(\s*)([A-Za-z][\w-]*(?:[.#][\w-]+)*|[.#][\w-]+(?:[.#][\w-]+)*)(\((?:[^()]|\([^()]*\))*\))?(.*)$/.exec(String(line || ''));
  if (!m) return null;
  const selector = m[2] || '';
  const tagM = selector.match(/^[A-Za-z][\w-]*/);
  const tag = (tagM ? tagM[0] : 'div').toLowerCase();
  const classes = new Set();
  selector.replace(/\.([\w-]+)/g, (_m, cls) => { classes.add(cls); return _m; });
  const attrs = m[3] ? m[3].slice(1, -1) : '';
  attrs.replace(/\bclass\s*=\s*(["'])([\s\S]*?)\1/g, (_m, _q, body) => {
    body.split(/\s+/).filter(Boolean).forEach(cls => classes.add(cls));
    return _m;
  });
  return { tag, classes };
}

function targetClassesFromOuterHtml(target) {
  const open = String(target?.outerHtml || '').match(/^<[a-z][\w:-]*\b[^>]*>/i)?.[0] || '';
  const cls = open.match(/\bclass\s*=\s*(["'])([\s\S]*?)\1/i)?.[2] || '';
  return cls.split(/\s+/).map(x => x.trim()).filter(Boolean);
}

function findUniquePugLineForTarget(pug, target) {
  const tag = String(target?.tag || '').toLowerCase();
  const classes = targetClassesFromOuterHtml(target);
  if (!tag || !classes.length) return null;
  const lines = String(pug || '').split('\n');
  const hits = [];
  lines.forEach((line, i) => {
    const parsed = parsePugSelectorLine(line);
    if (!parsed || parsed.tag !== tag) return;
    if (classes.every(cls => parsed.classes.has(cls))) hits.push(i);
  });
  return hits.length === 1 ? { line: hits[0], lines } : null;
}

function buildStyleStringFromEdits(edits, c = {}) {
  const parts = [];
  if (edits.color && rgbToHex(c.color) !== edits.color) parts.push('color: ' + edits.color);
  if (edits.backgroundColor && rgbToHex(c.backgroundColor) !== edits.backgroundColor) parts.push('background-color: ' + edits.backgroundColor);
  if (edits.fontSize && String(parseInt(edits.fontSize)) !== String(parseInt(c.fontSize))) parts.push('font-size: ' + parseInt(edits.fontSize) + 'px');
  if (edits.fontWeight && String(edits.fontWeight) !== String(c.fontWeight || '')) parts.push('font-weight: ' + edits.fontWeight);
  if (edits.textAlign && String(edits.textAlign).toLowerCase() !== String(c.textAlign || '').toLowerCase()) parts.push('text-align: ' + edits.textAlign);
  if (edits.padding && String(edits.padding).trim() !== String(c.padding || '').trim()) parts.push('padding: ' + edits.padding);
  if (edits.borderRadius && String(edits.borderRadius).trim() !== String(c.borderRadius || '').trim()) parts.push('border-radius: ' + edits.borderRadius);
  if (edits.border !== undefined && String(edits.border).trim() !== String(c.border || '').trim()) parts.push(String(edits.border).trim() ? 'border: ' + String(edits.border).trim() : 'border: none');
  if (edits.lineHeight && String(edits.lineHeight).trim() !== String(c.lineHeight || '').trim()) parts.push('line-height: ' + String(edits.lineHeight).trim());
  if (edits.backgroundImage !== undefined && edits.backgroundImage.trim() && edits.backgroundImage.trim() !== bgImageUrl(c.backgroundImage)) {
    const u = edits.backgroundImage.trim().replace(/'/g, "%27");
    parts.push("background-image: url('" + u + "')");
    parts.push("background-position: center");
    parts.push("background-repeat: no-repeat");
    parts.push("background-size: cover");
  }
  return parts.join('; ');
}

function applyInspectorChangesPug(edits) {
  const target = _inspectorTarget || {};
  let code = cm.getValue();
  let did = false;

  // HREF edit (links) — works without a placeholder token. The href value is
  // identical in Pug source and rendered HTML (platform vars stay literal), so
  // we locate the link by its current href and swap it.
  if (typeof edits.href === 'string' && target.href != null && edits.href !== target.href) {
    const oldH = String(target.href);
    let swapped = false;
    for (const q of ['"', "'"]) {
      const needle = 'href=' + q + oldH + q;
      if (code.split(needle).length === 2) {
        code = code.replace(needle, 'href=' + q + edits.href + q);
        swapped = true; break;
      }
    }
    if (swapped) { cm.setValue(code); try { updatePreview(); } catch {} toast('Ссылка обновлена', 'success', 1500); did = true; }
    else toast('Ссылку не нашёл однозначно в Pug (0 или >1 совпадений) — поправь в коде вручную.', 'warning', 5000);
  }

  const probe = stripPreviewArtifacts(target.outerHtml || '') + ' ' + (target.text || '');
  const tokM = /\$\{\{\s*([\w.\-]+)\.block_(\d+)\s*\}\}\$/.exec(probe);
  if (!tokM) {
    if (!did) toast('На Pug/Stylus стиль/текст правится по блокам с плейсхолдером ${{…}}$. Кликни по тексту блока.', 'info', 6000);
    return closeInspector();
  }
  const token = tokM[0];
  const nsName = tokM[1];
  const blockN = Number(tokM[2]);

  // STYLE → inline (style="…") on the token's Pug line.
  const styleStr = buildStyleStringFromEdits(edits, target.computed || {});
  if (styleStr) {
    // For containers (<td>/<table>/<div> with child placeholders), the first
    // token belongs to a child line. Prefer the selected element's own Pug
    // selector by tag+class, and fall back to token anchoring only when the
    // selector is not unique.
    const ownLine = findUniquePugLineForTarget(code, target);
    const res = ownLine
      ? injectInlinePugStyleAtLine(ownLine.lines, ownLine.line, styleStr)
      : injectInlinePugStyle(code, token, styleStr);
    if (res.error) { toast('Стиль: ' + res.error, 'warning', 5000); }
    else {
      cm.setValue(res.pug);
      try { cm.refresh(); } catch {}
      try { updatePreview(); } catch {}
      toast('✓ Стиль применён к Pug', 'success', 1500);
      did = true;
    }
  }

  // TEXT → active locale's block (text is a placeholder; real text lives in locales).
  if (target.tag !== 'img' && typeof edits.text === 'string' && edits.text.indexOf('${{') === -1) {
    const code0 = state.activeLocale;
    if (code0 && code0 !== 'original') {
      const ns = state.namespaces.find(n => n.name === nsName);
      if (ns && Array.isArray(ns.locales[code0]) && blockN < ns.locales[code0].length) {
        if (ns.locales[code0][blockN] !== edits.text) {
          ns.locales[code0][blockN] = edits.text;
          try { setLocaleRawContent(ns, code0, serializeTxt(ns.locales[code0])); } catch {}
          try { renderLocalesBar(); } catch {}
          try { saveToLocalStorage(); } catch {}
          try { activateLocale(code0); } catch {}
          toast('Текст блока ' + blockN + ' обновлён в локали ' + code0.toUpperCase(), 'success', 2500);
          did = true;
        }
      }
    } else if (edits.text.trim()) {
      toast('Текст блока — это плейсхолдер. Переключись на локаль (EN/AR/…), чтобы изменить сам текст.', 'info', 5000);
    }
  }

  if (!did) toast('Нет изменений для применения', 'info', 2000);
  closeInspector();
}

function buildPatchedOuterHtml(target, edits) {
  // Start from outerHtml; mutate the opening tag's style/attrs and (for non-img) the inner text.
  let out = String(target.outerHtml || '');

  // Replace inner text — ONLY for text-leaf elements. If the element contains
  // child tags (a container like <td>/<div> with image+title+text+button), do
  // NOT flatten its inner HTML into text — that destroys the block.
  const textChanged = typeof edits.text === 'string' && edits.text !== String(target.text || '');
  if (target.tag !== 'img' && textChanged) {
    out = out.replace(/^(<[a-z][^>]*>)([\s\S]*)(<\/[a-z]+>)$/i, (_m, open, inner, close) => {
      if (/<[a-z]/i.test(inner)) return `${open}${inner}${close}`;   // has child tags → keep inner intact
      return `${open}${edits.text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}${close}`;
    });
  }
  // For images: replace src/alt
  if (target.tag === 'img') {
    if (typeof edits.src === 'string') out = out.replace(/\bsrc\s*=\s*("|')[^"']*\1/i, `src="${edits.src.replace(/"/g, '&quot;')}"`);
    if (typeof edits.alt === 'string') {
      if (/\balt\s*=/i.test(out)) out = out.replace(/\balt\s*=\s*("|')[^"']*\1/i, `alt="${edits.alt.replace(/"/g, '&quot;')}"`);
      else out = out.replace(/^<img\b/i, `<img alt="${edits.alt.replace(/"/g, '&quot;')}"`);
    }
  }
  // For links: replace the opening tag's href.
  if (typeof edits.href === 'string' && edits.href !== '' && target.href != null) {
    if (/\bhref\s*=/i.test(out)) out = out.replace(/\bhref\s*=\s*("|')[^"']*\1/i, `href="${edits.href.replace(/"/g, '&quot;')}"`);
  }
  // Build a style declarations block from edits (only those that were set).
  const styleParts = [];
  const fields = ['color','backgroundColor','fontSize','fontWeight','textAlign','padding','borderRadius','border','lineHeight'];
  const cssNames = { backgroundColor:'background-color', fontSize:'font-size', fontWeight:'font-weight', textAlign:'text-align', borderRadius:'border-radius', backgroundImage:'background-image', lineHeight:'line-height' };
  for (const f of fields) {
    let v = edits[f];
    if (v === undefined || v === '' || v == null) continue;
    if (f === 'fontSize' && typeof v !== 'string') v = `${parseInt(v)}px`;
    styleParts.push(`${cssNames[f] || f}: ${v}`);
  }
  if (edits.backgroundImage !== undefined && String(edits.backgroundImage).trim() && String(edits.backgroundImage).trim() !== bgImageUrl(target.computed && target.computed.backgroundImage)) {
    const u = String(edits.backgroundImage).trim().replace(/'/g, '%27');
    styleParts.push("background-image: url('" + u + "')");
    styleParts.push('background-position: center');
    styleParts.push('background-repeat: no-repeat');
    styleParts.push('background-size: cover');
  }
  if (styleParts.length) {
    out = out.replace(/^<([a-z][\w:-]*)\b([^>]*)>/i, (_m, tag, attrs) => {
      if (/\bstyle\s*=/i.test(attrs)) {
        return `<${tag}${attrs.replace(/\bstyle\s*=\s*(["'])([\s\S]*?)\1/i,
          (_full, q, body) => `style=${q}${body.replace(/\s*;\s*$/, '')}; ${styleParts.join('; ')};${q}`)}>`;
      }
      return `<${tag}${attrs} style="${styleParts.join('; ')};">`;
    });
  }
  return out;
}

// Robust HTML edit: locate the element by tag + exact class value (survives the
// browser re-serialising attributes differently from the source) and patch ONLY
// its style/href attribute in-place — no whole-fragment replace, no text touch.
function patchHtmlElementInPlace(code, target, edits) {
  const clean = stripPreviewArtifacts(target.outerHtml || '');
  const oldOpen = (clean.match(/^<[a-z][\w:-]*\b[^>]*>/i) || [])[0];
  if (!oldOpen) return null;
  const tagName = (oldOpen.match(/^<([a-z][\w:-]*)/i) || [])[1];
  const clsM = oldOpen.match(/\bclass\s*=\s*(["'])([\s\S]*?)\1/i);
  if (!clsM) return null;                                   // need a class to locate reliably
  const cls = clsM[2];
  const escRe = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('<' + tagName + '\\b[^>]*\\bclass\\s*=\\s*(["\'])' + escRe(cls) + '\\1[^>]*>', 'gi');
  const ms = [...code.matchAll(re)];
  if (ms.length !== 1) return null;                          // ambiguous / none → caller falls back
  const at = ms[0].index;
  let openTag = ms[0][0];
  let patched = openTag;
  const styleStr = buildStyleStringFromEdits(edits, target.computed || {});
  if (styleStr) {
    if (/\bstyle\s*=/i.test(patched)) {
      patched = patched.replace(/\bstyle\s*=\s*(["'])([\s\S]*?)\1/i, (m, q, b) => 'style=' + q + mergeStyleDecls(b, styleStr) + q);
    } else {
      patched = patched.replace(/\s*>$/, ' style="' + styleStr + '">');
    }
  }
  if (typeof edits.href === 'string' && edits.href !== '' && target.href != null && /\bhref\s*=/i.test(patched)) {
    patched = patched.replace(/\bhref\s*=\s*(["'])[\s\S]*?\1/i, 'href="' + edits.href.replace(/"/g, '&quot;') + '"');
  }
  if (patched === openTag) return null;
  return { at, openTag, patched };
}

function applyInspectorChanges() {
  if (!_inspectorTarget || !cm) return closeInspector();
  const panel = _inspectorPanel;
  if (!panel) return;
  const edits = {};
  panel.querySelectorAll('[data-field]').forEach(el => {
    const f = el.dataset.field;
    edits[f] = el.value;
  });
  // Pug/Stylus source: HTML find-replace can't work (editor has Pug, preview is
  // compiled HTML). Route through the token-anchored Pug-aware path.
  if (state.editorType && state.editorType !== 'html') { applyInspectorChangesPug(edits); return; }
  // Build from a CLEANED snapshot so we match the bare source (no injected
  // placeholder spans / debug nodes) and never write those artifacts back.
  const cleanTarget = { ..._inspectorTarget, outerHtml: stripPreviewArtifacts(_inspectorTarget.outerHtml) };
  const newOuter = stripPreviewArtifacts(buildPatchedOuterHtml(cleanTarget, edits));
  const oldOuter = cleanTarget.outerHtml;
  if (!oldOuter || oldOuter === newOuter) return closeInspector();

  const code = cm.getValue();

  // ROBUST PATH (HTML, style/href only, text unchanged): locate by tag+class and
  // patch the style/href attribute in place — tolerant to attribute serialization.
  {
    const textChanged = typeof edits.text === 'string' && edits.text !== String(_inspectorTarget.text || '');
    if (!textChanged) {
      const r = patchHtmlElementInPlace(code, cleanTarget, edits);
      if (r) {
        cm.operation(() => cm.replaceRange(r.patched, cm.posFromIndex(r.at), cm.posFromIndex(r.at + r.openTag.length)));
        try { cm.refresh(); } catch {}
        try { updatePreview(); } catch {}
        toast('✓ Применено', 'success', 1500);
        return closeInspector();
      }
    }
  }

  // FAST PATH — when only the opening tag changed (style/attrs/href; inner content
  // identical), patch JUST the opening tag. The opening tag is short and complete
  // (never truncated), so this is safe even for huge <td> containers whose full
  // outerHTML is sliced to 12000 chars.
  {
    const oldOpen = (oldOuter.match(/^<[a-z][\w:-]*\b[^>]*>/i) || [])[0];
    const newOpen = (newOuter.match(/^<[a-z][\w:-]*\b[^>]*>/i) || [])[0];
    if (oldOpen && newOpen && oldOpen !== newOpen &&
        oldOuter.slice(oldOpen.length) === newOuter.slice(newOpen.length)) {
      const occ = code.split(oldOpen).length - 1;
      if (occ === 1) {
        const at = code.indexOf(oldOpen);
        cm.operation(() => {
          cm.replaceRange(newOpen, cm.posFromIndex(at), cm.posFromIndex(at + oldOpen.length));
        });
        try { cm.refresh(); } catch {}
        try { updatePreview(); } catch {}
        toast('✓ Применено', 'success', 1500);
        return closeInspector();
      }
      // not unique → fall through to full matching below
    }
  }

  // First try exact outerHTML match. If iframe ran CSS-inline, outerHTML in iframe
  // can differ from cm — fall back to a more flexible match by tag + visible text.
  let idx = code.indexOf(oldOuter);
  let matchLen = oldOuter.length;
  // NOTE: the old regex "by tag + text" fallback was removed — on serialization
  // mismatch it could match the WRONG range and corrupt the whole email. Принцип:
  // лучше не применить, чем сломать. If exact / robust-class / opening-tag paths
  // above didn't resolve, we refuse below.
  if (idx === -1) {
    // The most common cause is editing a Pug/Stylus source while the preview is
    // compiled HTML — the element's HTML can't be found in Pug source. Be honest.
    if (state.editorType && state.editorType !== 'html') {
      toast('Это ' + state.editorType.toUpperCase() + '-исходник, не HTML. Точечная правка по клику пока работает на HTML-письмах. Текст меняй через локали, стили — в Stylus.', 'warning', 6000);
    } else {
      toast('Не смог однозначно найти этот элемент в коде — правка НЕ применена (письмо не тронуто). У элемента нет уникального класса; правь через код или дай ему class.', 'warning', 6000);
    }
    return;
  }
  if (code.indexOf(oldOuter, idx + 1) !== -1) {
    toast('Фрагмент встречается несколько раз. Применил к первому совпадению.', 'info', 3000);
  }
  cm.operation(() => {
    const start = cm.posFromIndex(idx);
    const end = cm.posFromIndex(idx + matchLen);
    cm.replaceRange(newOuter, start, end);
  });
  try { cm.refresh(); } catch {}
  try { updatePreview(); } catch {}
  toast('✓ Применено', 'success', 1500);
  closeInspector();
}

window.addEventListener('message', (e) => {
  if (!e.data || e.data.type !== 'retkit-inspect-click') return;
  // Only show inspector if Cmd/Alt-click — to avoid getting in the way of normal preview clicks.
  // Actually: show on every click; user can dismiss with ESC/✕.
  openInspector(e.data);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && _inspectorPanel && !_inspectorPanel.classList.contains('hidden')) closeInspector();
});

// ─── Pencil-mode toggle (🖊 button in preview toolbar) ─────────────────────
// Flips a flag that the iframe's overlay script reads — when ON, regular
// clicks (no Cmd/Ctrl needed) open the inline inspector. The preview gets a
// dashed orange outline so users see they're in edit mode.
state.pencilMode = false;
function setPencilMode(on) {
  state.pencilMode = !!on;
  if (r.pencilToggle) {
    r.pencilToggle.setAttribute('aria-pressed', String(state.pencilMode));
    r.pencilToggle.classList.toggle('active', state.pencilMode);
  }
  if (r.previewFrameWrap) {
    r.previewFrameWrap.classList.toggle('pencil-on', state.pencilMode);
  }
  // Push the flag into the iframe so the overlay script reacts.
  try {
    const win = r.previewFrame && r.previewFrame.contentWindow;
    if (win) win.postMessage({ type: 'retkit-set-pencil', on: state.pencilMode }, '*');
  } catch { /* ignore */ }
}
if (r.pencilToggle) {
  r.pencilToggle.addEventListener('click', () => setPencilMode(!state.pencilMode));
}
// Re-send the flag every time a new HTML is loaded into the iframe (the iframe
// has just discarded its previous state). The existing updatePreview() runs
// doc.write() — we hook after-load via the iframe's load event.
if (r.previewFrame) {
  r.previewFrame.addEventListener('load', () => {
    if (state.pencilMode) {
      try { r.previewFrame.contentWindow.postMessage({ type: 'retkit-set-pencil', on: true }, '*'); } catch {}
    }
  });
}


// ─── Drag .txt locale files directly onto the chat panel ───────────────────
(function setupChatTxtDrop() {
  // The whole AI drawer accepts drops; visually highlights the messages area.
  const drawerBody = document.getElementById('aiDrawerBody');
  const messages = document.getElementById('aiMessages');
  if (!drawerBody) return;
  const setHL = (on) => {
    drawerBody.classList.toggle('chat-drop-target', on);
  };

  drawerBody.addEventListener('dragenter', (e) => {
    if (!e.dataTransfer || ![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault();
    setHL(true);
  });
  drawerBody.addEventListener('dragover', (e) => {
    if (!e.dataTransfer || ![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  });
  drawerBody.addEventListener('dragleave', (e) => {
    if (e.relatedTarget && drawerBody.contains(e.relatedTarget)) return;
    setHL(false);
  });
  drawerBody.addEventListener('drop', async (e) => {
    if (!e.dataTransfer) return;
    e.preventDefault();
    setHL(false);

    // Collect .txt files (recursively from folder drops via webkitGetAsEntry).
    const txtFiles = [];
    const items = e.dataTransfer.items ? [...e.dataTransfer.items] : [];
    if (items.length && items[0].webkitGetAsEntry) {
      const collect = async (entry) => {
        if (entry.isFile) {
          if (/\.txt$/i.test(entry.name)) {
            const f = await new Promise(r => entry.file(r));
            txtFiles.push(f);
          }
        } else if (entry.isDirectory) {
          const reader = entry.createReader();
          const entries = await new Promise(r => reader.readEntries(r));
          await Promise.all(entries.map(collect));
        }
      };
      const entries = items.map(it => it.webkitGetAsEntry()).filter(Boolean);
      await Promise.all(entries.map(collect));
    } else {
      [...e.dataTransfer.files].forEach(f => { if (/\.txt$/i.test(f.name)) txtFiles.push(f); });
    }

    if (!txtFiles.length) {
      toast('В drop нет .txt файлов с локалями', 'warning');
      return;
    }

    // Pick a namespace name: ask only if there are 0 namespaces yet.
    let nsName;
    if (state.namespaces.length) {
      nsName = state.namespaces[0].name;
    } else {
      nsName = prompt('Имя namespace для этих файлов:', 'mail-namespace-REG') || 'mail-namespace-REG';
    }

    nsName = normalizeWorkbenchNamespaceName(nsName);

    importFilesIntoNamespace(txtFiles, nsName);
    toast(`Загрузил ${txtFiles.length} файлов локалей в "${nsName}"`, 'success', 3500);

    // Add a chat hint message so the user knows AI can use these now.
    if (messages) {
      const hint = document.createElement('div');
      hint.className = 'ai-msg ai-msg-info';
      hint.textContent = `✓ Загружены TXT: ${txtFiles.map(f => f.name).join(', ').slice(0, 200)}. Можешь сразу попросить «расставь плейсхолдеры» или «переведи во все локали».`;
      messages.appendChild(hint);
      messages.scrollTop = messages.scrollHeight;
    }
  });
})();


// ─── Built-in namespaces auto-load (footer_upload etc) ───────────────────
// On studio init, fetch /api/wb/builtin-namespaces and merge them into
// state.namespaces so users can use ${{ footer_upload.block_00 }}$ etc out
// of the box, without uploading anything. We DON'T overwrite a user-provided
// namespace with the same name — built-in is a fallback.
// Defer until DOM ready + init() has populated `state` and renderers.
function _doLoadBuiltinNamespaces() {
  if (typeof state === 'undefined' || !state) {
    setTimeout(_doLoadBuiltinNamespaces, 100);
    return;
  }
  if (window._wbSuppressBuiltins) {
    console.log('[builtin-namespaces] suppressed by hard-reset session flag');
    return;
  }
  fetch('/api/wb/builtin-namespaces')
    .then(res => res.ok ? res.json() : null)
    .then(json => {
      if (!json || !Array.isArray(json.namespaces)) return;
      const builtins = json.namespaces;
      if (!builtins.length) return;
      if (!Array.isArray(state.namespaces)) state.namespaces = [];
      let added = 0;
      for (const ns of builtins) {
        if (!ns || !ns.name) continue;
        if (state.namespaces.some(n => n.name === ns.name)) continue;
        const normalised = {
          id: ns.id || ('ns-builtin-' + ns.name),
          name: ns.name,
          builtin: true,
          description: ns.description || '',
          locales: ns.locales || {},
          localeRaw: {},
          localeIssues: {},
        };
        for (const code of Object.keys(normalised.locales)) {
          normalised.localeRaw[code] = (normalised.locales[code] || [])
            .map(b => `{{${b}}}`).join('\n\n');
        }
        state.namespaces.push(normalised);
        added += 1;
      }
      if (added) {
        // Wait for renderers to exist — retry a few times if needed.
        const tryRender = (attempts = 0) => {
          if (typeof renderLocalesBar === 'function' && typeof renderNamespaceBar === 'function' && r && r.localeTabs) {
            try { renderLocalesBar(); } catch {}
            try { renderNamespaceBar(); } catch {}
            try { updatePreview && updatePreview(); } catch {}
            console.log('[builtin-namespaces] loaded', added, 'namespace(s):', builtins.map(n => n.name).join(', '));
          } else if (attempts < 20) {
            setTimeout(() => tryRender(attempts + 1), 150);
          }
        };
        tryRender();
      }
    })
    .catch(err => console.warn('[builtin-namespaces] load failed:', err && err.message));
}

// Fire once DOM is parsed; init() will already be queued via DOMContentLoaded.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => setTimeout(_doLoadBuiltinNamespaces, 300));
} else {
  setTimeout(_doLoadBuiltinNamespaces, 300);
}

// ─── Locale-fix diff preview modal + rollback ─────────────────────────────
let _lastLocaleFixSnapshot = null;

function rollbackLastLocaleFix() {
  if (!_lastLocaleFixSnapshot) { toast('Нечего откатывать', 'warning'); return; }
  const { nsId, code, prevRawTxt } = _lastLocaleFixSnapshot;
  const ns = (state.namespaces || []).find(n => n.id === nsId);
  if (!ns) { toast('Namespace не найден', 'error'); return; }
  setLocaleRawContent(ns, code, prevRawTxt);
  renderLocalesBar();
  activateLocale(code);
  _lastLocaleFixSnapshot = null;
  toast(`✓ Локаль ${code} откачена к предыдущему состоянию`, 'success');
}

function showLocaleFixDiffPreview({ code, nsName, before, after }) {
  return new Promise(resolve => {
    let host = document.getElementById('localeFixDiffModal');
    if (host) host.remove();
    host = document.createElement('div');
    host.id = 'localeFixDiffModal';
    host.className = 'modal-backdrop locale-fix-diff-backdrop';
    const maxLen = Math.max(before.length, after.length);
    const rows = [];
    for (let i = 0; i < maxLen; i += 1) {
      const b = (before[i] ?? '').toString();
      const a = (after[i] ?? '').toString();
      const changed = b.trim() !== a.trim();
      const status = !b && a ? 'added' : !a && b ? 'removed' : changed ? 'changed' : 'same';
      rows.push(`<div class="diff-row diff-${status}">
        <div class="diff-idx">block_${String(i).padStart(2,'0')}</div>
        <div class="diff-before">${b ? escapeHtml(b.slice(0, 300)) : '<i>—</i>'}</div>
        <div class="diff-arrow">→</div>
        <div class="diff-after">${a ? escapeHtml(a.slice(0, 300)) : '<i>—</i>'}</div>
      </div>`);
    }
    const addedCount = rows.filter(r => r.includes('diff-added')).length;
    const removedCount = rows.filter(r => r.includes('diff-removed')).length;
    const changedCount = rows.filter(r => r.includes('diff-changed')).length;
    host.innerHTML = `
      <div class="locale-fix-diff-modal">
        <div class="diff-header">
          <span class="diff-title">AI fix preview — ${escapeHtml(nsName)} / ${code.toUpperCase()}</span>
          <button class="diff-close" type="button">✕</button>
        </div>
        <div class="diff-summary">
          было <b>${before.length}</b> блоков · станет <b>${after.length}</b>
          ${addedCount ? `· <span class="diff-stat diff-stat-added">+${addedCount} добавлено</span>` : ''}
          ${removedCount ? `· <span class="diff-stat diff-stat-removed">-${removedCount} удалено</span>` : ''}
          ${changedCount ? `· <span class="diff-stat diff-stat-changed">~${changedCount} изменено</span>` : ''}
        </div>
        <div class="diff-rows-wrap">${rows.join('')}</div>
        <div class="diff-footer">
          <button class="diff-cancel" type="button">Отмена</button>
          <button class="diff-apply" type="button">Применить</button>
        </div>
      </div>
    `;
    document.body.appendChild(host);
    const done = (v) => { host.remove(); resolve(v); };
    host.querySelector('.diff-close').addEventListener('click', () => done(false));
    host.querySelector('.diff-cancel').addEventListener('click', () => done(false));
    host.querySelector('.diff-apply').addEventListener('click', () => done(true));
    host.addEventListener('click', (e) => { if (e.target === host) done(false); });
  });
}

function toastWithAction(message, actionLabel, onAction, type = 'success', timeout = 6000) {
  if (typeof toast !== 'function') return;
  const el = document.createElement('div');
  el.className = `toast toast-${type} toast-with-action`;
  el.innerHTML = `<span class="toast-msg">${escapeHtml(message)}</span>
                  <button class="toast-action" type="button">${escapeHtml(actionLabel)}</button>`;
  document.body.appendChild(el);
  let killed = false;
  const kill = () => { if (killed) return; killed = true; el.classList.add('toast-leaving'); setTimeout(() => el.remove(), 200); };
  el.querySelector('.toast-action').addEventListener('click', () => { try { onAction(); } catch {} kill(); });
  setTimeout(kill, timeout);
}


// ─── Placeholder scanner (deterministic /api/mail/infer-placeholders) ──
// Companion to the AI "✱" button. The scanner is offline regex-based and
// proposes candidates in 8 categories (amount, account_id, user_name,
// date, tracking_link, brand_name, phone, email_address). User picks
// which proposals to keep, then we POST /api/mail/apply-placeholders.
(function setupPlaceholderScanner() {
  const btn = document.getElementById('scanPlaceholdersBtn');
  const overlay = document.getElementById('phScannerOverlay');
  const closeBtn = document.getElementById('phScannerClose');
  const body = document.getElementById('phScannerBody');
  const summaryEl = document.getElementById('phScannerSummary');
  const existingEl = document.getElementById('phScannerExisting');
  const selAllBtn = document.getElementById('phScannerSelectAll');
  const selHiBtn = document.getElementById('phScannerSelectHi');
  const selNoneBtn = document.getElementById('phScannerSelectNone');
  const applyBtn = document.getElementById('phScannerApply');
  const rescanBtn = document.getElementById('phScannerRescan');
  const nsInput = document.getElementById('phScannerNamespace');
  if (!btn || !overlay) return;

  let lastResult = null;     // { proposals, existing, summary }
  let lastHtml = '';

  const CAT_LABELS = {
    amount: 'Сумма',
    account_id: 'ID',
    user_name: 'Имя',
    date: 'Дата',
    tracking_link: 'Tracking-ссылка',
    brand_name: 'Бренд',
    phone: 'Телефон',
    email_address: 'Email',
  };

  function getDraftHtml() {
    if (typeof cm !== 'undefined' && cm && typeof cm.getValue === 'function') {
      return cm.getValue();
    }
    return '';
  }

  function activeNamespaceName() {
    if (nsInput && nsInput.value.trim()) return normalizeWorkbenchNamespaceName(nsInput.value.trim());
    if (typeof state !== 'undefined' && Array.isArray(state.namespaces)) {
      const ns = state.namespaces.find(n => n.id === state.activeNamespaceId) || state.namespaces[0];
      if (ns && ns.name) return normalizeWorkbenchNamespaceName(ns.name);
    }
    return '';
  }

  function open() {
    overlay.classList.remove('hidden');
    overlay.setAttribute('aria-hidden', 'false');
    document.addEventListener('keydown', onKey);
    if (!lastResult) runScan();
  }
  function close() {
    overlay.classList.add('hidden');
    overlay.setAttribute('aria-hidden', 'true');
    document.removeEventListener('keydown', onKey);
  }
  function onKey(e) { if (e.key === 'Escape') close(); }

  async function runScan() {
    const html = getDraftHtml();
    if (!html.trim()) {
      body.innerHTML = '<div class="ph-scanner-empty">Редактор пуст — открой письмо.</div>';
      summaryEl.textContent = '';
      existingEl.textContent = '';
      return;
    }
    lastHtml = html;
    body.innerHTML = '<div class="ph-scanner-empty">Сканирую…</div>';
    summaryEl.textContent = '';
    try {
      const ns = activeNamespaceName();
      if (ns && nsInput && !nsInput.value.trim()) nsInput.value = ns;
      const res = await fetch('/api/mail/infer-placeholders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html, mailNamespace: ns || undefined }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || `HTTP ${res.status}`);
      lastResult = json;
      render(json);
    } catch (err) {
      body.innerHTML = `<div class="ph-scanner-empty">Ошибка: ${escapeHtml(String(err.message || err))}</div>`;
    }
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function render(result) {
    const { proposals = [], existing = [], summary = {} } = result;
    summaryEl.textContent = proposals.length
      ? `${proposals.length} предложений по ${Object.keys(summary.byCategory || {}).length} категориям`
      : 'Чисто — ничего подозрительного не нашёл.';
    existingEl.textContent = existing.length
      ? `В письме уже есть ${existing.length} плейсхолдер(ов): ${existing.slice(0, 4).map(e => `${e.namespace}.${e.blockId}`).join(', ')}${existing.length > 4 ? '…' : ''}`
      : 'В письме пока нет плейсхолдеров.';
    if (!proposals.length) {
      body.innerHTML = '<div class="ph-scanner-empty">Подозрительных значений не найдено.</div>';
      return;
    }
    const byCat = new Map();
    for (const p of proposals) {
      if (!byCat.has(p.category)) byCat.set(p.category, []);
      byCat.get(p.category).push(p);
    }
    const parts = [];
    let idx = 0;
    for (const [cat, items] of byCat.entries()) {
      parts.push(`<div class="ph-cat-group"><h4>${escapeHtml(CAT_LABELS[cat] || cat)} <span class="ph-cat-count">${items.length}</span></h4>`);
      for (const p of items) {
        const dataIdx = idx++;
        const checked = p.confidence >= 0.85 ? 'checked' : '';
        parts.push(
          `<label class="ph-proposal" data-cat="${escapeHtml(cat)}" data-idx="${dataIdx}">` +
            `<input type="checkbox" ${checked} />` +
            `<span class="ph-cat">${escapeHtml(cat.replace('_', ' '))}</span>` +
            `<span><span class="ph-original">${escapeHtml(p.original)}</span> <span class="ph-reason">— ${escapeHtml(p.reason)}</span></span>` +
            `<span class="ph-conf">${p.confidence.toFixed(2)}</span>` +
          `</label>`
        );
      }
      parts.push('</div>');
    }
    body.innerHTML = parts.join('');
  }

  function selectedProposals() {
    if (!lastResult) return [];
    const checks = body.querySelectorAll('.ph-proposal input[type=checkbox]:checked');
    const out = [];
    checks.forEach(cb => {
      const parent = cb.closest('.ph-proposal');
      const idx = Number(parent.getAttribute('data-idx'));
      if (Number.isFinite(idx) && lastResult.proposals[idx]) {
        out.push(lastResult.proposals[idx]);
      }
    });
    return out;
  }

  function setAll(value) {
    body.querySelectorAll('.ph-proposal input[type=checkbox]').forEach(cb => { cb.checked = value; });
  }
  function setHighConf() {
    if (!lastResult) return;
    body.querySelectorAll('.ph-proposal').forEach((row) => {
      const idx = Number(row.getAttribute('data-idx'));
      const p = lastResult.proposals[idx];
      const cb = row.querySelector('input[type=checkbox]');
      if (cb && p) cb.checked = p.confidence >= 0.85;
    });
  }

  async function applySelected() {
    const accepted = selectedProposals();
    if (!accepted.length) {
      if (typeof toast === 'function') toast('Ничего не выбрано', 'warning');
      return;
    }
    if (!confirm(`Применить ${accepted.length} плейсхолдер(ов) к редактору?`)) return;
    applyBtn.disabled = true;
    const origText = applyBtn.textContent;
    applyBtn.textContent = 'Применяю…';
    try {
      const res = await fetch('/api/mail/apply-placeholders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html: lastHtml, accepted }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || `HTTP ${res.status}`);
      if (typeof cm !== 'undefined' && cm) {
        cm.setValue(json.html);
        if (typeof updatePreview === 'function') updatePreview();
      }
      const msg = `✓ Применено ${json.applied.length}${json.skipped.length ? `, пропущено ${json.skipped.length}` : ''}`;
      if (typeof toast === 'function') toast(msg, 'success', 3000);
      close();
    } catch (err) {
      if (typeof toast === 'function') toast(`Apply failed: ${err.message}`, 'error');
    } finally {
      applyBtn.disabled = false;
      applyBtn.textContent = origText;
    }
  }

  btn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  selAllBtn.addEventListener('click', () => setAll(true));
  selNoneBtn.addEventListener('click', () => setAll(false));
  selHiBtn.addEventListener('click', setHighConf);
  rescanBtn.addEventListener('click', runScan);
  applyBtn.addEventListener('click', applySelected);
})();


// ─── Bridge for outline-mode.js ──────────────────────────────────────────
// outline-mode.js is loaded as a separate script and needs access to a few
// workbench internals. Keep this surface MINIMAL — anything new should be
// added explicitly, not by exposing the whole state object.
if (typeof window !== 'undefined') {
  window.WB = window.WB || {};
  window.WB.insertEmailBlock = insertEmailBlock;
  window.WB.getActiveCm = getActiveCm;
  window.WB.getSrcCtx = () => state.srcCtx;
  window.WB.getState = () => state;
  window.WB.getCodeEditorSnapshot = () => ({
    activeFile: state.srcCtx?.activeFile || null,
    viewingCompiledHtml: Boolean(state.srcCtx?.viewingCompiledHtml),
    htmlDetached: Boolean(state.srcCtx?.compiledHtmlDetached),
    editorType: state.editorType,
    readOnly: Boolean(cm?.getOption?.('readOnly')),
    chars: cm?.getValue?.().length || 0,
    lines: cm?.lineCount?.() || 0,
  });
  window.WB.waitForEditableSource = async (timeoutMs = 4000) => {
    const started = Date.now();
    while (Date.now() - started < timeoutMs) {
      const snapshot = window.WB.getCodeEditorSnapshot();
      if (snapshot.activeFile && /\.(?:pug|jade)$/i.test(snapshot.activeFile)
          && !snapshot.viewingCompiledHtml && !snapshot.readOnly && snapshot.chars > 0) return snapshot;
      await new Promise(resolve => setTimeout(resolve, 40));
    }
    throw new Error(`Editable Pug did not become ready: ${JSON.stringify(window.WB.getCodeEditorSnapshot())}`);
  };
  // Helpers we'll let outline-mode subscribe to.
  window.WB.onFileChange = (cb) => {
    window.WB._fileChangeListeners = window.WB._fileChangeListeners || [];
    window.WB._fileChangeListeners.push(cb);
  };
  window.WB.fireFileChange = () => {
    (window.WB._fileChangeListeners || []).forEach((cb) => { try { cb(); } catch (e) { console.error(e); } });
  };
}

// ─── Общий разговор с оператором (тот же, что в конструкторе) ───────────
async function loadSharedAgentThread() {
  if (!r.aiMessages) return;
  try {
    const res = await fetch('/api/studio/agent/thread');
    const data = res.ok ? await res.json() : null;
    const messages = Array.isArray(data?.messages) ? data.messages.slice(-12) : [];
    if (!messages.length) return;
    for (const m of messages) {
      const role = m.role === 'assistant' ? 'assistant' : 'user';
      const tag = m.surface === 'constructor' ? '[конструктор] ' : '';
      const bubble = addMessage(role, `${tag}${m.content}`);
      if (role === 'assistant') bubble.textContent = `${tag}${m.content}`;
    }
    state.chatHistory = messages.map((m) => ({ role: m.role, content: m.content }));
  } catch { /* без истории чат всё равно работает */ }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadSharedAgentThread);
else loadSharedAgentThread();


// ─── Свой агент (Claude, Codex по личной ссылке) в этой вкладке ──────────
// Агент работает со студией из своего окна. Когда его инструменты трогают
// письмо или локали, студия спрашивает эту вкладку «что открыто» (src/relay.js,
// канал workbench), а результат приходит сюда же — тем же предложением с diff
// и кнопкой «Применить», что и у встроенного оператора. Решает человек.
function agentWorkbenchContext() {
  const ctx = state.srcCtx || {};
  const activeNs = state.activeNamespaceId ? state.namespaces.find(n => n.id === state.activeNamespaceId) : null;
  return {
    html: cm?.getValue() || '',
    brand: ctx.brand || '',
    mail: ctx.mail || '',
    namespaces: state.namespaces.map(ns => ({
      id: ns.id, name: ns.name, namespace: ns.name, builtin: Boolean(ns.builtin),
      referenceLocale: getReferenceLocaleCode(ns), locales: ns.locales || {}, localeRaw: ns.localeRaw || {},
    })),
    activeNamespaceName: activeNs ? activeNs.name : null,
    activeLocale: state.activeLocale || null,
  };
}

function showAgentProposal(payload) {
  if (r.aiDrawer && r.aiDrawer.dataset.state !== 'expanded') toggleAiDrawer();
  r.aiMessages.querySelector('.ai-welcome')?.remove();
  const bubble = document.createElement('div');
  bubble.className = 'ai-message assistant ai-agent-timeline';
  const head = document.createElement('div');
  head.className = 'ai-agent-step ai-agent-text';
  head.textContent = `🤖 Ваш агент: ${payload.note || 'предлагает правку'}`;
  bubble.appendChild(head);
  r.aiMessages.appendChild(bubble);
  let offered = 0;
  if (payload.modifiedHtml && cm) {
    // Правки HTML агента копятся в одном черновике: прежнее предложение
    // устарело — убираем его кнопку, чтобы не применить старую версию.
    document.querySelectorAll('.agent-html-offer').forEach(node => node.remove());
    if (offerModifiedHtmlApply(bubble, payload.modifiedHtml)) {
      bubble.nextElementSibling?.classList.add('agent-html-offer');
      offered += 1;
    }
  }
  const edits = [];
  for (const upd of Array.isArray(payload.localeUpdates) ? payload.localeUpdates : []) {
    const nsName = normalizeWorkbenchNamespaceName(upd.namespace);
    let ns = state.namespaces.find(item => item.name === nsName);
    if (!ns && upd.locale && upd.txt) {
      // Новое письмо: агент сначала пишет эталонную локаль, namespace рождается с ней.
      ns = { id: `ns-${uid()}`, name: nsName, locales: {} };
      state.namespaces.push(ns);
      try { renderNamespaceBar(); } catch {}
    }
    if (!ns || !upd.locale || !upd.txt) continue;
    edits.push({ nsId: ns.id, namespace: ns.name, code: String(upd.locale).toLowerCase(), rawText: String(upd.txt), parsed: parseTxtDetailed(upd.txt) });
  }
  if (edits.length && payload.auto) {
    // Человек попросил агента применять сразу: правка ложится в локали,
    // откатывается кнопкой под сообщением или общим «Отменить».
    const unsafe = edits.filter(edit => /\$\{\{[\s\S]*?\}\}\$/.test(String(edit.rawText || '')));
    if (unsafe.length) appendAiGuardWarning(bubble, 'Агент прислал плейсхолдеры внутри текста локали — эти локали не применены.');
    const safe = edits.filter(edit => !unsafe.includes(edit));
    if (safe.length) {
      pushUndoSnapshot('Агент: локали');
      for (const edit of safe) setLocaleRawContent(getNs(edit.nsId), edit.code, edit.rawText);
      refreshLocaleUiAfterStructureChange();
      if (state._editNsId && state._editLocale) loadLocaleIntoLocaleCM(state._editNsId, state._editLocale);
      saveToLocalStorage();
      const done = document.createElement('div');
      done.className = 'ai-agent-step ai-agent-toolresult';
      done.textContent = '✓ Применено: ' + safe.map(edit => `${edit.namespace}/${edit.code.toUpperCase()}`).join(', ');
      bubble.appendChild(done);
      addUndoButton(done, 'Откатить правку агента');
      offered += safe.length;
    }
  } else if (edits.length && offerLocaleEditsApply(bubble, edits) !== false) offered += edits.length;
  for (const del of Array.isArray(payload.localeDeletes) ? payload.localeDeletes : []) {
    if (!del?.locale) continue;
    const btnDel = document.createElement('button');
    btnDel.className = 'ai-preset';
    btnDel.textContent = `🗑 Удалить локаль ${del.namespace}/${del.locale}`;
    btnDel.onclick = () => { if (deleteLocaleInNamespace(del.namespace, del.locale)) { btnDel.disabled = true; btnDel.textContent = `✓ Удалена ${del.namespace}/${del.locale}`; } };
    bubble.appendChild(btnDel);
    offered += 1;
  }
  r.aiMessages.scrollTop = r.aiMessages.scrollHeight;
  return offered;
}

// Версия студии: первая увиденная — версия JS этой вкладки. Сменилась — был
// деплой, а вкладка работает старым кодом: просим человека обновить страницу.
function retkitNoteServerBuild(build) {
  if (!build) return;
  if (!window.__retkitBuild) { window.__retkitBuild = build; return; }
  if (build === window.__retkitBuild || window.__retkitBuildWarned) return;
  window.__retkitBuildWarned = true;
  toast('Студия обновилась — сохраните работу и обновите страницу (F5), чтобы получить новую версию.', 'warning', 15000);
}

async function agentWorkbenchRelayLoop() {
  const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  for (;;) {
    try {
      const ctx = state.srcCtx || {};
      const response = await post('/api/relay/poll', { channel: 'workbench', status: {
        brand: ctx.brand || '', mail: ctx.mail || '', modified: Boolean(ctx.modified),
        locales: (ctx.htmlLocales || []).map(item => item.code).slice(0, 60),
        activeLocale: state.activeLocale || '', buildState: ctx.buildState || '', build: window.__retkitBuild || '' } });
      if (!response.ok) { await new Promise(res => setTimeout(res, 10000)); continue; }
      const polled = await response.json();
      retkitNoteServerBuild(polled?.build);
      const command = polled?.command;
      if (!command) continue;
      let reply;
      try {
        if (command.tool === 'wb_context') reply = { ok: true, result: agentWorkbenchContext() };
        else if (command.tool === 'wb_apply') reply = { ok: true, result: { offered: showAgentProposal(command.args || {}) } };
        else if (command.tool === 'wb_placeholders') reply = await agentPlaceholderize(command.args || {});
        else if (command.tool === 'wb_build') {
          const ctx = state.srcCtx;
          if (!ctx) reply = { ok: false, error: 'В «Коде» открыт HTML не из базы — собирать нечего.' };
          else {
            const ok = await rebuildCurrentSourceFromUi();
            reply = { ok: true, result: { built: ok !== false && ctx.buildState !== 'error', error: ctx.lastBuildError || '', brand: ctx.brand, mail: ctx.mail,
              locales: (ctx.htmlLocales || []).map(item => item.code) } };
          }
        }
        else if (command.tool === 'reload' || command.tool === 'reset') {
          const ctx = state.srcCtx || {};
          if (ctx.modified && !command.args?.discard) reply = { ok: false, error: 'В «Коде» несохранённые правки письма ' + (ctx.mail || '') + '. Если это проба — повторите с discard=true; иначе пусть человек сохранит.' };
          else {
            const keep = command.tool === 'reload' && ctx.brand && ctx.mail ? '/workbench?brand=' + encodeURIComponent(ctx.brand) + '&mail=' + encodeURIComponent(ctx.mail) : '/workbench';
            reply = { ok: true, result: { started: true, action: command.tool, reopens: keep !== '/workbench' ? ctx.mail : null } };
            setTimeout(() => {
              if (command.tool === 'reset') {
                // Как кнопка «Сбросить всё», только без вопроса: агент уже спросил.
                // Тему и снимки рабочих копий (retkit.wc.*) оставляем.
                for (let i = localStorage.length - 1; i >= 0; i -= 1) {
                  const k = localStorage.key(i);
                  if (k && k.startsWith('wb-') && k !== 'wb-theme') { try { localStorage.removeItem(k); } catch {} }
                }
              }
              window.location.href = keep;
            }, 80);
          }
        }
        else if (command.tool === 'goto') {
          const url = String(command.args?.url || '');
          const ctx = state.srcCtx || {};
          if (!/^\/(workbench|constructor)(\?|$)/.test(url)) reply = { ok: false, error: 'goto: только страницы студии.' };
          else if (ctx.modified && !command.args?.discard) reply = { ok: false, error: 'В «Коде» несохранённые правки письма ' + (ctx.mail || '') + '. Если это проба — повторите с discard=true; иначе пусть человек сохранит.' };
          else {
            let blocked = '';
            const target = new URL(url, location.origin);
            if (target.pathname.startsWith('/constructor') && target.searchParams.get('brand')) {
              try {
                const availability = await requestConstructorReturn(target.searchParams.get('brand'), target.searchParams.get('mail'));
                if (!availability.canOpen) blocked = availability.blockedReason + ' (Для агента: откройте это письмо в «Коде» — page="code".)';
              } catch (error) { blocked = 'Письмо не открывается в конструкторе: ' + (error?.message || error); }
            }
            if (blocked) reply = { ok: false, error: blocked };
            else { reply = { ok: true, result: { started: true, url } }; setTimeout(() => { window.location.href = url; }, 60); }
          }
        }
        else if (command.tool === 'to_constructor') {
          const ctx = state.srcCtx || {};
          if (!ctx.brand || !ctx.mail) reply = { ok: false, error: 'В «Коде» открыт HTML не из базы — в конструктор его не увести.' };
          // confirm() по просьбе агента вешает вкладку до клика человека, а агент
          // ждёт впустую. Поэтому несохранённые правки — честный отказ агенту,
          // а переход «без них» — только по явному discard.
          else if (ctx.modified && !command.args?.discard) reply = { ok: false, error: 'В «Коде» несохранённые правки — в конструктор они не попадут (конструктор строится из своей модели, а не из Pug). Если они нужны — пусть человек сохранит письмо; если это проба — повторите с discard=true.' };
          else {
            // Проверку «можно ли вернуться» делаем ДО ответа: иначе студия
            // покажет человеку тост, а агент 25 секунд ждёт вкладку, которой не будет.
            let availability = null;
            try { availability = await requestConstructorReturn(ctx.brand, ctx.mail); }
            catch (error) { availability = { canOpen: false, blockedReason: 'Не удалось проверить письмо: ' + (error?.message || error) }; }
            if (!availability.canOpen) reply = { ok: false, error: availability.blockedReason + ' (Для агента: правки Pug/локалей/плейсхолдеров живут только в «Коде»; конструктор берёт свою модель письма. Дальше работайте в «Коде» или откройте в конструкторе копию письма.)' };
            else { reply = { ok: true, result: { started: true, brand: ctx.brand, mail: ctx.mail, discarded: Boolean(ctx.modified) } }; setTimeout(() => { void navigateBackToConstructor(ctx, null, { skipConfirm: true }); }, 60); }
          }
        }
        else reply = { ok: false, error: `Неизвестная команда: ${command.tool}` };
      } catch (error) {
        reply = { ok: false, error: String(error?.message || error) };
      }
      await post('/api/relay/result', { channel: 'workbench', id: command.id, ...reply });
    } catch {
      await new Promise(res => setTimeout(res, 5000));
    }
  }
}
setTimeout(agentWorkbenchRelayLoop, 1500);


// Своей модели у студии нет — поле ввода во встроенном ИИ прячем: отвечать
// некому. Окно остаётся — туда приходят правки своего агента с «Применить».
(async function agentOnlyAiDrawer() {
  try {
    const data = await (await fetch('/api/status', { signal: AbortSignal.timeout(5000) })).json();
    if (data?.openAiConfigured) return;
  } catch { return; }
  const row = document.querySelector('.ai-input-row');
  if (row) row.style.display = 'none';
  if (r.aiHandleLabel) r.aiHandleLabel.textContent = 'Ваш агент';
})();


/**
 * Плейсхолдеры по просьбе агента — тем же путём, что кнопка «✱ Плейсхолдеры»:
 * в Pug-исходник (письмо остаётся привязанным к Pug), без вопроса — агент
 * применяет сразу, откат — «Отменить».
 */
async function agentPlaceholderize({ namespace = '', refLocale = 'en' } = {}) {
  if (!cm) return { ok: false, error: 'Редактор «Кода» не готов.' };
  let ctx = state.srcCtx;
  if (ctx) {
    const currentExt = ctx.activeFile?.split('.').pop()?.toLowerCase();
    if (ctx.viewingCompiledHtml || !['pug', 'jade'].includes(currentExt)) {
      const pugFile = ctx.files?.find(file => /templates\/blocks\/header\.(?:pug|jade)$/.test(file.path))?.path
        || ctx.files?.find(file => file.ext === 'pug' || file.ext === 'jade')?.path;
      if (!pugFile) return { ok: false, error: 'В этом письме нет Pug-исходника.' };
      await loadSourceFile(pugFile, { force: true });
      ctx = state.srcCtx;
    }
  }
  const nsName = normalizeWorkbenchNamespaceName(namespace || '');
  const ns = (namespace ? state.namespaces.find(n => n.name === nsName) : null)
    || state.namespaces.find(n => n.id === state.activeNamespaceId) || null;
  if (!ns) return { ok: false, error: `Набор текстов «${namespace}» не найден в «Коде» — сначала запишите эталонную локаль.` };
  const rawOf = code => ns.localeRaw?.[code] || (Array.isArray(ns.locales?.[code]) ? serializeTxt(ns.locales[code]) : '');
  const source = cm.getValue();
  const sourceMode = Boolean(ctx && !ctx.viewingCompiledHtml && /\.(?:pug|jade)$/i.test(ctx.activeFile || ''));
  // Якорить надо по локали, на языке которой написан сам исходник: письмо
  // может быть русским, а эталон переводов — en. Пробуем просимую локаль,
  // затем остальные, и берём ту, что легла на исходник лучше всех.
  const order = [refLocale, ...Object.keys(ns.locales || {}).filter(code => code !== refLocale)].filter(code => rawOf(code).trim());
  if (!order.length) return { ok: false, error: `В «${ns.name}» нет ни одной локали с текстом.` };
  let json = null; let used = '';
  for (const code of order) {
    const res = await fetch(sourceMode ? '/api/wb/placeholderize-source' : '/api/wb/ai/placeholderize', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sourceMode ? { pug: source, refLocaleTxt: rawOf(code), namespace: ns.name } : { html: source, refLocaleTxt: rawOf(code), namespace: ns.name }),
    });
    const candidate = await res.json().catch(() => ({}));
    if (!res.ok || !candidate.ok) { if (!json && code === order[order.length - 1]) return { ok: false, error: candidate.error || `HTTP ${res.status}` }; continue; }
    if (!json || Number(candidate.anchors || 0) > Number(json.anchors || 0)) { json = candidate; used = code; }
    if (Number(candidate.anchors || 0) >= Number(candidate.total || Infinity)) break;
  }
  if (!json?.anchors) return { ok: false, error: `Совпадений не найдено ни по одной локали — тексты локалей не совпадают с исходником письма.` };
  refLocale = used;
  pushUndoSnapshot('Агент: плейсхолдеры по ' + refLocale.toUpperCase());
  _suppressSrcModified = true;
  cm.operation(() => {
    const lastLine = cm.lastLine();
    cm.replaceRange(sourceMode ? json.pug : json.html, { line: 0, ch: 0 }, { line: lastLine, ch: cm.getLine(lastLine)?.length ?? 0 });
  });
  setTimeout(() => { _suppressSrcModified = false; }, 0);
  if (sourceMode && ctx) { _backupOffered = true; markSourceModified(ctx); renderSrcFileTabs(); }
  updatePreview();
  updateEditorStats();
  toast(`🤖 Агент расставил ${json.anchors} плейсхолдеров (${sourceMode ? 'Pug' : 'HTML'})`, 'success', 3500);
  // Плейсхолдеры в исходнике — письмо надо пересобрать, иначе HTML и
  // превью покажут старые тексты (так и было: «ничего не расставилось»).
  if (sourceMode && ctx) {
    try { await saveCurrentSourceFile(null, { awaitBuild: true }); } catch { /* сборку агент запросит сам */ }
  }
  return { ok: true, result: { anchors: json.anchors, total: json.total, anchoredBy: refLocale, missed: json.missed || [], ambiguous: json.ambiguous || [], target: sourceMode ? 'pug' : 'html',
    built: sourceMode && ctx ? ctx.buildState !== 'error' : undefined,
    note: 'Применено в исходник и пересобрано. Откат — «Отменить».' } };
}

// ─── Рабочая копия «В код» переживает деплой ────────────────────────────────
// Копия лежит на диске сервера (X_preview), а на Heroku диск стирается при
// деплое и перезапуске. Вкладка держит снимок копии и, если сервер ответил
// «письма нет», возвращает её на диск и повторяет запрос. См. src/working-copy.js.
(function setupWorkingCopyKeeper() {
  const BRAND = 'X_preview';
  const nativeFetch = window.fetch.bind(window);
  const keyOf = (mail) => 'retkit.wc.' + mail;
  const current = () => { const ctx = state.srcCtx || {}; return ctx.brand === BRAND && ctx.mail ? ctx.mail : ''; };
  let lastSignature = '';
  let restoring = null;

  async function snapshotNow() {
    const mail = current();
    if (!mail) return;
    try {
      const response = await nativeFetch('/api/wb/working-copy?brand=' + BRAND + '&mail=' + encodeURIComponent(mail));
      const data = await response.json();
      if (!data?.ok) return;
      const text = JSON.stringify(data);
      const signature = text.length + ':' + text.slice(-200);
      if (signature === lastSignature) return;
      lastSignature = signature;
      try { localStorage.setItem(keyOf(mail), text); } catch { /* полный storage — живём без снимка */ }
    } catch { /* сеть — попробуем позже */ }
  }

  async function restore(mail) {
    if (restoring) return restoring;
    restoring = (async () => {
      let snapshot = null;
      try { snapshot = JSON.parse(localStorage.getItem(keyOf(mail)) || 'null'); } catch { snapshot = null; }
      if (!snapshot?.files) return false;
      const response = await nativeFetch('/api/wb/working-copy/restore', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brand: BRAND, mail, snapshot }),
      });
      const data = await response.json().catch(() => null);
      if (data?.ok && (data.files || data.locales)) toast('Студия обновлялась и стёрла рабочую копию — вернул её из этой вкладки (' + data.files + ' файлов, ' + data.locales + ' локалей).', 'info', 6000);
      return Boolean(data?.ok);
    })().finally(() => { setTimeout(() => { restoring = null; }, 3000); });
    return restoring;
  }

  window.fetch = async function retkitFetch(input, init) {
    const response = await nativeFetch(input, init);
    const mail = current();
    if (response.status < 400 || !mail) return response;
    let missing = false;
    try { missing = /mail(?: app folder)? not found/i.test(String((await response.clone().json())?.error || '')); } catch { missing = false; }
    if (!missing) return response;
    if (!(await restore(mail))) return response;
    return nativeFetch(input, init);
  };

  setTimeout(snapshotNow, 4000);
  setInterval(() => { if (document.visibilityState === 'visible') void snapshotNow(); }, 45000);
  window.addEventListener('beforeunload', () => { /* снимок уже свежий: интервал */ });
  window.__retkitSnapshotWorkingCopy = snapshotNow;
  window.__retkitRestoreWorkingCopy = (mail) => restore(mail);
})();

// ═══════════════════════════════════════════════════════════════
// МОСТ В UCC: локали письма для userscript «RetKit UCC Export»
// ═══════════════════════════════════════════════════════════════
// Скрипт в Tampermonkey (на localhost:3000) показывает кнопку «→ UCC» и
// переносит готовый HTML каждой локали в письмо UCC (INT или PROD) — там
// помощник вставляет локаль за локалью, Save жмёт человек. Студия только
// отдаёт HTML: ничего не сохраняет и никуда не ходит сама.
(function exposeStudioExport() {
  // Коды студии → коды UCC (UCC пишет cn/se/no).
  const UCC_CODE = { zh: 'cn', sv: 'se', nb: 'no' };
  const toUcc = (code) => UCC_CODE[String(code).toLowerCase()] || String(code).toLowerCase();
  const fileName = () => String(state.files?.find(f => f.id === state.activeFileId)?.name || '').replace(/\.html?$/i, '');

  function rawCodes() {
    const set = new Set();
    for (const ns of state.namespaces || []) {
      if (ns.builtin) continue;
      for (const code of Object.keys(ns.locales || {})) set.add(code);
    }
    return [...set];
  }
  function srcCodes(ctx) {
    return (ctx.htmlLocales || []).map(item => item.code).filter(code => code && code !== HTML_BASE_LOCALE);
  }

  function info() {
    const ctx = state.srcCtx;
    if (ctx) return { mode: 'mail', name: ctx.mail || '', locales: srcCodes(ctx).map(toUcc) };
    if (!cm) return null;
    return { mode: 'html', name: fileName(), locales: rawCodes().map(toUcc) };
  }

  /** Тема локали — из её txt («Subject:/Assunto:/Тема: …»; поле SUBJECT в «Коде» правит эту строку). */
  function localeSubject(code) {
    const c = String(code || '').toLowerCase();
    for (const ns of state.namespaces || []) {
      if (ns.builtin) continue;
      const raw = ns.localeRaw?.[c] ?? ns.localeRaw?.[code];
      const subject = subjectFromTxt(raw);
      if (subject) return subject;
    }
    return '';
  }

  async function allLocales() {
    const ctx = state.srcCtx;
    if (ctx) {
      // Письмо из базы: готовый HTML каждой локали собирает сервер (как превью «Кода»).
      const out = [];
      for (const code of srcCodes(ctx)) {
        const res = await fetch(`/api/wb/code-html?brand=${encodeURIComponent(ctx.brand)}&mail=${encodeURIComponent(ctx.mail)}&locale=${encodeURIComponent(code)}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok || typeof data.html !== 'string') throw new Error(`${code}: ${data.error || 'HTML не найден'}`);
        out.push({ code: toUcc(code), html: data.html, subject: localeSubject(code) });
      }
      return { name: ctx.mail || '', locales: out };
    }
    if (!cm) throw new Error('Письмо не открыто');
    // HTML с плейсхолдерами: берём исходник (в редакторе может быть открыта локаль)
    // и подставляем каждую локаль сами — как превью, но без служебных скриптов.
    const source = (_originalEditorBackup ?? cm.getValue()).trim();
    if (!source) throw new Error('Пустой HTML');
    const brand = state.activeBrandId ? state.brands.find(b => b.id === state.activeBrandId) : null;
    const out = [];
    for (const code of rawCodes()) {
      let html = source;
      for (const ns of state.namespaces || []) {
        const blocks = ns.locales?.[code];
        if (blocks) html = applyNamespaceLocale(html, ns.name, blocks, false);
      }
      if (brand) html = applyBrandTokens(html, brand);
      if (isRtlLocale(code)) html = applyRtl(html, { lang: String(code).toLowerCase().split(/[_-]/)[0] });
      out.push({ code: toUcc(code), html, subject: localeSubject(code) });
    }
    return { name: fileName(), locales: out };
  }

  /** В UCC — читаемый код: сервер прогоняет HTML через тот же beautify, что index.pretty.html. */
  async function prettify(result) {
    try {
      const res = await fetch('/api/wb/pretty-html', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: result.locales }) });
      const data = await res.json();
      if (res.ok && data.ok && Array.isArray(data.items)) return { ...result, locales: data.items };
    } catch {}
    return result;
  }
  window.RetKitStudioExport = { info, allLocales: async () => prettify(await allLocales()) };

  // Кнопка «Перенести в UCC» в нижней панели. Само окно переноса рисует userscript
  // RetKit UCC Export (он один умеет ходить в UCC с входом человека) — window.__retkitUccBridge.
  // «Выгрузить ▾» в шапке: перенос в UCC / MoEngage и скачивание (TXT, PDF — открывают свои панели).
  (function mountExportMenu() {
    const btn = document.getElementById('exportMenuBtn');
    const menu = document.getElementById('exportMenu');
    if (!btn || !menu) return;
    const close = () => { menu.classList.add('hidden'); btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = menu.classList.contains('hidden');
      menu.classList.toggle('hidden', !open);
      btn.setAttribute('aria-expanded', String(open));
    });
    menu.addEventListener('click', (e) => {
      const item = e.target.closest('.wb-menu-item');
      if (!item) return;
      close();
      const panel = item.dataset.openPanel;
      if (panel) document.querySelector(`.bottom-tool-btn[data-panel="${panel}"]`)?.click();
    });
    document.addEventListener('mousedown', (e) => { if (!menu.contains(e.target) && !btn.contains(e.target)) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  })();

  document.getElementById('toMoBtn')?.addEventListener('click', () => {
    const meta = info();
    if (!meta || !meta.locales.length) { toast('Откройте письмо с локалями — тогда его можно перенести в MoEngage', 'warning'); return; }
    const bridge = window.__retkitUccBridge;
    if (bridge?.openMoFromStudio) { bridge.openMoFromStudio(); return; }
    alert(`Перенос в MoEngage: на этой странице (${location.host}) не запущен RetKit UCC Export (нужна версия 0.14+).\n\n1. Tampermonkey → RetKit UCC Export 0.14+ и включён.\n2. В MoEngage откройте письмо на шаге Content (нужен и RetKit for MoEngage).\n3. Обновите страницу (Cmd+Shift+R).`);
  });
  // «📨 Инбокс-тест»: текущий код письма (все локали) → Mailgun Inspect → скриншоты почтовых клиентов.
  document.getElementById('inboxTestBtn')?.addEventListener('click', () => {
    const meta = info();
    if (!meta) { toast('Откройте письмо — тогда его можно протестировать в почтовых клиентах', 'warning'); return; }
    if (!window.RetKitInboxTest) { toast('Модуль инбокс-тестов не загрузился — обновите страницу', 'error'); return; }
    window.RetKitInboxTest.open({
      title: meta.name || 'письмо',
      current: state.activeLocale || '',
      getLocales: async () => {
        let list = [];
        try { list = (await allLocales()).locales || []; } catch {}
        // Письмо без локалей — тестируем то, что сейчас в редакторе.
        if (!list.length && cm) list = [{ code: 'HTML', subject: meta.name || '', html: cm.getValue() }];
        return list.map((l) => ({ code: String(l.code || 'HTML'), subject: l.subject || meta.name || '', html: l.html }));
      },
    });
  });
  document.getElementById('toUccBtn')?.addEventListener('click', () => {
    const bridge = window.__retkitUccBridge;
    const meta = info();
    if (!meta || !meta.locales.length) {
      toast('Откройте письмо с локалями (HTML + папка локалей или письмо из базы) — тогда его можно перенести в UCC', 'warning');
      return;
    }
    if (!bridge?.openFromStudio) {
      const msg = `Перенос в UCC: на этой странице (${location.host}) не запущен RetKit UCC Export (нужна версия 0.13.2+).\n\n1. Tampermonkey → RetKit UCC Export: версия 0.13.2 и включён.\n2. Если версия старая — переустановите по ссылке из инструкции.\n3. Chrome/Arc: chrome://extensions → Tampermonkey → «Allow User Scripts» включён, доступ к сайтам — «На всех сайтах».\n4. Обновите страницу (Cmd+Shift+R).`;
      console.warn('[RetKit → UCC]', msg);
      alert(msg);
      return;
    }
    bridge.openFromStudio();
  });
})();
