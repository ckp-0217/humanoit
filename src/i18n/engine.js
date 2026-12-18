// Minimal-intrusion DOM localization engine for Humanoit.
// Translates rendered UI text & attributes via a lightweight, cached MutationObserver
// layer without modifying upstream UI modules, while protecting logic-sensitive DOM nodes.

export const STORAGE_KEY = 'humanoit.ui.locale'
export const DEFAULT_LOCALE = 'zh-CN'

const PROTECTED_ARIA_SELECTORS = new Set(['Pose', 'Selected joint'])

// Context-sensitive overrides so short ambiguous English words always match their active panel.
const TAB_OVERRIDES = {
  Body: {Height: '身高'},
  Hands: {Ring: '无名指'},
  Feet: {Tapered: '渐短型（埃及脚）', Arch: '足弓'},
  Face: {Bow: '唇峰', Tapered: '收尖', Center: '居中', Straight: '平直', Point: '控制点', Arch: '眉弓'},
  Eyes: {'New pattern': '随机纹理'},
  Hair: {Guides: '引导线', Center: '中分', Mask: '遮罩', Cut: '剪裁', Arch: '眉弓'},
  Clothing: {'New pattern': '新建版片', Bow: '蝴蝶结', Straight: '拉直', Cut: '裁切'},
  Dynamics: {Ring: '束环'},
  Animation: {Idle: '待机'},
}

const AMBIGUOUS_KEYS = new Set([
  'Height', 'Ring', 'Tapered', 'Bow', 'Center', 'Straight', 'Point',
  'New pattern', 'Guides', 'Mask', 'Cut', 'Idle', 'Frame', 'Arch',
])

// Elements whose textContent is checked by 60fps render loops or active-state
// comparisons (`btn.textContent === mode`, `el.textContent !== label`).
// We translate them visually via CSS ::after + data-i18n-label so `.textContent`
// stays in English for upstream logic.
const VISUAL_OVERLAY_SELECTORS = [
  '.pg-nav-mode',
  '.camera-label',
  '.crop-label',
  '.dynamic-toggle > span',
  '.zoom-readout > span',
  '.preview-diagnostics .preview-metrics span',
  '.bal-mode button > span',
  '.bal-actions button > span',
  '.clothing-tools button > span',
  'dialog.groom-clean .groom-row button > span',
  '#app[data-entry="face"] aside > div > button > span',
].join(',')

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'NOSCRIPT', 'CANVAS'])
const SVG_NS = 'http://www.w3.org/2000/svg'

// Containers holding user-generated names, file paths, code, or i18n switchers.
const SKIP_ANCESTOR_SELECTOR = [
  '[data-i18n-ignore]',
  'script',
  'style',
  'textarea',
  'code',
  'pre',
  '.pg-project-tab-name',
  '.pg-welcome-project-name',
  '.pg-welcome-project-path',
  '.pg-welcome-project-icon',
  '.pg-project-option',
  '.cloth-name',
].join(',')

const LOCATION_TRANSLATABLE = new Set([
  'No Projects folder selected',
  'Folder access lasts for this tab only.',
  'Access required',
])

