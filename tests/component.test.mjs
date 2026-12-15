import assert from 'node:assert/strict'
import { test } from 'node:test'
import { componentDeclaration, generate, rewriteDeclaration } from '../dist/index.js'

test('generic call signatures retain their per-call type parameters', () => {
  const declaration = 'declare const C: <T>(props: { value: T }) => T; export default C;'
  assert.equal(componentDeclaration(declaration, 'List'), declaration)
})

test('Vue registry arguments are isolated without changing a public registry export', () => {
  const params = [...Array(13).fill('{}'), 'import("vue").GlobalComponents', 'import("vue").GlobalDirectives']
  const decl = `export type Options = import("vue").ComponentOptionsBase<${params.join(', ')}>;
export type Registry = import("vue").GlobalComponents;`
  const result = rewriteDeclaration(decl, 'options.d.ts', id => id)
  assert.ok(result.includes('export type Registry = import("vue").GlobalComponents;'))
  assert.doesNotMatch(result.split(';')[0], /GlobalComponents|GlobalDirectives/)
  assert.equal(rewriteDeclaration(decl, 'options.d.ts', id => id, false), decl)
})

test('module rewrites leave ordinary strings, comments and string literal types intact', () => {
  const content = `// "lib/private"
export type Id = "lib/private";
export type Item = import("lib/private").Item;
export * from "lib/private";`
  const result = rewriteDeclaration(content, 'entry.d.ts', id => id.replace('private', 'public'))
  assert.equal(result.split('lib/private').length, 3)
  assert.match(result, /import\("lib\/public"\)/)
  assert.match(result, /from "lib\/public"/)
})

test('source and output cannot overlap', () => {
  assert.throws(() => generate({ rootDir: 'src', outDir: 'src/types' }), /disjoint/)
  assert.throws(() => generate({ rootDir: 'src', outDir: '.' }), /disjoint/)
})

test('existing exported contracts keep their public names', () => {
  const declaration = `export interface InputProps { value: string }
declare const C: import("vue").DefineComponent<InputProps, {}, {}, {}, {}, {}, {}, {}>;
export default C;`
  const result = componentDeclaration(declaration, 'Input')
  assert.match(result, /export interface InputProps/)
  assert.match(result, /InputEmits/)
  assert.doesNotMatch(result, /as InputProps/)
})

test('unrelated constructors with the same name are left alone', () => {
  const declaration = 'declare const C: import("lib").DefineComponent<{}, {}, {}, {}, {}, {}, {}, {}>; export default C;'
  assert.equal(componentDeclaration(declaration, 'Widget'), declaration)
})
