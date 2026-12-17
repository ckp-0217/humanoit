import './i18n.css'
import {startDomI18n} from './engine.js'
import {PATTERN_RULES} from './patterns.js'
import {zhCN} from './locales/zh-CN/index.js'

export const i18n = startDomI18n({
  dict: zhCN,
  rules: PATTERN_RULES,
})
