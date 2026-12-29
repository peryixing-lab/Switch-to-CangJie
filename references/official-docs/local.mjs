import { homedir } from 'node:os'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, join, relative, resolve } from 'node:path'

function sdkRoots(override) {
  const home = override || process.env.DEVECO_SDK_HOME || process.env.HOS_SDK_HOME
    || process.env.OHOS_SDK_HOME || process.env.OHOS_SDK
    || (process.platform === 'darwin' && '/Applications/DevEco-Studio.app/Contents/sdk')
  if (!home) return []
  const candidates = []
  for (const base of [resolve(home), resolve(home, 'default')]) {
    for (const dir of ['openharmony/ets', 'hms/ets', 'ets', '']) {
      const root = join(base, dir)
      if (basename(root) === 'ets' && existsSync(join(root, 'api'))) candidates.push(root)
    }
    if (candidates.length) break
  }
  return candidates
}

function version(root) {
  for (const name of ['oh-uni-package.json', 'uni-package.json']) {
    try {
      const info = JSON.parse(readFileSync(join(root, name), 'utf8'))
      return info.version ?? info.platformVersion ?? null
    } catch { /* SDK distributions use different manifests. */ }
  }
  return null
}

function* declarations(directory, pattern = /\.d\.e?ts$/) {
  if (!existsSync(directory)) return
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) yield* declarations(path, pattern)
    if (entry.isFile() && pattern.test(entry.name)) yield path
  }
}

function tags(lines, index) {
  const found = []
  for (let n = index - 1; n >= 0 && n >= index - 80; n--) {
    const line = lines[n].trim()
    if (!line.startsWith('*') && !line.startsWith('/**')) break
    if (/^\*\s+@(since|deprecated|useinstead|syscap|permission|atomicservice|form|stagemodelonly)\b/.test(line)) {
      found.unshift(line.slice(1).trim().slice(0, 220))
    }
    if (line.startsWith('/**')) break
  }
  return found
}

export function sdkSearch(query, limit, override) {
  const roots = sdkRoots(override).map(path => ({ path, version: version(path) }))
  if (!roots.length) return { status: 'unavailable', results: [] }
  const kit = query.match(/@kit\.\w+/i)?.[0]
  const symbols = query.replace(/@kit\.\w+/gi, '').match(/[A-Za-z_]\w*/g) ?? []
  const words = [...new Set(symbols.filter(word => word.length > 1 && !/^(api|sdk|harmonyos|arkui|arkts|ohos|kit)$/i.test(word)))].slice(0, 6)
  if (!words.length && !kit) return { status: 'no-symbol', roots, results: [] }
  const member = query.match(/\.([A-Za-z_]\w*)(?:\s|$|\()/)?.[1]
  const matches = []
  const symbol = new RegExp('\\b(' + words.join('|') + ')\\b', 'i')
  for (const { path, version } of roots) {
    for (const group of ['api', 'component', 'kits']) {
      for (const file of declarations(join(path, group))) {
        const fileName = basename(file).toLowerCase().replace(/\.d\.e?ts$/, '')
        if (kit?.toLowerCase() === fileName) {
          matches.push({ score: 14, path, version, file: relative(path, file), module: kit })
        }
        if (!words.length) continue
        const text = readFileSync(file, 'utf8')
        if (!symbol.test(text)) continue
        const lines = text.split(/\r?\n/)
        const fileMatch = words.some(word => fileName.split('.').includes(word.toLowerCase()))
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i].trim()
          if (!line || /^[*/]/.test(line)) continue
          const match = symbol.exec(line)
          if (!match) continue
          const prefix = line.slice(0, match.index)
          const definition = /(?:^|\b(?:namespace|class|var|const|type|interface|function|enum|static|readonly|get|set) )$/.test(prefix)
          const score = 16 * definition + 8 * words.includes(match[0]) + 4 * (match[0] === member)
            + 2 * fileMatch + Number(group !== 'kits')
          matches.push({ score, path, version, file: relative(path, file), line: i + 1,
            declaration: line.slice(0, 300), tags: tags(lines, i) })
        }
      }
    }
  }
  matches.sort((a, b) => b.score - a.score)
  return { status: matches.length ? 'ok' : 'empty', roots,
    results: matches.slice(0, limit).map(({ score, ...item }) => item) }
}

