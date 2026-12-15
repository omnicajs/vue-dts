import type { Editor } from './types'
import type { EditorProps, EditorEmits, EditorExposed, EditorSlots } from './types/Editor.vue'
import type { GlobalComponents } from 'vue'

declare const editor: InstanceType<typeof Editor>
declare const methods: EditorExposed
declare const slots: EditorSlots
declare const events: EditorEmits
const valid: EditorProps = { value: 42 }
editor.focus()
methods.focus()
editor.$emit('change', 'ok')
events.change(42)
slots.label?.({ value: 42 })
// @ts-expect-error required value
const missing: EditorProps = {}
// @ts-expect-error payload is a string or a number
editor.$emit('change', true)
// @ts-expect-error slot props are checked
slots.label?.({ value: false })
// @ts-expect-error no automatic global registration
type NotGlobal = GlobalComponents['OptionalEditor']
// @ts-expect-error private refs are not part of the exposed methods
methods.internal
import type Badge from './types/Badge.vue'
const badge: InstanceType<typeof Badge>['$props'] = { label: 'New' }
// @ts-expect-error handwritten declaration wins
const missingBadge: InstanceType<typeof Badge>['$props'] = {}
