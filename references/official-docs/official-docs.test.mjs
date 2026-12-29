import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { diagnostic, run } from '../../scripts/official-docs.mjs'
import { readHuawei, searchHuawei } from './huawei.mjs'
import { cjSearch, sdkSearch } from './local.mjs'

const parent = 'alliance/document/cn/harmonyos-references/example'
const uri = 'https://developer.huawei.com/consumer/cn/doc/harmonyos-references/example'
const sample = { name: parent, title: 'Example', uri, content: '# Example\n## Example.method\nDetails' }
const hits = [{ parent, content: 'first' }, { parent, content: 'second' }]
const missing = join(tmpdir(), 'no-such-sdk-for-docs-test')
const script = fileURLToPath(new URL('../../scripts/official-docs.mjs', import.meta.url))

// Never invoke an installed DevEco CLI during package validation.
process.env.PATH = ''

function server({ documents = [sample], results = hits, calls = [] } = {}) {
  return async (endpoint, request) => {
    assert.equal(endpoint, 'https://connect-api.cloud.huawei.com/api/developerknowledge/mcp')
    assert.equal(request.redirect, 'error')
    const { method, params, id } = JSON.parse(request.body)
    calls.push({ method, params })
    const reply = (result, headers) => Response.json({ jsonrpc: '2.0', id, result }, { headers })
    if (method === 'initialize') {
      return reply({ protocolVersion: '2025-03-26' }, { 'Mcp-Session-Id': 'test-session' })
    }
    assert.equal(request.headers['Mcp-Session-Id'], 'test-session')
    if (method === 'notifications/initialized') {
      assert.equal(id, undefined)
      return new Response(null, { status: 202 })
    }
    assert.equal(method, 'tools/call')
    if (params.name === 'searchDocuments') return reply({ structuredContent: { code: 0, resultList: results } })
    assert.equal(params.name, 'getDocumentsById')
    if (documents === null) return new Response('unavailable', { status: 503 })
    return reply({ content: [{ type: 'text', text: JSON.stringify({ code: 0, resultList: documents }) }] })
  }
}

test('local SDK declarations use the selected root, member, JSDoc and version', t => {
  const root = mkdtempSync(join(tmpdir(), 'sdk fixture '))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const dir = join(root, 'default', 'openharmony', 'ets')
  mkdirSync(join(dir, 'api'), { recursive: true })
  writeFileSync(join(dir, 'oh-uni-package.json'), '{"version":"26.0.1.130"}')
  writeFileSync(join(dir, 'api', 'example.d.ets'), [
    'declare namespace example {', '/**', ' * @since 26.0.0', ' * @atomicservice',
    ' * @deprecated since 26.0.1', ' * @useinstead example.newer', ' */', 'function older(): void;', '}'
  ].join('\n'))
  const { results } = sdkSearch('example.older', 1, root)
  assert.equal(results.length, 1)
  assert.equal(results[0].line, 8)
  assert.equal(results[0].version, '26.0.1.130')
  assert.deepEqual(results[0].tags, ['@since 26.0.0', '@atomicservice', '@deprecated since 26.0.1', '@useinstead example.newer'])
  mkdirSync(join(dir, 'kits'))
  writeFileSync(join(dir, 'kits', '@kit.ArkUI.d.ts'), 'export { Example }')
  assert.equal(sdkSearch('@kit.ArkUI', 1, root).results[0].file, join('kits', '@kit.ArkUI.d.ts'))
})

test('offline query never calls the network, works without an SDK or DevEco', async () => {
  let requests = 0
  const result = await run(['search', 'JSModule.registerModule', '--offline', '--sdk', missing, '--cj-sdk', missing, '--limit', '1'], () => requests++)
  assert.equal(requests, 0)
  assert.equal(result.sdk.status, 'unavailable')
  assert.equal(result.cangjie.status, 'unavailable')
  assert.match(result.local.results[0].links[0].sourceUrl, /interoperability_lib/)
  assert.equal(result.huawei.status, 'offline')
})

