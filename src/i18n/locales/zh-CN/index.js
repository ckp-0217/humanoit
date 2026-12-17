import common from './common.js'
import body from './body.js'
import face from './face.js'
import eyes from './eyes.js'
import hair from './hair.js'
import extremities from './extremities.js'
import style from './style.js'
import clothing from './clothing.js'
import motion from './motion.js'

// Merge domain dictionaries into a single fast lookup Map.
// Common strings are applied last so core navigation/shell terms stay canonical.
const entries = [
  body,
  face,
  eyes,
  hair,
  extremities,
  style,
  clothing,
  motion,
  common,
]

export function buildZhCnDict() {
  const map = new Map()
  for (const group of entries) {
    for (const [key, value] of Object.entries(group)) {
      if (typeof value === 'string' && value.length) {
        map.set(key, value)
      }
    }
  }
  return map
}

export const zhCN = buildZhCnDict()
export default zhCN
