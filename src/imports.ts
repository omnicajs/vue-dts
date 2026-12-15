import { existsSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import ts from 'typescript'

export function inside(root: string, file: string) {
  const path = relative(root, file)
  return path !== '..' && !path.startsWith('..' + sep) && !isAbsolute(path)
}

function vueMember(node: ts.Node) {
  if (!ts.isImportTypeNode(node) || !ts.isLiteralTypeNode(node.argument)
    || !ts.isStringLiteral(node.argument.literal) || node.argument.literal.text !== 'vue') return
  return node.qualifier?.getText()
}

// Vue infers the application registries as the local component and directive
// parameters of generated constructors. They are not structural index maps.
// Do not rewrite explicit usage of GlobalComponents in a library's own API.
function isInferredRegistry(node: ts.Node) {
  const parent = node.parent
  if (!ts.isImportTypeNode(parent)) return false
  const wrapper = vueMember(parent)
  if (wrapper !== 'ComponentOptionsBase' && wrapper !== 'CreateComponentPublicInstanceWithMixins') return false
  return (parent.typeArguments?.[13] === node && vueMember(node) === 'GlobalComponents')
    || (parent.typeArguments?.[14] === node && vueMember(node) === 'GlobalDirectives')
}

function isSpecifier(node: ts.StringLiteral) {
  const parent = node.parent
  return ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent)
    || ts.isExternalModuleReference(parent)
    || (ts.isLiteralTypeNode(parent) && ts.isImportTypeNode(parent.parent))
}

export function rewriteDeclaration(text: string, file: string, rename: (id: string) => string, generated = true) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  const edits: { start: number; end: number; value: string }[] = []
  function visit(node: ts.Node) {
    if (generated && ts.isImportTypeNode(node) && isInferredRegistry(node)) {
      edits.push({ start: node.getStart(source), end: node.end, value: '{}' })
      return
    }
    if (ts.isStringLiteral(node) && isSpecifier(node)) {
      const replacement = rename(node.text)
      if (replacement !== node.text) {
        edits.push({ start: node.getStart(source), end: node.end, value: JSON.stringify(replacement) })
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  for (const { start, end, value } of edits.reverse()) {
    text = text.slice(0, start) + value + text.slice(end)
  }
  return text
}

export function localSpecifier(specifier: string, file: string, root: string, options: ts.CompilerOptions) {
  const pathsBase = options.baseUrl ?? (options as { pathsBasePath?: string }).pathsBasePath ?? root
  for (const [pattern, paths] of Object.entries(options.paths ?? {})) {
    const [start = '', end = ''] = pattern.split('*')
    if (pattern.includes('*') ? !(specifier.startsWith(start) && specifier.endsWith(end)) : specifier !== pattern) continue
    const part = specifier.slice(start.length, specifier.length - end.length)
    const candidates = paths.map(p => resolve(pathsBase, p.replace('*', part)))
    const match = candidates.find(p => ['', '.ts', '.tsx', '.d.ts', '.js', '.mts', '.cts'].some(ext => existsSync(p + ext)))
    if (match && inside(root, match)) {
      const path = relative(dirname(file), match).split(sep).join('/')
      return path === '..' || path.startsWith('../') ? path : './' + path
    }
  }
  return specifier
}