function cjRoots(override) {
  const base = resolve(override || process.env.DEVECO_CANGJIE_HOME || process.env.DEVECO_CANGJIE_PATH
    || process.env.CANGJIE_HOME || join(homedir(), '.cangjie-sdk'))
  const candidates = [base, join(base, 'cangjie')]
  if (basename(base) === 'build-tools') candidates.unshift(resolve(base, '..'))
  if (existsSync(base)) {
    for (const dir of readdirSync(base, { withFileTypes: true })) {
      if (dir.isDirectory() && /^\d+(\.\d+)*$/.test(dir.name)) candidates.push(join(base, dir.name, 'cangjie'))
    }
  }
  return candidates.map(path => {
    const dirs = ['api/modules', 'build-tools/modules', 'modules'].filter(d => existsSync(join(path, d)))
    return { path, version: version(path), dirs }
  }).filter(item => item.dirs.length && !(basename(item.path) === 'build-tools'
    && existsSync(resolve(item.path, '../api/modules'))))
}

function cjLevel(lines, i) {
  const block = lines.slice(Math.max(0, i - 20), i).join('\n')
  const level = /@!APILevel\[([^\]]+)\]\s*$/.exec(block)
  return level ? level[1].trim().replace(/\s+/g, ' ').slice(0, 400) : undefined
}

export function cjSearch(query, limit, override) {
  const roots = cjRoots(override)
  if (!roots.length) return { status: 'unavailable', results: [] }
  const names = (query.match(/[a-z_]\w*(?:\.[a-z_]\w*)*/ig) ?? [])
    .filter(x => !/^(arkts|cangjie|harmonyos|api|sdk|ohos|std|kit)$/i.test(x))
  if (!names.length) return { status: 'no-symbol', roots, results: [] }
  const members = new Set(names.map(x => x.split('.').at(-1).toLowerCase()))
  const full = new Set(names.map(x => x.toLowerCase()))
  const hits = []
  for (const {path, version, dirs} of roots) {
    for (const dir of dirs) for (const f of declarations(join(path, dir), /\.cj\.d$/)) {
      const file = relative(path, f)
      const pkg = basename(f, '.cj.d')
      const lines = readFileSync(f, 'utf8').split(/\r?\n/)
      let owner = ''
      for (const [index, raw] of lines.entries()) {
        if (raw.startsWith('}')) owner = ''
        const line = raw.trim()
        if (!/^(?:(?:public|open|abstract|sealed|static|mut|override|operator|unsafe|macro)\s+)*(?:package|func|macro|class|interface|struct|enum|type|prop|let|var|const)\s/.test(line)) continue
        const m = line.match(/\b(package|func|class|interface|struct|enum|type|prop|let|var|const|macro)\s+([\w.]+)/)
        if (!m) continue
        const name = m[1] === 'package' || line.startsWith('macro package ') ? pkg : m[2]
        const key = name.toLowerCase()
        if (full.has(key) || members.has(key.split('.').at(-1))) {
          const score = full.has((owner + '.' + name).toLowerCase()) ? 4 : full.has(key) ? 3 : 1
          hits.push({ score, path, version, file, line: index + 1, owner: owner || undefined,
            declaration: line.slice(0, 350), apiLevel: cjLevel(lines, index) })
        }
        if (/^(class|interface|enum|struct)$/.test(m[1]) && !/^\s/.test(raw)) owner = name
      }
    }
  }
  hits.sort((a,b) => b.score - a.score)
  return { status: hits.length ? 'ok' : 'empty', roots, results: hits.slice(0,limit).map(({score,...r}) => r) }
}

export function localDocs(query, limit) {
  const words = keywords(query)
  const hits = []
  for (const file of ['interop.md','porting.md','verification.md']) {
    const lines = readFileSync(new URL('../' + file, import.meta.url), 'utf8').split('\n')
    for (const [i, text] of lines.entries()) {
      const score = words.filter(w => text.toLowerCase().includes(w)).length
      if (!score) continue
      const links = [...text.matchAll(/\[([^\]]+)\]\((https:\/\/[^)]+)\)/g)]
        .map(m => ({title:m[1], sourceUrl:m[2]}))
      hits.push({ score, file:'references/' + file, line:i+1, snippet:text.slice(0,400), links })
    }
  }
  hits.sort((a,b) => b.score - a.score)
  return {results:hits.slice(0,limit).map(({score,...r}) => r)}
}

export function keywords(query) {
  const words = query.toLowerCase().match(/[a-z0-9_]+(?:-[a-z0-9_]+)*|[\p{Script=Han}]+/gu) ?? []
  const specific = words.filter(w => !['仓颉','cangjie','harmonyos','arkts','ohos','std','编译报错'].includes(w))
  return [...new Set(specific.length ? specific : words)]
}
