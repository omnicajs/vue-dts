# @omnicajs/vue-dts

Generate TypeScript declarations for Vue 3 component libraries. The CLI runs
`vue-tsc` and uses the TypeScript syntax tree to separate a component's public
contract from its private template refs, child components and directives.

A private ref can pull a whole tree of child instances into a library's types.
Checking that tree against the consuming application's global components can
make even a small import expensive or trigger TS2590. This tool keeps the public
props, events, slots and exposed bindings available to the consumer.

## Try it locally

The package is in initial development. Build a tarball from this repository
with Node.js 22.12+ and Yarn 4.12.0. If you use Corepack, enable it first.

```sh
git clone https://github.com/omnicajs/vue-dts.git
cd vue-dts
yarn install --immutable
yarn pack --out vue-dts.tgz
```

In a component library with Vue 3.5 and TypeScript 5.9, install the local
tarball as a development dependency. Adjust the path to your checkout.

```sh
npm install --save-dev ../vue-dts/vue-dts.tgz
npx vue-dts -p tsconfig.json --rootDir src -o dist/types
```

Use a library tsconfig that includes the components and entry points under
`src`. Build JavaScript separately. The generator preserves the directory
structure and returns a nonzero exit code for compilation errors.

## Example

Given a component in `src/Editor.vue` and an entry point in `src/index.ts`:

```vue
<script setup lang="ts">
import { useTemplateRef } from 'vue'

defineProps<{ value: string }>()
const emit = defineEmits<{ change: [value: string] }>()
defineSlots<{ label(props: { value: string }): unknown }>()
const input = useTemplateRef<HTMLInputElement>('input')
function onChange() {
  if (input.value) emit('change', input.value.value)
}
defineExpose({ focus: () => input.value?.focus() })
</script>

<template>
  <slot name="label" :value="value" />
  <input ref="input" :value="value" @change="onChange" />
</template>
```

```ts
// src/index.ts
export { default as Editor } from './Editor.vue'
```

The generated `dist/types/Editor.vue.d.ts` exports the default component and
four named types for supported Vue constructors.

| Type | Meaning |
| --- | --- |
| `EditorProps` | Instance `$props`, including optional defaults and listeners |
| `EditorEmits` | The component's Vue emit options |
| `EditorSlots` | Slot signatures from the compiler's slot wrapper |
| `EditorExposed` | Raw bindings exposed by the setup script |

The generated index follows your source exports. To offer the component types
directly, expose the declaration file through a package subpath. For example,
if your JavaScript build emits `dist/index.js`, merge the following fields into
the library's package manifest.

```json
{
  "types": "./dist/types/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/types/index.d.ts",
      "import": "./dist/index.js"
    },
    "./editor-types": {
      "types": "./dist/types/Editor.vue.d.ts"
    }
  }
}
```

Include the entire declaration tree in your package. A consumer can then use
`import type { EditorProps } from 'my-library/editor-types'`.

## Configuration

| CLI | API | Default | Purpose |
| --- | --- | --- | --- |
| `-p`, `--project` | `project` | `tsconfig.json` | Project path relative to the working directory |
| `--rootDir` | `rootDir` | `src` | Source directory relative to the project file |
| `-o`, `--outDir` | `outDir` | `dist/types` | Output directory relative to the project file |
| `--map from=to` | `imports` | `{}` | Exact module specifier replacement, repeatable |

The synchronous ESM API returns the absolute paths of generated files and
throws if compilation fails.

```js
import { generate } from '@omnicajs/vue-dts'

const files = generate({
  project: 'packages/widgets/tsconfig.json',
  imports: { 'example-lib/dist/model': 'example-lib/model' },
})
console.log(files.length)
```

Exact mappings take precedence over local `tsconfig` path aliases. Aliases
pointing to files in the source tree become relative imports. Verify that
external modules referenced by declarations are available to consumers.

## Overrides and global components

Handwritten `.d.ts`, `.d.mts` and `.d.cts` files under the source directory
are copied with module path rewrites. A file such as `src/Editor.vue.d.ts`
takes precedence over the generated declaration at the same path.

To offer optional global components, create a separate `src/globals.d.ts`:

```ts
import type Editor from './Editor.vue'

declare module 'vue' {
  interface GlobalComponents {
    MyEditor: typeof Editor
  }
}
```

Expose `./globals` as a types-only subpath pointing at
`./dist/types/globals.d.ts`. Leave it out of the default entry point.
Consumers can opt in from their own declaration file with
`import type {} from 'my-library/globals'`. Runtime registration is separate.

## Compatibility and checks

- The transformer targets Vue 3.5 and the output of `vue-tsc` 3.2.4.
  Generic call signatures and unrecognized constructors keep their original
  shape. They do not gain the four named types. Existing named type exports
  take precedence over generated names.
- Use separate source and output directories. Clean stale declarations in
  your build before generation. The tool only writes current files.
- Test the packed library in an isolated project with `strict: true` and
  `skipLibCheck: false`, with and without application-level registrations.
  See the [consumer fixture](tests/fixture/consumer.ts) for positive and
  negative assertions.

See [Contributing](CONTRIBUTING.md) for development and testing instructions
and [Security](SECURITY.md) for reporting guidelines.

## License

[MIT](LICENSE) © 2026 omnicajs