const SKIP_STRING_RE = /^[\s\d.,:;+\-*/%°×()[\]{}<>|&^~!?—–−•·#]+$/
const FILE_PATH_RE = /^(?:[A-Za-z]:\\|~\/|\/|\.\.?\/|https?:\/\/|file:\/\/)/
const HEX_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/
const PURE_UNIT_RE = /^[-+]?\d+(?:\.\d+)?\s*(?:px|cm|mm|m|in|%|°|fps|ms|s|MB|KB|GB|MiB|×|K|EV)$/i
const HAS_LATIN_RE = /[A-Za-z]/

/**
 * Pure translation function (testable outside browser DOM).
 * @param {string} raw
 * @param {Map<string, string>} dict
 * @param {Array<[RegExp, Function]>} rules
 * @param {((s: string) => string | null) | null} [contextLookup]
 * @returns {string}
 */
export function translateString(raw, dict, rules = [], contextLookup = null) {
  if (typeof raw !== 'string' || !raw) return raw
  const match = raw.match(/^(\s*)([\s\S]*?)(\s*)$/)
  if (!match) return raw
  const [, lead, core, trail] = match
  if (!core || !HAS_LATIN_RE.test(core)) return raw
  if (SKIP_STRING_RE.test(core) || FILE_PATH_RE.test(core) || HEX_COLOR_RE.test(core) || PURE_UNIT_RE.test(core)) {
    return raw
  }

  const lookup = (s) => contextLookup?.(s) || dict.get(s)
  const translated = translateCore(core, lookup, rules, 0)
  return translated === core ? raw : lead + translated + trail
}

function translateCore(core, lookup, rules, depth) {
  const exact = lookup(core)
  if (exact) return exact

  for (const [re, fn] of rules) {
    const m = core.match(re)
    if (m) {
      const res = fn(m, lookup, (sub) => (depth < 2 ? translateCore(sub, lookup, rules, depth + 1) : sub))
      if (res && res !== core) return res
    }
  }

  // Fallback for compound "A · B" strings where parts are individually known
  if (depth === 0 && core.includes(' · ')) {
    const parts = core.split(' · ')
    let changed = false
    const mapped = parts.map((part) => {
      const next = translateCore(part, lookup, rules, depth + 1)
      if (next !== part) changed = true
      return next
    })
    if (changed) return mapped.join(' · ')
  }

  // Fallback for common generated attribute suffixes ("X value", "X color", "X hex color", "X overlay")
  if (depth === 0) {
    const suffixMatch = core.match(/^(.+?)\s+(value|hex color|color|overlay)$/i)
    if (suffixMatch) {
      const base = lookup(suffixMatch[1]) || lookup(suffixMatch[1][0].toUpperCase() + suffixMatch[1].slice(1))
      if (base) {
        const tailMap = {value: '数值', 'hex color': '十六进制色值', color: '颜色', overlay: '叠加层'}
        return `${base}${tailMap[suffixMatch[2].toLowerCase()]}`
      }
    }
  }

  return core
}

function normalizeLocale(value) {
  if (!value || typeof value !== 'string') return null
  const lower = value.trim().toLowerCase()
  if (lower === 'en' || lower.startsWith('en-')) return 'en'
  if (lower === 'zh' || lower === 'zh-cn' || lower.startsWith('zh-hans') || lower.startsWith('zh-')) return 'zh-CN'
  return null
}

export function resolveInitialLocale(search = '', storage = null) {
  try {
    const params = new URLSearchParams(search)
    const fromQuery = normalizeLocale(params.get('lang') || params.get('locale'))
    if (fromQuery) return fromQuery
  } catch {}
  try {
    const stored = normalizeLocale(storage?.getItem(STORAGE_KEY))
    if (stored) return stored
  } catch {}
  return DEFAULT_LOCALE
}

function createGlobeSvg() {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '1.8')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  const circle = document.createElementNS(SVG_NS, 'circle')
  circle.setAttribute('cx', '12')
  circle.setAttribute('cy', '12')
  circle.setAttribute('r', '10')
  const p1 = document.createElementNS(SVG_NS, 'path')
  p1.setAttribute('d', 'M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20')
  const p2 = document.createElementNS(SVG_NS, 'path')
  p2.setAttribute('d', 'M2 12h20')
  svg.append(circle, p1, p2)
  return svg
}

function pruneNestedRoots(elements) {
  if (elements.size <= 1) return [...elements]
  const out = []
  for (const el of elements) {
    let p = el.parentElement
    let covered = false
    while (p) {
      if (elements.has(p)) {
        covered = true
        break
      }
      p = p.parentElement
    }
    if (!covered) out.push(el)
  }
  return out
}

