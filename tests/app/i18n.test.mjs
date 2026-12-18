import test from 'node:test'
import assert from 'node:assert/strict'
import {translateString, resolveInitialLocale, STORAGE_KEY, DEFAULT_LOCALE} from '../../src/i18n/engine.js'
import {PATTERN_RULES} from '../../src/i18n/patterns.js'
import {zhCN} from '../../src/i18n/locales/zh-CN/index.js'

const tr = (text) => translateString(text, zhCN, PATTERN_RULES)

test('zh-CN dictionary loads substantial clean entries across all domains', () => {
  assert.ok(zhCN.size > 1500, `expected > 1500 translations, got ${zhCN.size}`)
  for (const [en, zh] of zhCN.entries()) {
    assert.equal(typeof en, 'string')
    assert.equal(typeof zh, 'string')
    assert.ok(en.length > 0)
    assert.ok(zh.length > 0)
  }
})

test('exact navigation, workspace, settings and dialog translations resolve cleanly', () => {
  assert.equal(tr('Humanoit Editor'), 'Humanoit 编辑器')
  assert.equal(tr('Preparing the studio…'), '正在准备工作室…')
  assert.equal(tr('Presets'), '预设')
  assert.equal(tr('Body'), '身体')
  assert.equal(tr('Face'), '面部')
  assert.equal(tr('Eyes'), '眼睛')
  assert.equal(tr('Hair'), '头发')
  assert.equal(tr('Hands'), '手部')
  assert.equal(tr('Feet'), '足部')
  assert.equal(tr('Style'), '外观')
  assert.equal(tr('Clothing'), '服装')
  assert.equal(tr('Pose'), '姿势')
  assert.equal(tr('Dynamics'), '动力学')
  assert.equal(tr('Animation'), '动画')
  assert.equal(tr('Settings'), '设置')
  assert.equal(tr('Export'), '导出')
  assert.equal(tr('New Project'), '新建项目')
  assert.equal(tr('Show clothing'), '显示服装')
  assert.equal(tr('Show hair'), '显示头发')
  assert.equal(tr('Persp'), '透视')
  assert.equal(tr('Ortho'), '正交')
})

test('dynamic patterns, compound middot strings and whitespace preservation work', () => {
  assert.equal(tr(' Scale ranges by height'), ' 按身高缩放范围')
  assert.equal(tr('Petite · Humanoit Editor'), 'Petite · Humanoit 编辑器')
  assert.equal(tr('Reset Body'), '重置身体')
  assert.equal(tr('Reset Height to last save · 165.0 cm'), '将「高度」重置为上次保存 · 165.0 cm')
  assert.equal(
    translateString('Reset Height to last save · 165.0 cm', zhCN, PATTERN_RULES, (s) => (s === 'Height' ? '身高' : null)),
    '将「身高」重置为上次保存 · 165.0 cm'
  )
  assert.equal(tr('Double-click · Reset Height to starting point · 165.0 cm'), '双击 · 将「高度」重置为初始状态 · 165.0 cm')
  assert.equal(tr('Save changes to “MyChar” before continuing?'), '继续之前是否保存对“MyChar”的更改？')
  assert.equal(tr('Clear pins · 3'), '清除固定 · 3')
  assert.equal(tr('3 pinned · 2 auto'), '已固定 3 项 · 自动 2 项')
  assert.equal(tr('Baking cloth · 12 / 60'), '正在烘焙布料 · 12 / 60')
  assert.equal(tr('Front (+Z)'), '正面 (+Z)')
  assert.equal(tr('Drag to resize character editor · Double-click to reset'), '拖拽调整角色编辑器宽度 · 双击重置')
  assert.equal(tr('Version 0.1.0'), '版本 0.1.0')
  assert.equal(tr('Properties · Head'), '属性 · 头部')
  assert.equal(tr('Height value'), '高度数值')
  assert.equal(tr('Masculine/Feminine'), '男性化/女性化')
  assert.equal(tr('Muscularity'), '肌肉度')
  assert.equal(tr('Fat'), '体脂')
  assert.equal(tr('Front Interscye Length'), '前胸宽（Front Interscye）')
  assert.equal(tr('Bust Span'), '乳距（Bust Span）')
  assert.equal(tr('Underbust'), '下胸围')
  assert.equal(tr('Neck to Waist'), '前腰节长（Neck to Waist）')
  assert.equal(tr('Sole samples 886 / 886 · Finger contacts 0'), '脚底采样 886 / 886 · 手指接触 0')
  assert.equal(tr('Peak indentation 2.5 mm · 4× local detail'), '最大压痕 2.5 mm · 4× 局部细节')
  assert.equal(tr('Preset 001'), '预设 001')
  assert.equal(tr('Up to 4.2 GB'), '最多 4.2 GB')
  assert.equal(tr('clavicle l'), '左锁骨（clavicle l）')
  assert.equal(tr('upperarm correctiveRoot l'), '左上臂 修正根骨（upperarm correctiveRoot l）')
  assert.equal(tr('pinky 02 side out l'), '左小指 02 外侧（pinky 02 side out l）')
  assert.equal(tr('pinky 01 palmMid l'), '左小指 01 掌中（pinky 01 palmMid l）')
  assert.equal(tr('ankle fwd r'), '右脚踝 前侧（ankle fwd r）')
  assert.equal(tr('wrist inner l'), '左手腕 内侧（wrist inner l）')
  assert.equal(tr('Face parsing'), '面部解析（Face parsing）')
})

test('non-UI tokens such as numbers, units, hex colors and file paths stay untouched', () => {
  for (const raw of ['172.5', '100%', '2048 px', '#cc785c', '1.5×', 'C:\\Users\\test\\a.humanoit', '~/Humanoit/Projects', 'https://example.com', '—']) {
    assert.equal(tr(raw), raw)
  }
})

test('locale resolution prioritizes URL query over localStorage and defaults to zh-CN', () => {
  const store = new Map()
  const storage = {getItem: (k) => store.get(k) ?? null}
  assert.equal(resolveInitialLocale('', storage), DEFAULT_LOCALE)

  store.set(STORAGE_KEY, 'en')
  assert.equal(resolveInitialLocale('', storage), 'en')
  assert.equal(resolveInitialLocale('?lang=zh-CN', storage), 'zh-CN')

  store.set(STORAGE_KEY, 'zh-CN')
  assert.equal(resolveInitialLocale('?lang=en', storage), 'en')
})
