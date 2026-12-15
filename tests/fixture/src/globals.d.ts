import type Editor from './Editor.vue'
declare module 'vue' {
  interface GlobalComponents { OptionalEditor: typeof Editor }
}
