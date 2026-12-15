import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))

test('an isolated consumer can use public types and opt into globals', t => {
  const cwd = mkdtempSync(join(root, 'tests/.tmp-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  cpSync(join(root, 'tests/fixture'), cwd, { recursive: true })
  function run(script, ...args) {
    try {
      execFileSync(process.execPath, [join(root, script), ...args], { cwd, encoding: 'utf8' })
    } catch (error) {
      assert.fail(error.stdout + error.stderr)
    }
  }
  run('dist/cli.js', '--rootDir', 'src', '--outDir', 'types', '--map', 'model-alias=./model')
  assert.match(readFileSync(join(cwd, 'types/index.d.ts'), 'utf8'), /from "\.\/model"/)
  const output = readFileSync(join(cwd, 'types/Editor.vue.d.ts'), 'utf8')
  assert.doesNotMatch(output, /GlobalComponents|@\/model|\binternal\b/)
  rmSync(join(cwd, 'src'), { recursive: true })
  const check = file => run('node_modules/typescript/bin/tsc', '--strict', '--noEmit',
    '--skipLibCheck', 'false', '--target', 'ES2022', '--module', 'ESNext',
    '--moduleResolution', 'Bundler', file)
  check('consumer.ts')
  writeFileSync(join(cwd, 'opt-in.ts'), `
    import type {} from './types/globals'
    import type { GlobalComponents } from 'vue'
    type Editor = GlobalComponents['OptionalEditor']
  `)
  check('opt-in.ts')
})
