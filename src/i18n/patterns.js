// Dynamic / interpolated UI string translation rules for Simplified Chinese.
// Each rule receives `(text, lookup)` where `lookup(segment)` resolves exact dictionary terms.

const SIDE_MAP = {
  left: '左侧',
  right: '右侧',
  both: '双侧',
  Left: '左侧',
  Right: '右侧',
  Both: '双侧',
  front: '正面',
  back: '背面',
  side: '侧面',
  top: '顶部',
  bottom: '底部',
  Front: '正面',
  Back: '背面',
  Side: '侧面',
  Top: '顶部',
  Bottom: '底部',
}

const AREA_MAP = {
  'full body': '全身',
  head: '头部',
  face: '面部',
  eyes: '眼部',
  hands: '手部',
  feet: '足部',
  body: '身体',
  chest: '胸部',
  hips: '臀部',
  breasts: '胸部',
  glutes: '臀部',
  mouth: '嘴部',
  teeth: '牙齿',
  nose: '鼻子',
  brows: '眉毛',
  hair: '头发',
  left: '左侧',
  right: '右侧',
  both: '双侧',
  'character editor': '角色编辑器',
  inspector: '属性面板',
  'last save': '上次保存',
  'starting point': '初始状态',
  'both hands': '双手',
  'both feet': '双脚',
  'all fingernails and toenails': '所有手指甲和脚趾甲',
  fingernail: '手指甲',
  toenail: '脚趾甲',
  finger: '手指',
  toe: '脚趾',
  hand: '手部',
  foot: '足部',
  cloth: '布料',
  motion: '动作',
  voice: '语音',
  garment: '服装',
  outfit: '穿搭',
  pattern: '版片',
  skin: '皮肤',
  face: '面部',
}

function capLookup(segment, lookup) {
  if (!segment) return segment
  const direct = lookup(segment)
  if (direct) return direct
  const lower = segment.toLowerCase()
  if (AREA_MAP[lower]) return AREA_MAP[lower]
  if (SIDE_MAP[segment]) return SIDE_MAP[segment]
  const titled = segment[0].toUpperCase() + segment.slice(1)
  return lookup(titled) || segment
}

