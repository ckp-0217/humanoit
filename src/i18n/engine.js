// Minimal-intrusion DOM localization engine for Humanoit.
// Translates rendered UI text & attributes via a lightweight MutationObserver layer
// without modifying upstream UI modules, while protecting logic-sensitive DOM nodes.

export const STORAGE_KEY = 'humanoit.ui.locale'
export const DEFAULT_LOCALE = 'zh-CN'

const PROTECTED_ARIA_SELECTORS = new Set(['Pose', 'Selected joint'])

// Context-sensitive overrides so short ambiguous English words always match their active panel.
const TAB_OVERRIDES = {
  Body: {Height: '身高'},
  Hands: {Ring: '无名指'},
  Feet: {Tapered: '渐短型（埃及脚）'},
  Face: {Bow: '唇峰', Tapered: '收尖', Center: '居中', Straight: '平直', Point: '控制点'},
  Eyes: {'New pattern': '随机纹理'},
  Hair: {Guides: '引导线', Center: '中分', Mask: '遮罩', Cut: '剪裁'},
  Clothing: {'New pattern': '新建版片', Bow: '蝴蝶结', Straight: '拉直', Cut: '裁切'},
  Dynamics: {Ring: '束环'},
  Animation: {Idle: '待机'},
}

function getContextOverride(core, el) {
  if (!el || !core) return null
  if (el.closest?.('.preview-diagnostics')) {
    if (core === 'Idle') return '空闲'
    if (core === 'Frame') return '帧耗时'
  }
  if (el.closest?.('.digit-library, .digit-measure, .hand-detail')) {
    if (core === 'Ring') return '无名指'
  }
  const activeTab = document.querySelector('.mode-tabs [aria-pressed="true"]')?.dataset?.id
  if (activeTab && TAB_OVERRIDES[activeTab]?.[core]) {
    return TAB_OVERRIDES[activeTab][core]
  }
  return null
}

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
  '.bal-mode button',
  '.bal-actions button > span',
  '.clothing-tools button > span',
  'dialog.groom-clean .groom-row button',
  '#app[data-entry="face"] aside > div > button',
].join(',')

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

const ATTR_NAMES = ['title', 'placeholder', 'aria-label']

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
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '1.8')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  const circle = document.createElementNS(ns, 'circle')
  circle.setAttribute('cx', '12')
  circle.setAttribute('cy', '12')
  circle.setAttribute('r', '10')
  const p1 = document.createElementNS(ns, 'path')
  p1.setAttribute('d', 'M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20')
  const p2 = document.createElementNS(ns, 'path')
  p2.setAttribute('d', 'M2 12h20')
  svg.append(circle, p1, p2)
  return svg
}

