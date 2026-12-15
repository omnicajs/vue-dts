<script setup lang="ts">
import type { Value, EditorProps } from '@/model'
import Child from './Child.vue'

withDefaults(defineProps<EditorProps>(), { disabled: false })
defineEmits<{ change: [value: Value] }>()
defineExpose({ focus: () => undefined })
</script>

<template>
  <Child ref="internal" />
  <slot name="label" :value="value" />
</template>