/** @type {Array<[RegExp, (m: RegExpMatchArray, lookup: (s: string) => string | undefined, translate: (s: string) => string) => string]>} */
export const PATTERN_RULES = [
  // Document title & Brand suffix
  [/^(.+) · Humanoit Editor$/, (m) => `${m[1]} · Humanoit 编辑器`],
  [/^Version (.+)$/, (m) => `版本 ${m[1]}`],

  // Slider / Control tooltips & reset messages
  [/^Double-click · (.+)$/, (m, _l, tr) => `双击 · ${tr(m[1])}`],
  [/^Reset (.+?) to (last save|starting point) · (.+)$/, (m, l) =>
    `将「${capLookup(m[1], l)}」重置为${capLookup(m[2], l)} · ${capLookup(m[3], l)}`],
  [/^Reset (.+?) shape to (.+)$/, (m, l) => `将${capLookup(m[1], l)}形态重置为${capLookup(m[2], l)}`],
  [/^Reset (.+?) shape for the selected side$/, (m, l) => `重置所选侧的${capLookup(m[1], l)}形态`],
  [/^Reset (.+?) to (.+)$/, (m, l) => `将「${capLookup(m[1], l)}」重置为${capLookup(m[2], l)}`],
  [/^Reset to last save · (.+)$/, (m) => `重置为上次保存 · ${m[1]}`],
  [/^Reset returns to (.+)$/, (m) => `重置将恢复到 ${m[1]}`],
  [/^Restore the whole project to (last save|starting point) · Undo to reverse$/, (m, l) =>
    `将整个项目恢复为${capLookup(m[1], l)} · 可用撤销还原`],
  [/^Restore (.+?) to (last save|starting point)$/, (m, l) =>
    `将${capLookup(m[1], l)}恢复为${capLookup(m[2], l)}`],
  [/^(.+?) restored to (last save|starting point) · Undo to bring back edits$/, (m, l) =>
    `${capLookup(m[1], l)}已恢复为${capLookup(m[2], l)} · 可用撤销找回编辑`],
  [/^(.+?) already matches the (last save|starting point)$/, (m, l) =>
    `${capLookup(m[1], l)}已与${capLookup(m[2], l)}一致`],
  [/^Reset (.+)$/, (m, l) => `重置${capLookup(m[1], l)}`],
  [/^Pin (.+?) group$/, (m, l) => `固定${capLookup(m[1], l)}分组`],
  [/^Pin (.+)$/, (m, l) => `固定 ${capLookup(m[1], l)}`],
  [/^Release (.+)$/, (m, l) => `取消固定 ${capLookup(m[1], l)}`],
  [/^Clear pins · (\d+)$/, (m) => `清除固定 · ${m[1]}`],
  [/^(\d+) pinned · (\d+) auto$/, (m) => `已固定 ${m[1]} 项 · 自动 ${m[2]} 项`],
  [/^(\d+) pinned$/, (m) => `已固定 ${m[1]} 项`],
  [/^(.+?) actual$/, (m) => `${m[1]} 实际值`],
  [/^Creator ([\d.]+(?: cm)?) · With sculpt ([\d.]+ cm)$/, (m) => `参数化 ${m[1]} · 含雕刻 ${m[2]}`],
  [/^Creator ([\d.]+(?: cm)?)$/, (m) => `参数化 ${m[1]}`],
  [/^With sculpt (.+)$/, (m) => `含雕刻 ${m[1]}`],

  // Resize handles, navigation & focus
  [/^Drag to resize (.+?) · Double-click to reset$/, (m, l) => `拖拽调整${capLookup(m[1], l)}宽度 · 双击重置`],
  [/^Resize (.+)$/, (m, l) => `调整${capLookup(m[1], l)}宽度`],
  [/^(Front|Back|Left|Right|Top|Bottom) \(([+−][XYZ])\)$/, (m, l) => `${capLookup(m[1], l)} (${m[2]})`],
  [/^Focus (.+)$/, (m, l) => `聚焦${capLookup(m[1], l)}`],
  [/^Frame (left|right|both) eye$/i, (m) => `框选${SIDE_MAP[m[1]] || m[1]}眼`],
  [/^Frame (\d+) \/ (\d+)$/, (m) => `帧 ${m[1]} / ${m[2]}`],
  [/^Frame (.+)$/, (m, l) => `框选${capLookup(m[1], l)}`],
  [/^Properties · (.+)$/, (m, l) => `属性 · ${capLookup(m[1], l)}`],
  [/^(.+?) tools$/, (m, l) => `${capLookup(m[1], l)}工具`],

  // Stepper / accessibility
  [/^Increase (.+)$/, (m, l) => `增大 ${capLookup(m[1], l)}`],
  [/^Decrease (.+)$/, (m, l) => `减小 ${capLookup(m[1], l)}`],
  [/^Position ([XYZ])$/, (m) => `位置 ${m[1]}`],
  [/^Twist · (.+)$/, (m) => `扭转 · ${m[1]}`],

  // Project / Dialogs / Modals / Toast
  [/^Save changes to “(.+)” before continuing\?$/, (m) => `继续之前是否保存对“${m[1]}”的更改？`],
  [/^Your current draft stays open\. The saved copy of “(.+)” will be removed from this browser\.$/, (m) =>
    `当前草稿会保持打开。“${m[1]}”的浏览器保存副本将被移除。`],
  [/^Export (.+)$/, (m) => `导出 ${m[1]}`],
  [/^Close (.+)$/, (m, l) => `关闭 ${capLookup(m[1], l)}`],
  [/^Manage (.+)$/, (m) => `管理 ${m[1]}`],
  [/^(.+) options$/, (m) => `${m[1]} 选项`],
  [/^Compare with (.+)$/, (m) => `与 ${m[1]} 对比`],
  [/^Compare · (.+?)(\s+×)?$/, (m) => `对比 · ${m[1]}${m[2] || ''}`],
  [/^Applied (.+)$/, (m, l) => `已应用 ${capLookup(m[1], l)}`],
  [/^Applying (.+)…$/, (m, l) => `正在应用 ${capLookup(m[1], l)}…`],
  [/^Importing (.+)…$/, (m) => `正在导入 ${m[1]}…`],
  [/^Imported (.+)$/, (m) => `已导入 ${m[1]}`],
  [/^Opened (.+)$/, (m) => `已打开 ${m[1]}`],
  [/^Opening (.+)…$/, (m) => `正在打开 ${m[1]}…`],
  [/^Resetting (.+)…$/, (m, l) => `正在重置${capLookup(m[1], l)}…`],
  [/^Loaded (.+)$/, (m) => `已加载 ${m[1]}`],
  [/^Loading (.+)…$/, (m) => `正在加载 ${m[1]}…`],
  [/^Saved (.+) to the hair library$/, (m) => `已将 ${m[1]} 保存到发型库`],
  [/^Saved (.+) for all projects in this browser\.$/, (m) => `已为当前浏览器的所有项目保存 ${m[1]}。`],
  [/^Saved to (.+) in Clothing → Library\.$/, (m, l) => `已保存到“服装 → 素材库”中的${capLookup(m[1], l)}。`],
  [/^Saved as (.+)\.$/, (m) => `已另存为 ${m[1]}。`],
  [/^Saved (.+)$/, (m) => `已保存 ${m[1]}`],
  [/^Delete (.+) from library$/, (m) => `从库中删除 ${m[1]}`],
  [/^Delete “(.+)”\? Characters using this preset will keep their current (.+)\.$/, (m, l) =>
    `确定删除“${m[1]}”？使用该预设的角色将保留其当前的${capLookup(m[2], l)}。`],
  [/^Remove “(.+)” from (.+)\? The active face and saved copies will stay unchanged\.$/, (m, l) =>
    `从${capLookup(m[2], l)}中移除“${m[1]}”？当前面部与已保存副本不受影响。`],
  [/^Remove “(.+)” from (.+)\? The current lips and saved copies stay unchanged\.$/, (m, l) =>
    `从${capLookup(m[2], l)}中移除“${m[1]}”？当前唇形与已保存副本不受影响。`],
  [/^Remove “(.+)” from (.+)\? Saved projects keep their copies\.$/, (m, l) =>
    `从${capLookup(m[2], l)}中移除“${m[1]}”？已保存项目会保留其副本。`],
  [/^Remove “(.+)” from Recent\? This keeps the current hairstyle and any library copies\.$/, (m) =>
    `从最近记录中移除“${m[1]}”？当前发型与库中副本不受影响。`],
  [/^Remove “(.+)” from the hair library\? Saved projects will keep their copies\.$/, (m) =>
    `从发型库中移除“${m[1]}”？已保存项目会保留其副本。`],
  [/^Replace “(.+)” in (.+) with the current face\?$/, (m, l) =>
    `使用当前面部替换${capLookup(m[2], l)}中的“${m[1]}”？`],
  [/^Remove (.+) from this browser\? Saved projects keep their copies\.$/, (m) =>
    `从此浏览器中移除 ${m[1]}？已保存项目会保留其副本。`],
  [/^Update (.+) v([\d.]+) to (.+) v([\d.]+)\?$/, (m) => `将 ${m[1]} v${m[2]} 更新为 ${m[3]} v${m[4]}？`],
  [/^Untitled (\d+)$/, (m) => `未命名 ${m[1]}`],
  [/^(.+) copy$/, (m) => `${m[1]} 副本`],

  // Dynamic preview toolbar, Motion, Bake, Contacts, Sequence
  [/^Play (.+?) · 5 s loop · Change routine in Settings → Playback(.*)$/, (m, l, tr) =>
    `播放${capLookup(m[1], l)} · 5 秒循环 · 可在“设置 → 播放”中切换动作${m[2] ? tr(m[2]) : ''}`],
  [/^Baking (.+?) · (\d+) \/ (\d+)$/, (m, l) => `正在烘焙${capLookup(m[1], l)} · ${m[2]} / ${m[3]}`],
  [/^Baking frame (\d+) \/ (\d+)$/, (m) => `正在烘焙第 ${m[1]} / ${m[2]} 帧`],
  [/^Baking (.+)$/, (m, l) => `正在烘焙${capLookup(m[1], l)}`],
  [/^Solving contacts (\d+) \/ (\d+)$/, (m) => `正在解算接触 ${m[1]} / ${m[2]}`],
  [/^Key (\d+) \/ (\d+)$/, (m) => `关键帧 ${m[1]} / ${m[2]}`],
  [/^Reading (.+) sequence…$/, (m, l) => `正在读取${capLookup(m[1], l)}序列…`],
  [/^(\d+) samples · ([\d.]+) MiB before compression$/, (m) => `${m[1]} 帧采样 · 压缩前 ${m[2]} MiB`],
  [/^Opened the baked surface · ([\d.]+) MiB$/, (m) => `已打开烘焙表面 · ${m[1]} MiB`],
  [/^Baked surface · (.+?) fps$/, (m) => `烘焙表面 · ${m[1]} fps`],
  [/^Clear keys \((\d+)\)$/, (m) => `清除关键帧 (${m[1]})`],
  [/^Peak indentation ([\d.]+) mm(.*)$/, (m) => `最大压痕 ${m[1]} mm${m[2].replace('4× local detail', '4× 局部细节')}`],
  [/^Sole samples (\d+(?:\s*\/\s*\d+)?) · Finger contacts (\d+)$/, (m) => `脚底采样 ${m[1]} · 手指接触 ${m[2]}`],
  [/^Override (left|right) foot$/i, (m) => `覆盖${SIDE_MAP[m[1]] || m[1]}脚`],
  [/^Drag on the skin to place the (.+?) ring\. Shift locks the segment\.$/, (m, l) =>
    `在皮肤上拖拽放置${capLookup(m[1], l)}束环，按住 Shift 锁定该区段。`],
  [/^Drag on the skin to place the (.+?)\. Alt-drag to orbit\.$/, (m, l) =>
    `在皮肤上拖拽以放置${capLookup(m[1], l)}，按住 Alt 拖拽可旋转视角。`],
  [/^(\d+(?:\.\d+)?)% from crown$/, (m) => `距头顶 ${m[1]}%`],
  [/^Preset (\d+)$/, (m) => `预设 ${m[1]}`],
  [/^(.+?) · (L|R)$/, (m, l) => {
    const base = capLookup(m[1], l)
    return base !== m[1] ? `${base} · ${m[2] === 'L' ? '左' : '右'}` : m[0]
  }],
  [/^Polish applies to (both hands|both feet|all fingernails and toenails)\. (.+)$/, (m, l) => {
    const tail = m[2]
      .replace('Adjust the free edge, tilt and taper in each finger section.', '可在各手指分区中调节游离缘、倾角与收尖。')
      .replace('Adjust raised plates in each toe section.', '可在各脚趾分区中调节立体甲片。')
      .replace('Hosiery hides the plates.', '穿丝袜时会遮挡甲片。')
    return `甲油将应用于${capLookup(m[1], l)}。${tail}`
  }],
  [/^Local polish affects only the selected raised (fingernail|toenail)s\. Set it to zero to use the shared polish\.$/, (m, l) =>
    `局部甲油仅作用于所选的立体${capLookup(m[1], l)}；设为 0 则使用全局共享甲油。`],
  [/^(\d+) bounces$/, (m) => `${m[1]} 次反弹`],
  [/^Height ([\d.]+) cm(.*)$/, (m, _l, tr) => `身高 ${m[1]} cm${m[2] ? tr(m[2]) : ''}`],
  [/^Scale ([\d.]+×?)$/, (m) => `缩放 ${m[1]}`],

  // Companion, Packages, MCP, API keys
  [/^Enable (.+)$/, (m, l) => `启用 ${capLookup(m[1], l)}`],
  [/^(.+) API key$/, (m) => `${m[1]} API 密钥`],
  [/^Local connection · Port (\d+)$/, (m) => `本地连接 · 端口 ${m[1]}`],
  [/^(.+) · Disconnect AI assistant$/, (m, _l, tr) => `${tr(m[1])} · 断开 AI 助手`],
  [/^Allow (.+) to open panels and change hair and garment colors in this project\?$/, (m, l) =>
    `允许${capLookup(m[1], l)}在此项目中打开面板并更改发色和服装颜色？`],
  [/^Copy (.+) command$/, (m) => `复制 ${m[1]} 命令`],
  [/^([\d.]+) MB installer \+ up to ([\d.]+) MB of editor files after approval$/, (m) =>
    `${m[1]} MB 安装程序 + 批准后最多 ${m[2]} MB 编辑器文件`],
  [/^([\d.]+) MB installer · keeps existing packages$/, (m) => `${m[1]} MB 安装程序 · 保留已有资源包`],
  [/^Up to (.+) of editor files$/, (m) => `最多 ${m[1]} 编辑器文件`],
  [/^Up to ([\d.]+\s*(?:KB|MB|GB|MiB))$/, (m) => `最多 ${m[1]}`],
  [/^(.+) · v(\d+(?:\.\d+)*)$/, (m, l) => {
    const base = capLookup(m[1], l)
    return base !== m[1] ? `${base} · v${m[2]}` : m[0]
  }],
  [/^(.+?)Visual C\+\+ runtime(.*)$/, (m) => `${m[1]}Visual C++ 运行库${m[2]}`],
  [/^Companion installs the Oodle (.+?) decoder from Epic Games if needed\. Missing Python tools download separately\.$/, (m) =>
    `Companion 将在需要时自动安装来自 Epic Games 的 Oodle ${m[1]} 解码器；缺失的 Python 工具会单独下载。`],
  [/^Downloading (.+)$/, (m) => `正在下载 ${m[1]}`],
  [/^Verified (.+)$/, (m) => `已校验 ${m[1]}`],
  [/^Reused (.+)$/, (m) => `已复用缓存 ${m[1]}`],
  [/^Fitting (.+)$/, (m) => `正在拟合 ${m[1]}`],
  [/^Installing Python (.+)$/, (m) => `正在安装 Python ${m[1]}`],
  [/^(.+) · Optional$/, (m, l) => `${capLookup(m[1], l)} · 可选`],
  [/^(.+) · Packages$/, (m, l) => `${capLookup(m[1], l)} · 资源包`],

  // Clothing, Garments, Pattern draft
  [/^Hide (.+)$/, (m, l) => `隐藏 ${capLookup(m[1], l)}`],
  [/^Show (.+)$/, (m, l) => `显示 ${capLookup(m[1], l)}`],
  [/^Wear (.+) instead$/, (m, l) => `改穿 ${capLookup(m[1], l)}`],
  [/^Move (.+)$/, (m, l) => `移动 ${capLookup(m[1], l)}`],
  [/^Add (.+)$/, (m, l) => `添加 ${capLookup(m[1], l)}`],
  [/^(\d+) outfits$/, (m) => `${m[1]} 套穿搭`],
  [/^An outfit supports up to (\d+) garments\.$/, (m) => `单套穿搭最多支持 ${m[1]} 件服装。`],
  [/^A damage bake needs 1 to (\d+) marks\.$/, (m) => `破损烘焙需要 1 到 ${m[1]} 个标记。`],
  [/^Grid spacing ([\d.]+) mm · Scroll to zoom · Drag blank space to pan$/, (m) =>
    `网格间距 ${m[1]} mm · 滚轮缩放 · 拖拽空白处平移`],
  [/^Seam (.+?) · Δ ([\d.\-+]+) mm$/, (m) => `缝线 ${m[1]} · 差值 ${m[2]} mm`],
  [/^Seam (.+)$/, (m) => `缝线 ${m[1]}`],
  [/^Edge (.+)$/, (m) => `边缘 ${m[1]}`],
  [/^Contact\u3000(.+)$/, (m) => `接触　${m[1]}`],
  [/^Damage\u3000(.+)$/, (m) => `破损　${m[1]}`],
  [/^Peak stretch\u3000(.+)$/, (m) => `最大拉伸　${m[1]}`],
  [/^Ribbon tie · (.+)$/, (m, l) => `丝带系结 · ${capLookup(m[1], l)}`],
  [/^(.+) mirror$/, (m, l) => `${capLookup(m[1], l)}镜像`],
  [/^Test reset · (.+)$/, (m, l) => `测试已重置 · ${capLookup(m[1], l)}`],

  // Hair studio
  [/^Hair ready · ([\d,]+) strands$/, (m) => `头发已就绪 · ${m[1]} 根发丝`],
  [/^Settled ([\d,]+) strands against the current outfit$/, (m) => `已将 ${m[1]} 根发丝贴合至当前服装`],
  [/^Solving 20,000 strands · (\d+)%$/, (m) => `正在解算 20,000 根发丝 · ${m[1]}%`],
  [/^Preparing locks · (\d+)%$/, (m) => `正在准备发束 · ${m[1]}%`],
  [/^([\d,]+) guides · ([\d,]+) fibers · 24 points each$/, (m) => `${m[1]} 根引导线 · ${m[2]} 根发丝 · 每根 24 点`],
  [/^([\d,]+) locks · ([\d,]+) motion guides(.*)$/, (m) => `${m[1]} 束发簇 · ${m[2]} 根动态引导线${m[3]}`],
  [/^(\d+) of (\d+) selected guides in this section\.$/, (m) => `此分区包含 ${m[1]} / ${m[2]} 根所选引导线。`],
  [/^(\d+) guides?(.*)$/, (m, _l, tr) => `${m[1]} 根引导线${m[2] ? tr(m[2]) : ''}`],
  [/^Trimmed (\d+) strands?\.$/, (m) => `已修剪 ${m[1]} 根发丝。`],
  [/^Review designs \((\d+)\)$/, (m) => `查看设计方案 (${m[1]})`],
  [/^Earlier job · (\d+)%$/, (m) => `先前任务 · ${m[1]}%`],
  [/^Nano Banana · generating (.+?) of (\d+)…$/, (m) => `Nano Banana · 正在生成第 ${m[1]} / ${m[2]} 张…`],
  [/^SAFE-Hair runs locally(.*)\. Allow 1–2 minutes, or longer on the first run\.$/, (m) =>
    `SAFE-Hair 在本地运行${m[1]}，预计需要 1–2 分钟，首次运行可能更久。`],
  [/^([\d.]+)% removed · ([\d,]+) triangles kept\.(.*)$/, (m, _l, tr) =>
    `已移除 ${m[1]}% · 保留 ${m[2]} 个三角形。${m[3] ? ' ' + tr(m[3].trim()) : ''}`],
  [/^Switch to Strands to use (.+)\.$/, (m, l) => `请切换到“发丝”模式以使用${capLookup(m[1], l)}。`],
  [/^Added hold to (.+)$/, (m) => `已为 ${m[1]} 添加定型`],
  [/^Game hair exported · (.+)$/, (m) => `游戏发型已导出 · ${m[1]}`],
  [/^Put \.hair files in (.+), then refresh\.$/, (m) => `请将 .hair 文件放入 ${m[1]}，然后刷新。`],
  [/^Reconnect “(.+)” to see its hairstyles\.$/, (m) => `重新连接“${m[1]}”以查看其中的发型。`],
  [/^From (.+)\. Save edits to the library to keep a separate copy\.$/, (m) => `来自 ${m[1]}。将编辑保存到库中可保留独立副本。`],
  [/^Update “(.+)” or make a new group\.$/, (m) => `更新“${m[1]}”或创建新分组。`],
  [/^Install (.+) in the local MetaHuman pack to open this hairstyle\.$/, (m) =>
    `请在本地 MetaHuman 数据包中安装 ${m[1]} 以打开此发型。`],

  // Face / Precision / Balance / Solve / Lips / Reference
  [/^Control point · (\d+) \/ (\d+)$/, (m) => `控制点 · ${m[1]} / ${m[2]}`],
  [/^Detail layer · (\d+) \/ (\d+) points$/, (m) => `细节层 · ${m[1]} / ${m[2]} 个点`],
  [/^Applied edits · (\d+)$/, (m) => `已应用编辑 · ${m[1]}`],
  [/^Face options · (.+)$/, (m) => `面部选项 · ${m[1]}`],
  [/^Lip preset options · (.+)$/, (m) => `唇形预设选项 · ${m[1]}`],
  [/^This project has (\d+) lip presets\. Use My library or remove an unused preset\.$/, (m) =>
    `此项目已有 ${m[1]} 个唇形预设，请使用“我的库”或移除未使用的预设。`],
  [/^Face · (\d+) regions$/, (m) => `面部 · ${m[1]} 个区域`],
  [/^Face · (.+)$/, (m, l) => `面部 · ${capLookup(m[1], l)}`],
  [/^Body · (.+)$/, (m, l) => `身体 · ${capLookup(m[1], l)}`],
  [/^Hands · (.+)$/, (m, l) => `手部 · ${capLookup(m[1], l)}`],
  [/^Feet · (.+)$/, (m, l) => `足部 · ${capLookup(m[1], l)}`],
  [/^Clothing · (.+)$/, (m, l) => `服装 · ${capLookup(m[1], l)}`],
  [/^Makeup · (.+)$/, (m, l) => `妆容 · ${capLookup(m[1], l)}`],
  [/^Body source (\d+)(.*)$/, (m) => `体型源 ${m[1]}${m[2]}`],
  [/^Remove blend (\d+)(.*)$/, (m) => `移除混合 ${m[1]}${m[2]}`],
  [/^Remove face edit (\d+)(.*)$/, (m) => `移除面部编辑 ${m[1]}${m[2]}`],
  [/^Remove source (\d+)(.*)$/, (m) => `移除源 ${m[1]}${m[2]}`],
  [/^(.+?) side$/, (m, l) => `${capLookup(m[1], l)}侧`],
  [/^Chest ([\d.]+(?: \w+)?)  ·  Bust span ([\d.]+(?: \w+)?)$/, (m) => `胸围 ${m[1]}  ·  乳距 ${m[2]}`],
  [/^Hips ([\d.]+(?: \w+)?)  ·  Waist ([\d.]+(?: \w+)?)$/, (m) => `臀围 ${m[1]}  ·  腰围 ${m[2]}`],
  [/^Super 35 · (.+)$/, (m) => `Super 35 · ${m[1]}`],
  [/^Aim (.+) at view center$/, (m, l) => `将${capLookup(m[1], l)}对准视图中心`],
  [/^(.+) spotlight$/, (m, l) => `${capLookup(m[1], l)}聚光灯`],
  [/^Copy to (.+)$/, (m, l) => `复制到${capLookup(m[1], l)}`],
  [/^Clear (.+)$/, (m, l) => `清除${capLookup(m[1], l)}`],
  [/^Remove (.+) reference$/, (m, l) => `移除${capLookup(m[1], l)}参考图`],
  [/^Replace (.+) reference$/, (m, l) => `替换${capLookup(m[1], l)}参考图`],
  [/^Align (.+) reference$/, (m, l) => `对齐${capLookup(m[1], l)}参考图`],
  [/^Crop (.+) reference$/, (m, l) => `裁剪${capLookup(m[1], l)}参考图`],
  [/^Match camera to (.+) reference$/, (m, l) => `将相机匹配到${capLookup(m[1], l)}参考图`],
  [/^Loaded references from (.+)$/, (m) => `已从 ${m[1]} 加载参考图`],
  [/^That project has no (.+) references\.$/, (m, l) => `该项目没有${capLookup(m[1], l)}参考图。`],
  [/^Inspect (.+)$/, (m, l) => `检查${capLookup(m[1], l)}`],
  [/^(.+) reference · (.+)$/, (m, l) => `${capLookup(m[1], l)}参考图 · ${m[2]}`],
  [/^Check (.+) · Outline loss exceeds 0\.2 points$/, (m, l) => `检查${capLookup(m[1], l)} · 轮廓误差超过 0.2 点`],
  [/^Checking (.+) across views…$/, (m, l) => `正在跨视角检查${capLookup(m[1], l)}…`],
  [/^RMS gap ([\d.]+) → ([\d.]+) mm · Largest gap (.+?) ([\d.]+) mm(.*)$/, (m, l) =>
    `均方根误差 ${m[1]} → ${m[2]} mm · 最大误差 ${capLookup(m[3], l)} ${m[4]} mm${m[5] ? m[5].replace(' · Brows ', ' · 眉毛 ') : ''}`],
  [/^Largest gap from target is ([\d.]+) percentage points for (.+)\.$/, (m, l) =>
    `与目标最大偏差为 ${m[1]} 个百分点（${capLookup(m[2], l)}）。`],
  [/^Fitting RF · Pass (.+)$/, (m) => `正在拟合 RF · 第 ${m[1]} 轮`],
  [/^(\d+) sliders · (\d+) passes(.*)$/, (m, _l, tr) => `${m[1]} 个滑块 · ${m[2]} 轮${m[3] ? tr(m[3]) : ''}`],
  [/^Step (\d+) of 12 · ([\d.]+) mm on reserved points$/, (m) => `步骤 ${m[1]} / 12 · 保留点误差 ${m[2]} mm`],
  [/^Mark (\d+) of 7 · (.+)$/, (m, l) => `标记 ${m[1]} / 7 · ${capLookup(m[2], l)}`],
  [/^At limit · (.+)$/, (m, l) => `已达上限 · ${capLookup(m[1], l)}`],
  [/^Pick (.+)$/, (m, l) => `拾取${capLookup(m[1], l)}`],
  [/^(\d+) of (\d+) values mapped\. (\d+) texture references\.(.*)$/, (m) =>
    `已映射 ${m[1]} / ${m[2]} 个数值，${m[3]} 个贴图引用。${m[4]}`],
  [/^My presets · (\d+)$/, (m) => `我的预设 · ${m[1]}`],
  [/^Editing only the (left|right) side\.$/i, (m) => `当前仅编辑${SIDE_MAP[m[1]] || m[1]}。`],
  [/^Closest fit · (.+)$/, (m, l) => `最接近拟合 · ${capLookup(m[1], l)}`],
  [/^Overlap detected · (.+)$/, (m, l) => `检测到重叠 · ${capLookup(m[1], l)}`],
  [/^Remove (.+)$/, (m, l) => `移除 ${capLookup(m[1], l)}`],
  [/^Replace (.+) on (.+)$/, (m, l) => `替换${capLookup(m[2], l)}上的${capLookup(m[1], l)}`],
  [/^Replace (.+)$/, (m, l) => `替换 ${capLookup(m[1], l)}`],
  [/^Apply (.+) fit$/, (m, l) => `应用${capLookup(m[1], l)}拟合`],
  [/^Apply (.+)$/, (m, l) => `应用 ${capLookup(m[1], l)}`],
  [/^(.+) · (.+) applied$/, (m, l) => `${capLookup(m[1], l)} · 已应用${capLookup(m[2], l)}`],
  [/^(.+) presets$/, (m, l) => `${capLookup(m[1], l)}预设`],
  [/^(.+) identity$/, (m, l) => `${capLookup(m[1], l)}形态身份`],
  [/^(.+) stack$/, (m, l) => `${capLookup(m[1], l)}图层栈`],
  [/^(.+) tip$/, (m, l) => `${capLookup(m[1], l)}尖端`],
  [/^(.+) curve$/, (m, l) => {
    const base = l(m[1]) || l(m[1][0].toUpperCase() + m[1].slice(1))
    return base ? `${base}曲线` : m[0]
  }],
  [/^(.+) load$/, (m, l) => `${capLookup(m[1], l)}载荷`],
  [/^(.+) sequence$/, (m, l) => `${capLookup(m[1], l)}序列`],
  [/^(.+) animation type$/, (m, l) => `${capLookup(m[1], l)}动画类型`],
  [/^(.+) animation$/, (m, l) => `${capLookup(m[1], l)}动画`],
  [/^Download (.+)$/, (m, l) => `下载 ${capLookup(m[1], l)}`],
  [/^Delete (.+)$/, (m, l) => `删除 ${capLookup(m[1], l)}`],
  [/^Save (.+) as a reusable (.+) preset$/, (m, l) => `将${capLookup(m[1], l)}保存为可复用${capLookup(m[2], l)}预设`],
  [/^Save (.+)$/, (m, l) => `保存 ${capLookup(m[1], l)}`],
  [/^File height ([\d.]+) cm · ×([\d.]+)$/, (m) => `文件身高 ${m[1]} cm · ×${m[2]}`],
  [/^Review (\d+) points · (\d+) contours$/, (m) => `复核 ${m[1]} 个点 · ${m[2]} 条轮廓线`],
  [/^Using (.+?) · 1 of (\d+) surfaces$/, (m) => `使用 ${m[1]} · 共 ${m[2]} 个表面中的第 1 个`],
  [/^Working copy from (\d+) points$/, (m) => `基于 ${m[1]} 个点的工作副本`],
  [/^(\d+) iterations · ([\d.]+) s$/, (m) => `${m[1]} 次迭代 · ${m[2]} 秒`],
  [/^(\d+) paired · Edit head points$/, (m) => `已配对 ${m[1]} 组 · 编辑头部点位`],
  [/^(\d+) steps$/, (m) => `${m[1]} 步`],
  [/^Contours · (\d+)$/, (m) => `轮廓线 · ${m[1]}`],
  [/^Placed · (\d+)$/, (m) => `已放置 · ${m[1]}`],
  [/^(.+) · (\d+) targets$/, (m, l) => `${capLookup(m[1], l)} · ${m[2]} 个目标`],
  [/^Body normal and cavity · 1002 · (.+)$/, (m, l) => `身体法线与凹腔 · 1002 · ${capLookup(m[1], l)}`],
  [/^Loading body texture (.+)…$/, (m) => `正在加载身体贴图 ${m[1]}…`],
  [/^Body texture (.+) unavailable\. Showing (.+)\.$/, (m, l) => `身体贴图 ${m[1]} 不可用，当前显示${capLookup(m[2], l)}。`],
  [/^(.+) is unavailable\. Download it in Packages or choose Procedural before baking\.$/, (m) =>
    `${m[1]} 不可用，请在“资源包”中下载或在烘焙前选择“程序化”。`],
  [/^Rig ready · (.+)$/, (m, l) => `绑定已就绪 · ${capLookup(m[1], l)}`],
  [/^Missing committed surface for “(.+)”\. Reopen this garment before exporting\.$/, (m) =>
    `缺少“${m[1]}”的已确认表面，请在导出前重新打开该服装。`],
  [/^(.+) · Esc to cancel$/, (m, _l, tr) => `${tr(m[1])} · 按 Esc 取消`],
  [/^(.+) · Undo to restore$/, (m, _l, tr) => `${tr(m[1])} · 可用撤销还原`],
  [/^(.+) fitted · Undo to restore the previous shape\.$/, (m, l) =>
    `已拟合${capLookup(m[1], l)} · 可用撤销恢复先前形态。`],
  [/^Fitted (.+)$/, (m, l) => `已拟合 ${capLookup(m[1], l)}`],

  // MetaHuman skeleton joint display names (Pose -> Skeleton dropdown, preserving original name in parens)
  [/^(root|pelvis|spine|neck|head|clavicle|upperarm|lowerarm|forearm|hand|wrist|elbow|bicep|thigh|calf|knee|ankle|foot|ball|thumb|index|middle|ring|pinky|bigtoe|indextoe|middletoe|ringtoe|littletoe)((?: [a-zA-Z0-9]+)*)$/, (m) => {
    const boneMap = {
      root: '根骨骼', pelvis: '骨盆', spine: '脊柱', neck: '颈部', head: '头部',
      clavicle: '锁骨', upperarm: '上臂', lowerarm: '前臂', forearm: '前臂', hand: '手部',
      wrist: '手腕', elbow: '肘部', bicep: '肱二头肌',
      thigh: '大腿', calf: '小腿', knee: '膝部', ankle: '脚踝', foot: '足部', ball: '前脚掌',
      thumb: '拇指', index: '食指', middle: '中指', ring: '无名指', pinky: '小指',
      bigtoe: '大脚趾', indextoe: '二脚趾', middletoe: '中脚趾', ringtoe: '四脚趾', littletoe: '小脚趾',
    }
    const modMap = {
      metacarpal: '掌骨', metatarsal: '跖骨', correctiveRoot: '修正根骨',
      bck: '后侧', fwd: '前侧', in: '内侧', inn: '内侧', inner: '内侧',
      out: '外侧', outer: '外侧', lwr: '下侧', side: '侧向',
      twist: '扭转', twistCor: '扭转修正', bulge: '隆起', half: '半角', slide: '滑移',
      dip: '远指关节', pip: '近指关节', mcp: '掌指关节', palm: '掌面', palmMid: '掌中',
      pec: '胸肌', lat: '背阔肌', latissimus: '背阔肌', scap: '肩胛', trapezius: '斜方肌',
      deltoid: '三角肌', bicep: '肱二头肌', tricep: '肱三头肌',
      ankle: '脚踝', knee: '膝部', kneeBack: '腘窝', hip: '髋部', wrist: '手腕', elbow: '肘部',
    }
    const tokens = m[2] ? m[2].trim().split(' ') : []
    // Only trigger for multi-token bone names or 'root' so normal English words like 'head'/'hand' stay pure Chinese
    if (tokens.length === 0 && m[1] !== 'root') return m[0]
    let side = ''
    if (tokens.length > 0 && (tokens[tokens.length - 1] === 'l' || tokens[tokens.length - 1] === 'r')) {
      side = tokens.pop() === 'l' ? '左' : '右'
    }
    const base = boneMap[m[1]]
    if (!base) return m[0]
    const parts = [side + base]
    for (let i = 0; i < tokens.length; i++) {
      const seg = tokens[i]
      if (seg === 'side' && (tokens[i + 1] === 'out' || tokens[i + 1] === 'inn' || tokens[i + 1] === 'in')) {
        parts.push(tokens[i + 1] === 'out' ? '外侧' : '内侧')
        i++
      } else if (/^\d+$/.test(seg)) {
        parts.push(seg)
      } else if (modMap[seg]) {
        parts.push(modMap[seg])
      } else {
        return m[0]
      }
    }
    return `${parts.join(' ')}（${m[0]}）`
  }],
]