test('MCP de-duplicates chunks and resolves titles and links by document ID', async () => {
  const calls = []
  const data = await searchHuawei('Example', 2, server({ calls }))
  assert.deepEqual(calls.map(c => c.method), ['initialize', 'notifications/initialized', 'tools/call', 'tools/call'])
  assert.deepEqual(calls[2].params.arguments, { SearchDocumentsReq: { query: 'Example', topK: 4 } })
  assert.deepEqual(calls[3].params.arguments, { GetDocumentsByIdRequest: { names: [parent] } })
  assert.deepEqual(data, { status: 'ok', results: [{ parent, title: 'Example', sourceUrl: uri, snippet: 'first' }] })
})

test('read returns the official Markdown or local matching context', async () => {
  const full = await readHuawei(parent, undefined, server())
  assert.equal(full.content, sample.content)
  assert.equal(full.sourceUrl, uri)
  const calls = []
  const sections = await readHuawei(parent, 'METHOD', server({ calls }))
  assert.equal(sections.sections[0].line, 2)
  assert.ok(!JSON.stringify(calls).includes('METHOD'))
  assert.deepEqual((await readHuawei(parent, 'unknown', server())).sections, [])
})

test('missing links and incomplete replies never produce invented citations', async () => {
  const empty = await searchHuawei('missing', 2, server({ results: [] }))
  assert.deepEqual(empty, { status: 'empty', results: [] })
  const partial = await searchHuawei('Example', 2, server({ documents: null }))
  assert.equal(partial.status, 'partial')
  assert.equal(partial.results[0].snippet, 'first')
  assert.match(partial.error, /503/)
  const documents = [{ ...sample, uri: 'https://developer.huawei.com.example.org/consumer/cn/doc/foo' }]
  const invalid = await searchHuawei('Example', 2, server({ documents }))
  assert.equal(invalid.status, 'partial')
  assert.equal(invalid.results[0].sourceUrl, null)
  await assert.rejects(readHuawei(parent, undefined, server({ documents })), /来源/)
})

test('network failure retains offline evidence', async () => {
  const result = await run(['search', 'JSModule.registerModule', '--sdk', missing, '--cj-sdk', missing], async () => new Response(null, { status: 429 }))
  assert.equal(result.huawei.status, 'failed')
  assert.match(result.huawei.error, /429/)
  assert.match(result.local.results[0].links[0].sourceUrl, /interoperability_lib/)
})

test('compiler queries do not forward project paths, source, or arbitrary input', async () => {
  const log = "ERROR: 10605008 /Users/private/arkts-secret-app/Entry.ets\nconst secret = 'private' (arkts-no-any-unknown)"
  const calls = []
  const result = await run(['error', log], server({ calls }))
  assert.equal(result.query, 'HarmonyOS 编译报错 arkts-no-any-unknown')
  assert.equal(calls[2].params.arguments.SearchDocumentsReq.query, result.query)
  assert.equal(result.huawei.status, 'ok')
  assert.doesNotMatch(JSON.stringify({ result, calls }), /private|secret/)
  assert.equal(diagnostic("Cannot find module 'private'"), 'Cannot find module')
  assert.equal(diagnostic("Cannot find module 'arkts-company-private'"), 'Cannot find module')
  assert.equal(diagnostic('ERROR: 10605038 build failed'), '10605038')
  assert.equal(diagnostic('TS2322: type mismatch'), 'TS2322')
  const cjCalls = []
  const cj = await run(['error', "error: undeclared identifier 'PrivateClass' /Users/test/app.cj"],server({calls:cjCalls}))
  assert.equal(cj.query,'仓颉 编译报错 undeclared identifier')
  assert.doesNotMatch(JSON.stringify(cjCalls), /PrivateClass|Users|app.cj/)
  assert.throws(() => diagnostic('unrecognized /Users/private/arkts-secret-app/'), /未识别/)
})