export function startDomI18n({dict, rules}) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null

  const reverseDict = new Map()
  for (const [en, zh] of dict.entries()) {
    if (!reverseDict.has(zh)) reverseDict.set(zh, en)
  }

  let locale = resolveInitialLocale(window.location?.search || '', window.localStorage)
  let applying = false
  let originalTitle = document.title
  let lastAppliedTitle = ''

  const textOriginals = new WeakMap()
  const textApplied = new WeakMap()
  const attrOriginals = new WeakMap()
  const attrApplied = new WeakMap()
  const searchOriginals = new WeakMap()
  const settingsWired = new WeakSet()

  const translate = (raw) => (locale === 'zh-CN' ? translateString(raw, dict, rules) : raw)

  function applyDocumentLang() {
    document.documentElement.lang = locale
    document.documentElement.dataset.locale = locale
    const currentTitle = document.title
    if (currentTitle !== lastAppliedTitle) {
      originalTitle = reverseDict.get(currentTitle) || currentTitle
    }
    const nextTitle = locale === 'zh-CN' ? translateString(originalTitle, dict, rules) : originalTitle
    if (document.title !== nextTitle) {
      lastAppliedTitle = nextTitle
      document.title = nextTitle
    } else {
      lastAppliedTitle = currentTitle
    }
  }

  function isSkippedNode(node) {
    const el = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement
    if (!el) return true
    if (el.closest(SKIP_ANCESTOR_SELECTOR)) return true
    // `.pg-project-location` holds dynamic folder paths, except known placeholder messages
    if (el.closest('.pg-project-location')) {
      const txt = (node.nodeType === Node.TEXT_NODE ? node.nodeValue : el.textContent || '').trim()
      if (!LOCATION_TRANSLATABLE.has(txt) && !reverseDict.has(txt)) return true
    }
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
    if (!raw) {
      el.removeAttribute('data-i18n-label')
      el.classList.remove('i18n-visual')
      return
    }
    if (locale !== 'zh-CN') {
      el.removeAttribute('data-i18n-label')
      el.classList.remove('i18n-visual')
      return
    }
    const translated = translateString(raw, dict, rules, (s) => getContextOverride(s, el))
    if (translated && translated !== raw) {
      if (!el.classList.contains('i18n-visual')) {
        const fs = window.getComputedStyle(el).fontSize
        if (fs && fs !== '0px') el.style.setProperty('--i18n-font-size', fs)
        el.classList.add('i18n-visual')
      }
      if (el.getAttribute('data-i18n-label') !== translated) {
        el.setAttribute('data-i18n-label', translated)
      }
    } else {
      el.removeAttribute('data-i18n-label')
      el.classList.remove('i18n-visual')
    }
  }

  function processTextNode(node) {
    if (isSkippedNode(node)) return
    const parent = node.parentElement
    if (!parent) return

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
    const next = locale === 'zh-CN' ? translateString(orig, dict, rules, (s) => getContextOverride(s, parent)) : orig
    textApplied.set(node, next)
    if (node.nodeValue !== next) {
      node.nodeValue = next
    }
  }

  function processAttributes(el) {
    if (el.nodeType !== Node.ELEMENT_NODE) return
    if (el.closest('[data-i18n-ignore]')) return

    let origMap = attrOriginals.get(el)
    let appliedMap = attrApplied.get(el)

    for (const attr of ATTR_NAMES) {
      if (!el.hasAttribute(attr)) continue
      const current = el.getAttribute(attr)
      if (!current) continue

      // Protect upstream querySelector('select[aria-label="Pose"]') and '[aria-label="Selected joint"]'
      if (attr === 'aria-label' && el.tagName === 'SELECT' && PROTECTED_ARIA_SELECTORS.has(current)) continue
      if (attr === 'aria-label' && el.tagName === 'SELECT' && origMap && PROTECTED_ARIA_SELECTORS.has(origMap.get(attr))) continue

      // Skip user project titles in project tabs & launcher rows
      if (attr === 'title' && el.matches('.pg-project-tab-name, .pg-welcome-project-row, .pg-project-option, .pg-swatch')) continue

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
      const next = locale === 'zh-CN' ? translateString(orig, dict, rules, (s) => getContextOverride(s, el)) : orig
      appliedMap.set(attr, next)
      if (current !== next) {
        el.setAttribute(attr, next)
      }
    }
  }

  function syncBilingualRowSearch(root) {
    if (!root || root.nodeType !== Node.ELEMENT_NODE) return
    const rows = root.matches?.('.param,.axes,.sk-row,.read-row,.color-row')
      ? [root]
      : [...root.querySelectorAll('.param,.axes,.sk-row,.read-row,.color-row')]
    for (const row of rows) {
      if (!searchOriginals.has(row)) {
        const labelEl = row.querySelector('label,.line-label,.metric-name')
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
        const zhLabel = row.querySelector('label,.line-label,.metric-name')?.textContent || ''
        const combined = `${meta.base} ${zhLabel}`.trim()
        if (combined && row.dataset.search !== combined) {
          row.dataset.search = combined
        }
      } else if (meta.hadAttr) {
        if (row.dataset.search !== meta.base) row.dataset.search = meta.base
      } else {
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

    // Bubble-phase listener runs right after upstream `input.oninput = filter`.
    // When the query contains non-ASCII characters (e.g. Chinese), enhance filtering
    // using live translated panel & button text so Settings search works in both languages.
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
    for (const btn of document.querySelectorAll('[data-i18n-switcher="toggle"]')) {
      const span = btn.querySelector('span')
      if (span) span.textContent = isZh ? '中文' : 'EN'
      btn.title = isZh ? '切换界面语言 (简体中文 / English)' : 'Switch interface language (English / 简体中文)'
      btn.setAttribute('aria-label', btn.title)
    }
    for (const seg of document.querySelectorAll('[data-i18n-switcher="segmented"]')) {
      const heading = seg.querySelector('h3')
      const hint = seg.querySelector('.hint')
      if (heading) heading.textContent = isZh ? '界面语言' : 'Interface language'
      if (hint) hint.textContent = isZh ? '即时切换界面语言，不影响当前角色编辑状态。' : 'Switch the interface language immediately without reloading.'
      for (const b of seg.querySelectorAll('button[data-lang]')) {
        b.setAttribute('aria-pressed', String(b.dataset.lang === locale))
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
    // 1. Editor top bar
    const appActions = scope.querySelector?.('.pg-app-actions') || (scope.matches?.('.pg-app-actions') ? scope : null)
    if (appActions && !appActions.querySelector('[data-i18n-switcher="toggle"]')) {
      const btn = makeToggleButton('pg-app-btn i18n-lang-btn')
      const settingsBtn = appActions.querySelector('[aria-label="Settings"], [aria-label="设置"]')
      if (settingsBtn) settingsBtn.before(btn)
      else appActions.append(btn)
    }

    // 2. Welcome launcher footer
    const welcomeFoot = scope.querySelector?.('.pg-welcome-foot') || (scope.matches?.('.pg-welcome-foot') ? scope : null)
    if (welcomeFoot && !welcomeFoot.querySelector('[data-i18n-switcher="toggle"]')) {
      welcomeFoot.append(makeToggleButton('i18n-welcome-lang'))
    }

    // 3. Settings -> Editor page
    const settingsEditor = scope.querySelector?.('.settings-editor') || (scope.matches?.('.settings-editor') ? scope : null)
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
    }

    // 4. Settings dialog bilingual search
    const settingsDialog = scope.querySelector?.('dialog.settings-window') || (scope.matches?.('dialog.settings-window') ? scope : null)
    if (settingsDialog) wireBilingualSettingsSearch(settingsDialog)

    // 5. Fallback pack-message panel
    const packPanel = scope.querySelector?.('.pack-message') || (scope.matches?.('.pack-message') ? scope : null)
    if (packPanel && !packPanel.querySelector('[data-i18n-switcher="toggle"]')) {
      const wrap = document.createElement('div')
      wrap.className = 'i18n-pack-lang'
      wrap.dataset.i18nIgnore = ''
      wrap.append(makeToggleButton('i18n-welcome-lang'))
      packPanel.append(wrap)
    }

    // 6. Body Studio / Face Studio secondary entrypoints
    const bodyHeader = scope.querySelector?.('#app[data-entry="body"] > header, #app[data-entry="lab"] > header')
    if (bodyHeader && !bodyHeader.querySelector('[data-i18n-switcher="toggle"]')) {
      bodyHeader.append(makeToggleButton('i18n-welcome-lang'))
    }

    updateSwitcherLabels()
  }

  function processTree(root) {
    if (!root) return
    if (root.nodeType === Node.TEXT_NODE) {
      processTextNode(root)
      return
    }
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return

    if (root.nodeType === Node.ELEMENT_NODE) {
      if (root.closest('[data-i18n-ignore]')) return
      processAttributes(root)
      if (isVisualOverlayTarget(root)) {
        syncVisualOverlay(root)
      }
    }

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT)
    let node
    while ((node = walker.nextNode())) {
      if (node.nodeType === Node.TEXT_NODE) {
        processTextNode(node)
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.hasAttribute('data-i18n-ignore')) continue
        processAttributes(node)
        if (isVisualOverlayTarget(node)) {
          syncVisualOverlay(node)
        }
      }
    }

    if (root.nodeType === Node.ELEMENT_NODE || root.nodeType === Node.DOCUMENT_NODE) {
      syncBilingualRowSearch(root.nodeType === Node.DOCUMENT_NODE ? document.body : root)
      ensureSwitchers(root)
    }
  }

  function runSafe(fn) {
    if (applying) return
    applying = true
    try {
      fn()
    } finally {
      applying = false
    }
  }

  function applyAll() {
    runSafe(() => {
      applyDocumentLang()
      if (document.body) processTree(document.body)
      updateSwitcherLabels()
    })
  }

  function setLocale(next) {
    const normalized = normalizeLocale(next) || DEFAULT_LOCALE
    if (normalized === locale) return locale
    locale = normalized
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

  // Observe all DOM updates (including dialogs, popovers, React portals, dynamic panels, and <title>)
  const observer = new MutationObserver((records) => {
    if (applying) return
    runSafe(() => {
      let titleChanged = false
      const dirtyElements = new Set()
      for (const rec of records) {
        if (rec.type === 'characterData') {
          if (rec.target.parentElement?.tagName === 'TITLE') {
            titleChanged = true
          } else {
            processTextNode(rec.target)
          }
        } else if (rec.type === 'attributes') {
          if (rec.target.nodeType === Node.ELEMENT_NODE) {
            processAttributes(rec.target)
          }
        } else if (rec.type === 'childList') {
          if (rec.target.nodeName === 'TITLE') {
            titleChanged = true
            continue
          }
          if (rec.target.nodeType === Node.ELEMENT_NODE && isVisualOverlayTarget(rec.target)) {
            syncVisualOverlay(rec.target)
          }
          for (const added of rec.addedNodes) {
            if (added.nodeType === Node.TEXT_NODE) {
              processTextNode(added)
            } else if (added.nodeType === Node.ELEMENT_NODE) {
              dirtyElements.add(added)
            }
          }
        }
      }
      if (titleChanged) applyDocumentLang()
      for (const el of dirtyElements) {
        if (el.isConnected) processTree(el)
      }
    })
  })

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTR_NAMES,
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
    translate,
    refresh: applyAll,
    disconnect: () => observer.disconnect(),
  }

  window.__humanoitI18n = api
  return api
}
