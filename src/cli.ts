#!/usr/bin/env node
import { parseArgs } from 'node:util'
import { generate } from './index.js'

try {
  const { values } = parseArgs({
    options: {
      project: { type: 'string', short: 'p' },
      rootDir: { type: 'string' },
      outDir: { type: 'string', short: 'o' },
      map: { type: 'string', multiple: true },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (values.help) {
    console.log('vue-dts [-p tsconfig.json] [--rootDir src] [-o dist/types] [--map from=to]...')
  } else {
    const { map = [], ...options } = values
    const imports = Object.fromEntries(map.map(mapping => {
      const [from, to, extra] = mapping.split('=')
      if (!from || !to || extra !== undefined) throw new Error('Expected --map from=to')
      return [from, to]
    }))
    const files = generate({ ...options, imports })
    console.log(`Generated ${files.length} declaration files.`)
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