test('invalid input and offline read cannot cause a request', async () => {
  let requests = 0
  for (const args of [
    ['search', 'example', '--limit', '11'], ['search', 'private\nlog'], ['search', '/Users/private/app'],
    ['read', parent, '--offline'], ['read', 'manual/source_zh_cn/x.html','--offline'],
    ['search', 'String', '--offline', '--manual'], ['search','token=abc'], ['search','C:\\project\\foo'],  ['read', 'https://example.org/'], ['error', 'unknown log content']
  ]) await assert.rejects(run(args, () => requests++))
  assert.equal(requests, 0)
})

test('CLI reads diagnostics from stdin outside the skill directory', () => {
  const result = spawnSync(process.execPath, [script, 'error', '-', '--offline'], {
    cwd: tmpdir(), input: 'ERROR: 10605038 /private/source.ets', encoding: 'utf8'
  })
  assert.equal(result.status, 0, result.stderr)
  assert.equal(JSON.parse(result.stdout).query, 'HarmonyOS 编译报错 10605038')
  assert.doesNotMatch(result.stdout, /private/)
})

test('Cangjie SDK preserves the owner, version and API level of each overload', t => {
  const root = mkdtempSync(join(tmpdir(), 'cj fixture '))
  t.after(() => rmSync(root, {recursive:true,force:true}))
  const dir = join(root,'26.0','cangjie')
  mkdirSync(join(dir,'api/modules/arch/ohos'),{recursive:true})
  writeFileSync(join(dir,'oh-uni-package.json'),'{"version":"26.0.1.130"}')
  writeFileSync(join(dir,'api/modules/arch/ohos/ohos.ark_interop.cj.d'),[
    'package ohos.ark_interop','public class Other {','    public func registerModule(): Unit','}',
    'public class JSModule {','    @!APILevel[','        since: "22"', '    ]',
    '    public static func registerModule(a: String): Unit','    @!APILevel[since: "26.0.0"]',
    '    public static func registerModule(a: String, b: String): Unit','}'
  ].join('\n'))
  const hits = cjSearch('JSModule.registerModule',2,root).results
  assert.deepEqual(hits.map(h=>h.line),[9,11])
  assert.deepEqual(hits.map(h=>h.apiLevel),['since: "22"','since: "26.0.0"'])
  assert.equal(hits[1].owner,'JSModule')
  assert.equal(hits[0].version,'26.0.1.130')
  assert.equal(cjSearch('ohos.ark_interop',1,dir).results[0].line,1)
})

test('manual search and read send no query and reject unrelated URLs', async () => {
  const manual = { doc_urls:['source_zh_cn/s.html#string','https://example.org','source_zh_cn/../bad.html'],
    index:{documentStore:{docs:[{title:'字符串',body:'示例 Unicode ☀'}, {title:'Unicode',body:'bad'}, {title:'Unicode',body:'bad'}]}}}
  const send = async (url, options) => {
    assert.equal(url,'https://docs.cangjie-lang.cn/cjnative/user_manual/searchindex.json')
    assert.equal(options.body,undefined)
    return Response.json(manual)
  }
  const doc = await run(['search','Unicode','--manual','--sdk',missing,'--cj-sdk',missing],send)
  assert.equal(doc.manual.results.length,1)
  const hit = doc.manual.results[0]
  const result = await run(['read',hit.parent,'--find','Unicode'],send)
  assert.equal(result.sections[0].sourceUrl,hit.sourceUrl)
  assert.match(result.sections[0].text,/☀/)
  const failed = await run(['search','JSModule','--manual','--sdk',missing,'--cj-sdk',missing],async()=>Response.json({}))
  assert.equal(failed.manual.status,'failed')
  assert.ok(failed.local.results.length)
})
