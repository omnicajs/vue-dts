import js from '@eslint/js'
import tseslint from 'typescript-eslint'

export default [
  { ignores: ['dist/**', 'tests/fixture/**', 'tests/.tmp-*/**', '.yarn/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { rules: { 'no-undef': 'off', 'no-unused-vars': 'off' } },
]
