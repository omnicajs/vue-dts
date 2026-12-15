import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { basename, dirname, join, relative, resolve } from 'node:path'
import ts from 'typescript'

import { componentDeclaration } from './component.js'
import { inside, localSpecifier, rewriteDeclaration } from './imports.js'

export { componentDeclaration, rewriteDeclaration }

export interface Options {
  /** Project file, relative to the current working directory. */
  project?: string
  /** Source and output directories are relative to the project file. */
  rootDir?: string
  outDir?: string
  /** Exact module specifiers that should resolve to public package exports. */
  imports?: Readonly<Record<string, string>>
}

function declarationPaths(directory: string): string[] {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && /\.d\.[cm]?ts$/.test(entry.name))
    .map(entry => relative(directory, join(entry.parentPath, entry.name)))
    .sort()
}

/** Generate declarations in a separate directory without touching runtime files. */
export function generate(options: Options = {}): string[] {
  const project = resolve(options.project ?? 'tsconfig.json')
  const cwd = dirname(project)
  const root = resolve(cwd, options.rootDir ?? 'src')
  const out = resolve(cwd, options.outDir ?? 'dist/types')
  if (inside(root, out) || inside(out, root)) throw new Error('Source and output directories must be disjoint')
  const config = ts.getParsedCommandLineOfConfigFile(project, {}, {
    ...ts.sys,
    onUnRecoverableConfigFileDiagnostic(d) {
      throw new Error(ts.flattenDiagnosticMessageText(d.messageText, '\n'))
    },
  })
  if (!config) throw new Error('Cannot read ' + project)
  const temp = mkdtempSync(join(cwd, '.vue-dts-'))
  try {
    const emitted = join(temp, 'types')
    const compiler = createRequire(import.meta.url).resolve('vue-tsc/bin/vue-tsc.js')
    execFileSync(process.execPath, [
      compiler, '--project', project, '--rootDir', root, '--outDir', emitted,
      '--declarationDir', emitted, '--declaration', '--declarationMap', 'false',
      '--emitDeclarationOnly', '--noEmit', 'false', '--noEmitOnError',
      '--incremental', '--tsBuildInfoFile', join(temp, 'build.tsbuildinfo'),
    ], { cwd, stdio: 'inherit' })

    const files = new Map<string, string>()
    for (const path of declarationPaths(emitted)) {
      const content = readFileSync(join(emitted, path), 'utf8')
      files.set(path, path.endsWith('.vue.d.ts') && !existsSync(join(root, path))
        ? componentDeclaration(content, basename(path, '.vue.d.ts'))
        : content)
    }
    // TypeScript does not copy ambient .d.ts files into declarationDir.
    for (const path of declarationPaths(root)) {
      files.set(path, readFileSync(join(root, path), 'utf8'))
    }
    for (const [path, content] of files) {
      const dest = join(out, path)
      mkdirSync(dirname(dest), { recursive: true })
      const file = join(root, path)
      const rename = (id: string) => options.imports && Object.hasOwn(options.imports, id)
        ? options.imports[id]!
        : localSpecifier(id, file, root, config.options)
      writeFileSync(dest, rewriteDeclaration(content, file, rename, !existsSync(file)))
    }
    return [...files.keys()].map(path => join(out, path))
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}
