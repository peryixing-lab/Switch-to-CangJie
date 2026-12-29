// Search the public mdBook JSON locally. Do not execute JavaScript from the site.
import { keywords } from './local.mjs'
import { readFileSync } from 'node:fs'
const base = 'https://docs.cangjie-lang.cn/cjnative/user_manual/'
const indexUrl = base + 'searchindex.json'
const safePage = /^source_zh_cn\/(?:[\w.-]+\/)*[\w.-]+\.html$/

async function loadIndex(send, indexPath) {
  let data
  if (indexPath) data = JSON.parse(readFileSync(indexPath, 'utf8'))
  else {
    const response = await send(indexUrl, {redirect:'error', signal:AbortSignal.timeout(20000)})
    if (!response.ok) throw new Error('仓颉开发指南 HTTP ' + response.status)
    data = await response.json()
  }
  const docs = data.index?.documentStore?.docs
  if (!Array.isArray(data.doc_urls) || !docs) throw new Error('无法识别仓颉指南索引。')
  const entries = []
  for (const [id, path] of data.doc_urls.entries()) {
    const doc = docs[id]
    if (typeof path !== 'string' || !doc || typeof doc.body !== 'string') continue
    const page = path.split('#')[0]
    if (!safePage.test(page) || page.includes('..')) continue
    entries.push({parent: 'manual/' + page, sourceUrl: new URL(path, base).href,
      title: String(doc.title ?? page), body: doc.body})
  }
  if (!entries.length) throw new Error('仓颉指南索引未包含可用章节。')
  return entries
}

export async function searchManual(query, limit, send, indexPath) {
  const entries = await loadIndex(send, indexPath)
  const words = keywords(query)
  const hits = []
  for (const {body, title, parent, sourceUrl} of entries) {
    const t = title.toLowerCase(), b = body.toLowerCase()
    let score = 0, index = Infinity
    for (const w of words) {
      const pos = b.indexOf(w)
      if (pos >= 0) index = Math.min(pos, index)
      if (pos >= 0 || t.includes(w)) score += 10
      if (t.includes(w)) score += 4
      if (t === w) score += 3
    }
    if (score) {
      const start = Number.isFinite(index) ? Math.max(0,index-60) : 0
      hits.push({score, title, parent, sourceUrl, snippet:body.slice(start,start+320)})
    }
  }
  hits.sort((a,b) => b.score - a.score)
  return { status:hits.length ? 'ok':'empty', source:indexPath ? 'local-index':indexUrl,
    results:hits.slice(0,limit).map(({score,...r}) => r) }
}

export async function readManual(parent, find, send, indexPath) {
  if (!safePage.test(parent.slice(7)) || parent.includes('..')) throw new Error('无效的指南章节标识。')
  const entries = (await loadIndex(send, indexPath)).filter(d => d.parent === parent)
  if (!entries.length) throw new Error('该章节不在当前指南索引中。')
  const sections = []
  for (const {title,sourceUrl,body} of entries) {
    const i = find ? body.toLowerCase().indexOf(find.toLowerCase()) : 0
    if (find && i < 0 && !title.toLowerCase().includes(find.toLowerCase())) continue
    sections.push({title,sourceUrl,text:find ? body.slice(Math.max(0,i-120), Math.max(0,i)+600) : body})
    if (find && sections.length >= 5) break
  }
  return {parent,source:indexPath ? 'local-index':indexUrl,sourceUrl:base+parent.slice(7),sections}
}