export function startDomI18n({dict, rules}) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null

  const reverseDict = new Map()
  for (const [en, zh] of dict.entries()) {
    if (!reverseDict.has(zh)) reverseDict.set(zh, en)
  }

  let locale = resolveInitialLocale(window.location?.search || '', window.localStorage)
  let applying = false
  let activeTabCache = ''
  let originalTitle = document.title
  let lastAppliedTitle = ''

  // Bounded translation cache to avoid re-running 140+ regex rules on repeated labels
  const translateCache = new Map()
  const MAX_CACHE = 4096

  const textOriginals = new WeakMap()
  const textApplied = new WeakMap()
  const attrOriginals = new WeakMap()
  const attrApplied = new WeakMap()
  const searchOriginals = new WeakMap()
  const settingsWired = new WeakSet()

  function refreshActiveTab() {
    activeTabCache = document.querySelector('.mode-tabs [aria-pressed="true"]')?.dataset?.id || ''
  }

  function contextOverrideFor(core, el) {
    if (!AMBIGUOUS_KEYS.has(core)) return null
    if (el) {
      if (core === 'Idle' || core === 'Frame') {
        if (el.closest?.('.preview-diagnostics')) return core === 'Idle' ? '空闲' : '帧耗时'
      }
      if (core === 'Ring' && el.closest?.('.digit-library, .digit-measure, .hand-detail')) {
        return '无名指'
      }
    }
    if (activeTabCache && TAB_OVERRIDES[activeTabCache]?.[core]) {
      return TAB_OVERRIDES[activeTabCache][core]
    }
    return null
  }

  function translateCached(raw, el) {
    if (locale !== 'zh-CN' || !raw || !HAS_LATIN_RE.test(raw)) return raw
    const trimmed = raw.trim()
    if (!trimmed) return raw

    // Fast path for ambiguous single words that depend on element/tab context
    if (AMBIGUOUS_KEYS.has(trimmed)) {
      const ov = contextOverrideFor(trimmed, el)
      if (ov) return raw.replace(trimmed, ov)
    }

    const cacheKey = `${activeTabCache}\0${raw}`
    let hit = translateCache.get(cacheKey)
    if (hit !== undefined) return hit

    hit = translateString(raw, dict, rules, (s) => contextOverrideFor(s, el))
    if (translateCache.size >= MAX_CACHE) translateCache.clear()
    translateCache.set(cacheKey, hit)
    return hit
  }

  function applyDocumentLang() {
    if (document.documentElement.lang !== locale) document.documentElement.lang = locale
    if (document.documentElement.dataset.locale !== locale) document.documentElement.dataset.locale = locale
    const currentTitle = document.title
    if (currentTitle !== lastAppliedTitle) {
      originalTitle = reverseDict.get(currentTitle) || currentTitle
    }
    const nextTitle = locale === 'zh-CN' ? translateCached(originalTitle, null) : originalTitle
    if (document.title !== nextTitle) {
      lastAppliedTitle = nextTitle
      document.title = nextTitle
    } else {
      lastAppliedTitle = currentTitle
    }
  }

  function isSkippedElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return true
    if (SKIP_TAGS.has(el.tagName)) return true
    if (el.hasAttribute('data-i18n-ignore')) return true
    if (el.namespaceURI === SVG_NS && el.tagName !== 'title') return true
    if (el.closest(SKIP_ANCESTOR_SELECTOR)) return true
    return false
  }

  function isVisualOverlayTarget(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return false
    try {
      return el.matches(VISUAL_OVERLAY_SELECTORS)
    } catch {
      return false
    }
  }

  function syncVisualOverlay(el) {
    const raw = (el.textContent || '').trim()
    if (!raw || locale !== 'zh-CN') {
      if (el.hasAttribute('data-i18n-label')) el.removeAttribute('data-i18n-label')
      if (el.classList.contains('i18n-visual')) el.classList.remove('i18n-visual')
      return
    }
    const translated = translateCached(raw, el)
    if (translated && translated !== raw) {
      if (!el.classList.contains('i18n-visual')) el.classList.add('i18n-visual')
      if (el.getAttribute('data-i18n-label') !== translated) el.setAttribute('data-i18n-label', translated)
    } else {
      if (el.hasAttribute('data-i18n-label')) el.removeAttribute('data-i18n-label')
      if (el.classList.contains('i18n-visual')) el.classList.remove('i18n-visual')
    }
  }

  function processTextNode(node) {
    const parent = node.parentElement
    if (!parent) return
    if (SKIP_TAGS.has(parent.tagName)) return
    if (parent.closest(SKIP_ANCESTOR_SELECTOR)) return

    if (parent.closest('.pg-project-location')) {
      const txt = (node.nodeValue || '').trim()
      if (!LOCATION_TRANSLATABLE.has(txt) && !reverseDict.has(txt)) return
    }

    if (isVisualOverlayTarget(parent)) {
      syncVisualOverlay(parent)
      return
    }

    const current = node.nodeValue ?? ''
    if (!current.trim()) return

    if (!textOriginals.has(node)) {
      const recovered = reverseDict.get(current.trim())
      textOriginals.set(node, recovered ? current.replace(current.trim(), recovered) : current)
    } else if (textApplied.has(node) && current !== textApplied.get(node)) {
      const recovered = reverseDict.get(current.trim())
      textOriginals.set(node, recovered ? current.replace(current.trim(), recovered) : current)
    }

    const orig = textOriginals.get(node)
    const next = locale === 'zh-CN' ? translateCached(orig, parent) : orig
    textApplied.set(node, next)
    if (node.nodeValue !== next) {
      node.nodeValue = next
    }
  }

  function translateSingleAttr(el, attr) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) return
    if (!el.hasAttribute(attr)) return
    if (el.closest('[data-i18n-ignore]')) return

    const current = el.getAttribute(attr)
    if (!current) return

    // Protect upstream querySelector('select[aria-label="Pose"]') and '[aria-label="Selected joint"]'
    if (attr === 'aria-label' && el.tagName === 'SELECT' && PROTECTED_ARIA_SELECTORS.has(current)) return

    let origMap = attrOriginals.get(el)
    if (attr === 'aria-label' && el.tagName === 'SELECT' && origMap && PROTECTED_ARIA_SELECTORS.has(origMap.get(attr))) return

    // Skip user project titles and high-frequency 60fps elements (translated on hover only for title)
    if (attr === 'title' && el.matches('.pg-project-tab-name, .pg-welcome-project-row, .pg-project-option, .pg-swatch')) return

    let appliedMap = attrApplied.get(el)
    if (!origMap) {
      origMap = new Map()
      attrOriginals.set(el, origMap)
    }
    if (!appliedMap) {
      appliedMap = new Map()
      attrApplied.set(el, appliedMap)
    }

    if (!origMap.has(attr) || (appliedMap.has(attr) && current !== appliedMap.get(attr))) {
      const recovered = reverseDict.get(current.trim())
      origMap.set(attr, recovered || current)
    }

    const orig = origMap.get(attr)
    const next = locale === 'zh-CN' ? translateCached(orig, el) : orig
    appliedMap.set(attr, next)
    if (current !== next) {
      el.setAttribute(attr, next)
    }
  }

  // During tree walks, only translate attributes that are immediately visible or needed
  // for accessibility on key controls (placeholder, progressbar/dialog/nav/icon-only button aria-label).
  // `title` tooltips are translated lazily on pointerover/focusin to avoid 60fps ping-pong and
  // thousands of offscreen attribute mutations on large slider panels.
  function processElementAttrs(el) {
    if (el.hasAttribute('placeholder')) {
      translateSingleAttr(el, 'placeholder')
    }
    if (el.hasAttribute('aria-label')) {
      const tag = el.tagName
      if (
        tag === 'DIALOG' ||
        tag === 'PROGRESS' ||
        tag === 'NAV' ||
        tag === 'ASIDE' ||
        tag === 'SECTION' ||
        (tag === 'INPUT' && (el.type === 'search' || el.type === 'checkbox')) ||
        (tag === 'BUTTON' && el.classList.contains('tool')) ||
        (tag === 'BUTTON' && el.classList.contains('mode')) ||
        (tag === 'BUTTON' && el.classList.contains('pg-app-btn'))
      ) {
        translateSingleAttr(el, 'aria-label')
      }
    }
  }

  function syncBilingualRowSearch(root) {
    if (!root || root.nodeType !== Node.ELEMENT_NODE) return
    const rows = root.matches?.('.param,.axes,.sk-row,.read-row,.color-row')
      ? [root]
      : root.querySelectorAll('.param,.axes,.sk-row,.read-row,.color-row')
    for (const row of rows) {
      const labelEl = row.querySelector('label,.line-label,.metric-name')
      if (!searchOriginals.has(row)) {
        const rawLabel = labelEl?.firstChild?.nodeType === Node.TEXT_NODE
          ? (textOriginals.get(labelEl.firstChild) ?? labelEl.textContent)
          : (labelEl?.textContent || '')
        searchOriginals.set(row, {
          hadAttr: row.hasAttribute('data-search'),
          base: row.dataset.search || rawLabel || '',
        })
      }
      const meta = searchOriginals.get(row)
      if (locale === 'zh-CN') {
        const zhLabel = labelEl?.textContent || ''
        const combined = `${meta.base} ${zhLabel}`.trim()
        if (combined && row.dataset.search !== combined) {
          row.dataset.search = combined
        }
      } else if (meta.hadAttr) {
        if (row.dataset.search !== meta.base) row.dataset.search = meta.base
      } else if (row.hasAttribute('data-search')) {
        delete row.dataset.search
      }
    }
  }

  function wireBilingualSettingsSearch(dialog) {
    if (!dialog || settingsWired.has(dialog)) return
    const input = dialog.querySelector('.settings-rail input[type="search"]')
    const tree = dialog.querySelector('.settings-tree')
    const content = dialog.querySelector('.settings-content')
    if (!input || !tree || !content) return
    settingsWired.add(dialog)

    input.addEventListener('input', () => {
      const rawQuery = input.value.trim().toLowerCase()
      if (!rawQuery || /^[\x00-\x7F]+$/.test(rawQuery)) return
      const words = rawQuery.split(/\s+/).filter(Boolean)
      const items = [...tree.querySelectorAll('.settings-item')]
      const panels = [...content.querySelectorAll('.settings-page')]
      const groups = [...tree.querySelectorAll('.settings-group')]
      const empty = content.querySelector('.settings-empty')
      let firstVisibleBtn = null
      let activeStillVisible = false

      items.forEach((btn, i) => {
        const panel = panels[i]
        const groupBtn = btn.closest('.settings-list')?.previousElementSibling
        const haystack = [
          groupBtn?.textContent || '',
          btn.textContent || '',
          panel?.textContent || '',
        ].join(' ').toLowerCase()
        const visible = words.every((w) => haystack.includes(w))
        btn.hidden = !visible
        if (visible) {
          if (!firstVisibleBtn) firstVisibleBtn = btn
          if (btn.getAttribute('aria-current') === 'page') activeStillVisible = true
        }
      })

      for (const head of groups) {
        const list = head.nextElementSibling
        if (!list) continue
        const anyVisible = [...list.querySelectorAll('.settings-item')].some((b) => !b.hidden)
        head.hidden = !anyVisible
        head.setAttribute('aria-expanded', String(anyVisible))
        list.hidden = !anyVisible
      }

      if (empty) empty.hidden = !!firstVisibleBtn
      if (firstVisibleBtn && !activeStillVisible) {
        firstVisibleBtn.click()
      } else if (!firstVisibleBtn) {
        for (const p of panels) p.hidden = true
      }
    })
  }

  function updateSwitcherLabels() {
    const isZh = locale === 'zh-CN'
    const labelText = isZh ? '中文' : 'EN'
    const tipText = isZh ? '切换界面语言 (简体中文 / English)' : 'Switch interface language (English / 简体中文)'
    for (const btn of document.querySelectorAll('[data-i18n-switcher="toggle"]')) {
      const span = btn.querySelector('span')
      if (span && span.textContent !== labelText) span.textContent = labelText
      if (btn.title !== tipText) btn.title = tipText
      if (btn.getAttribute('aria-label') !== tipText) btn.setAttribute('aria-label', tipText)
    }
    const headingText = isZh ? '界面语言' : 'Interface language'
    const hintText = isZh ? '即时切换界面语言，不影响当前角色编辑状态。' : 'Switch the interface language immediately without reloading.'
    for (const seg of document.querySelectorAll('[data-i18n-switcher="segmented"]')) {
      const heading = seg.querySelector('h3')
      const hint = seg.querySelector('.hint')
      if (heading && heading.textContent !== headingText) heading.textContent = headingText
      if (hint && hint.textContent !== hintText) hint.textContent = hintText
      for (const b of seg.querySelectorAll('button[data-lang]')) {
        const pressed = String(b.dataset.lang === locale)
        if (b.getAttribute('aria-pressed') !== pressed) b.setAttribute('aria-pressed', pressed)
      }
    }
  }

  function makeToggleButton(cls) {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = cls
    btn.dataset.i18nIgnore = ''
    btn.dataset.i18nSwitcher = 'toggle'
    const label = document.createElement('span')
    btn.append(createGlobeSvg(), label)
    btn.onclick = () => toggleLocale()
    return btn
  }

  function ensureSwitchers(scope = document) {
    let mounted = false

    // 1. Editor top bar
    const appActions = scope.matches?.('.pg-app-actions') ? scope : scope.querySelector?.('.pg-app-actions')
    if (appActions && !appActions.querySelector('[data-i18n-switcher="toggle"]')) {
      const btn = makeToggleButton('pg-app-btn i18n-lang-btn')
      const settingsBtn = appActions.querySelector('[aria-label="Settings"], [aria-label="设置"]')
      if (settingsBtn) settingsBtn.before(btn)
      else appActions.append(btn)
      mounted = true
    }

    // 2. Welcome launcher footer
    const welcomeFoot = scope.matches?.('.pg-welcome-foot') ? scope : scope.querySelector?.('.pg-welcome-foot')
    if (welcomeFoot && !welcomeFoot.querySelector('[data-i18n-switcher="toggle"]')) {
      welcomeFoot.append(makeToggleButton('i18n-welcome-lang'))
      mounted = true
    }

    // 3. Settings -> Editor page
    const settingsEditor = scope.matches?.('.settings-editor') ? scope : scope.querySelector?.('.settings-editor')
    if (settingsEditor && !settingsEditor.querySelector('[data-i18n-switcher="segmented"]')) {
      const block = document.createElement('div')
      block.className = 'i18n-settings-block'
      block.dataset.i18nIgnore = ''
      block.dataset.i18nSwitcher = 'segmented'

      const h3 = document.createElement('h3')
      const choose = document.createElement('div')
      choose.className = 'choose'
      choose.setAttribute('role', 'group')

      for (const [id, text] of [['zh-CN', '简体中文'], ['en', 'English']]) {
        const b = document.createElement('button')
        b.type = 'button'
        b.dataset.lang = id
        const s = document.createElement('span')
        s.textContent = text
        b.append(s)
        b.onclick = () => setLocale(id)
        choose.append(b)
      }

      const hint = document.createElement('p')
      hint.className = 'hint'
      block.append(h3, choose, hint)
      settingsEditor.prepend(block)
      mounted = true
    }

    // 4. Settings dialog bilingual search
    const settingsDialog = scope.matches?.('dialog.settings-window') ? scope : scope.querySelector?.('dialog.settings-window')
    if (settingsDialog) wireBilingualSettingsSearch(settingsDialog)

    // 5. Fallback pack-message panel
    const packPanel = scope.matches?.('.pack-message') ? scope : scope.querySelector?.('.pack-message')
    if (packPanel && !packPanel.querySelector('[data-i18n-switcher="toggle"]')) {
      const wrap = document.createElement('div')
      wrap.className = 'i18n-pack-lang'
      wrap.dataset.i18nIgnore = ''
      wrap.append(makeToggleButton('i18n-welcome-lang'))
      packPanel.append(wrap)
      mounted = true
    }

    // 6. Body Studio / Face Studio secondary entrypoints
    const bodyHeader = scope.querySelector?.('#app[data-entry="body"] > header, #app[data-entry="lab"] > header')
    if (bodyHeader && !bodyHeader.querySelector('[data-i18n-switcher="toggle"]')) {
      bodyHeader.append(makeToggleButton('i18n-welcome-lang'))
      mounted = true
    }

    if (mounted) updateSwitcherLabels()
  }

  const treeFilter = {
    acceptNode(node) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (SKIP_TAGS.has(node.tagName)) return NodeFilter.FILTER_REJECT
        if (node.hasAttribute('data-i18n-ignore')) return NodeFilter.FILTER_REJECT
        if (node.namespaceURI === SVG_NS && node.tagName !== 'svg' && node.tagName !== 'g' && node.tagName !== 'title') {
          return NodeFilter.FILTER_REJECT
        }
        if (node.namespaceURI === SVG_NS && node.tagName === 'svg' && !node.classList.contains('pg-nav-gizmo-sphere')) {
          return NodeFilter.FILTER_REJECT
        }
      }
      return NodeFilter.FILTER_ACCEPT
    },
  }

  function processTree(root) {
    if (!root) return
    if (root.nodeType === Node.TEXT_NODE) {
      processTextNode(root)
      return
    }
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return

    if (root.nodeType === Node.ELEMENT_NODE) {
      if (isSkippedElement(root)) return
      processElementAttrs(root)
      if (isVisualOverlayTarget(root)) {
        syncVisualOverlay(root)
      }
    }

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, treeFilter)
    let node
    while ((node = walker.nextNode())) {
      if (node.nodeType === Node.TEXT_NODE) {
        processTextNode(node)
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        processElementAttrs(node)
        if (isVisualOverlayTarget(node)) {
          syncVisualOverlay(node)
        }
      }
    }

    if (root.nodeType === Node.ELEMENT_NODE) {
      syncBilingualRowSearch(root)
      // Only probe switcher mount points on dialogs, headers, footers, or top-level app containers
      const tag = root.tagName
      if (tag === 'DIALOG' || tag === 'HEADER' || tag === 'MAIN' || tag === 'BODY' ||
          root.classList.contains('pg-project-topbar') || root.classList.contains('pg-app-actions') ||
          root.classList.contains('pg-welcome-panel') || root.classList.contains('settings-editor') ||
          root.classList.contains('pack-message')) {
        ensureSwitchers(root)
      }
    } else if (root.nodeType === Node.DOCUMENT_NODE && document.body) {
      syncBilingualRowSearch(document.body)
      ensureSwitchers(document)
    }
  }

  function runSafe(fn) {
    if (applying) return
    applying = true
    try {
      fn()
    } finally {
      // Discard mutations generated by our own localization writes so the
      // MutationObserver never self-triggers another microtask pass.
      observer.takeRecords()
      applying = false
    }
  }

  function applyAll() {
    runSafe(() => {
      refreshActiveTab()
      applyDocumentLang()
      if (document.body) {
        processTree(document.body)
        // On explicit locale switch, also restore/re-translate any previously translated title attributes
        if (locale === 'en') {
          for (const el of document.querySelectorAll('[title]')) {
            if (attrOriginals.has(el)) translateSingleAttr(el, 'title')
          }
        }
      }
      updateSwitcherLabels()
    })
  }

  function setLocale(next) {
    const normalized = normalizeLocale(next) || DEFAULT_LOCALE
    if (normalized === locale) return locale
    locale = normalized
    translateCache.clear()
    try {
      window.localStorage.setItem(STORAGE_KEY, locale)
    } catch {}
    applyAll()
    window.dispatchEvent(new CustomEvent('humanoit-locale-changed', {detail: {locale}}))
    return locale
  }

  function toggleLocale() {
    return setLocale(locale === 'zh-CN' ? 'en' : 'zh-CN')
  }

  // Translate `title` tooltips lazily on hover / focus so mounting 400+ sliders
  // or running 60fps preview updates costs 0ms and never ping-pongs with upstream code.
  function translateHoveredTooltip(event) {
    if (locale !== 'zh-CN') return
    const target = event.target?.closest?.('[title]')
    if (!target || target.closest('[data-i18n-ignore]')) return
    runSafe(() => {
      refreshActiveTab()
      translateSingleAttr(target, 'title')
    })
  }
  document.addEventListener('pointerover', translateHoveredTooltip, {passive: true, capture: true})
  document.addEventListener('focusin', translateHoveredTooltip, {passive: true, capture: true})

  // Observe DOM additions & text updates (no global `attributes` loop on `title`!).
  const observer = new MutationObserver((records) => {
    if (applying) return
    runSafe(() => {
      refreshActiveTab()
      let titleChanged = false
      const dirtyElements = new Set()
      const dirtyTexts = new Set()
      const dirtyVisuals = new Set()

      for (const rec of records) {
        if (rec.type === 'characterData') {
          if (rec.target.parentElement?.tagName === 'TITLE') {
            titleChanged = true
          } else {
            dirtyTexts.add(rec.target)
          }
        } else if (rec.type === 'attributes') {
          if (rec.target.nodeType === Node.ELEMENT_NODE) {
            translateSingleAttr(rec.target, rec.attributeName)
          }
        } else if (rec.type === 'childList') {
          if (rec.target.nodeName === 'TITLE') {
            titleChanged = true
            continue
          }
          if (rec.target.nodeType === Node.ELEMENT_NODE && isVisualOverlayTarget(rec.target)) {
            dirtyVisuals.add(rec.target)
            continue
          }
          for (const added of rec.addedNodes) {
            if (added.nodeType === Node.TEXT_NODE) {
              dirtyTexts.add(added)
            } else if (added.nodeType === Node.ELEMENT_NODE) {
              dirtyElements.add(added)
            }
          }
        }
      }

      if (titleChanged) applyDocumentLang()
      for (const el of dirtyVisuals) {
        if (el.isConnected) syncVisualOverlay(el)
      }
      for (const t of dirtyTexts) {
        if (t.isConnected) processTextNode(t)
      }
      for (const el of pruneNestedRoots(dirtyElements)) {
        if (el.isConnected) processTree(el)
      }
    })
  })

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['placeholder'],
  })

  // Initial pass
  applyAll()
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyAll, {once: true})
  }

  const api = {
    getLocale: () => locale,
    setLocale,
    toggleLocale,
    translate: (raw) => translateCached(raw, null),
    refresh: applyAll,
    disconnect: () => observer.disconnect(),
  }

  window.__humanoitI18n = api
  return api
}
