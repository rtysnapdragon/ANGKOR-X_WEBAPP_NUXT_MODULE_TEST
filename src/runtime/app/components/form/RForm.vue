<!-- <template>
  <UForm ref="refRTForm" :validate="validate" :schema="schema" :state="state" @submit="onSubmit" @error="onError">
    <slot />
  </UForm>
</template>
<script setup>
const props = defineProps(["schema", "validate", "state"])
const emit = defineEmits(["onSubmit", "onInput", "onError"]);
const schema = computed(() => props.schema);
const validate = computed(() => props.validate);
const state = computed(() => props.state);
const refRTForm = ref();

defineExpose({ RTForm, submit, clearValidate });

mounted(() => { });

async function onSubmit(event) {
  emit("onSubmit", event);
}

async function onError(event) {
  emit("onError", event);
}

function submit() {
  refRTForm.value.submit();
}
function clearValidate() {
  refRTForm.value.clear();
}
function RTForm() {
  return refRTForm.value
}
</script> -->

<template>
  <UForm
    ref="refRTForm"
    :validate="validate"
    :schema="schema"
    :state="state"
    :validate-on="validateOn"
    @submit="onSubmit"
    @error="onError"
    @keydown.capture="onKeydown"
  >
    <slot />
  </UForm>
</template>

<script setup>
// const props = defineProps({
//   schema: {
//     type: [Object, Function],
//     default: undefined
//   },
//   validate: {
//     type: Function,
//     default: undefined
//   },
//   state: {
//     type: Object,
//     required: true
//   }
// })
// const _props = defineProps(["schema", "validate", "state"]);
const props = defineProps(["schema", "validate", "state", "validateOnChange", "validateDelay"]);

const emit = defineEmits([
  'onSubmit',
  'onInput',
  'onError',
  'onCancel'
])
const refRTForm = ref()
// errors of the inner UForm, shared with every RInput inside this form
provide('rFormErrors', computed(() => refRTForm.value?.errors ?? []))
const schema = computed(() => props.schema)
const validate = computed(() => props.validate)
const state = computed(() => props.state)
const isBlank = (v) => v == null || v === "" || (Array.isArray(v) && !v.length);
// undefined ≡ null ≡ "" ≡ []  → blank-to-blank is not a change
const same = (a, b) => Object.is(a, b) || (isBlank(a) && isBlank(b));

const touched = new Set(); // keys the user actually changed
let submitted = false;     // after a submit attempt, every error shows as usual

/// New
/* ── validate on change: only the keys that changed, only with their own schema ── */
const fieldSchema = (key) => props.schema?.shape?.[key];
const perField = computed(() => props.validateOnChange !== false && !!props.schema?.shape);
const delay = computed(() => Number(props.validateDelay ?? 150));
// UForm would re-run the WHOLE schema on blur/input/change. Off when we handle it per field;
// with `:validate-on-change="false"` or a schema without .shape, UForm's defaults apply.
const validateOn = computed(() => (perField.value ? [] : undefined));

let prev = { ...props.state };
let quietDepth = 0;
const timers = new Map();
const runs = new Map();

watch(
  () => ({ ...props.state }), // shallow: tracks each key, never walks file bytes
  (next) => {
    const _changed = Object.keys(next).filter((k) => !Object.is(next[k], prev[k]));
    const changed = Object.keys(next).filter((k) => !same(next[k], prev[k]));
    prev = next;
    if (!perField.value || quietDepth) return;
    // changed.forEach(schedule);
    changed.forEach((k) => { touched.add(k); schedule(k); });
  },
  { flush: "sync" }, // so quiet() can wrap programmatic writes
);
// Safety net: whatever raised it (blur, reset, a custom field), an untouched field
// never shows an error before the first submit attempt.
watch(
  () => refRTForm.value?.errors,
  (errs) => {
    if (submitted || !perField.value || !errs?.length) return;
    const keep = errs.filter((e) => touched.has(String(e.name).split(".")[0]));
    if (keep.length !== errs.length) refRTForm.value.setErrors(keep);
  },
  { flush: "sync" },
);
function schedule(key) {
  if (!fieldSchema(key)) return;
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(() => validateField(key), delay.value));
}

async function _validateField(key) {
  console.trace("[RForm] validate=========", key);
  timers.delete(key);
  const run = (runs.get(key) ?? 0) + 1;
  runs.set(key, run);

  const res = await fieldSchema(key).safeParseAsync(props.state[key]);
  if (runs.get(key) !== run) return; // a newer change or a reset superseded this result

  const errors = res.success
    ? []
    : res.error.issues.map((i) => ({ name: [key, ...i.path].join("."), message: i.message }));
  const own = new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\.|$)`);
  refRTForm.value?.setErrors(errors, own); // replaces this key's errors only, others stay
}
async function validateField(key) {
  const schema = fieldSchema(key)

  if (!schema || typeof schema.safeParseAsync !== 'function') {
    return
  }

  timers.delete(key)

  const run = (runs.get(key) ?? 0) + 1
  runs.set(key, run)

  const result = await schema.safeParseAsync(props.state[key])

  if (runs.get(key) !== run) return

  const errors = result.success
    ? []
    : result.error.issues.map(issue => ({
        name: [key, ...issue.path].join('.'),
        message: issue.message
      }))

  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const own = new RegExp(`^${escapedKey}(\\.|$)`)

  refRTForm.value?.setErrors(errors, own)
}

function cancelPending() {
  timers.forEach(clearTimeout);
  timers.clear();
  runs.forEach((v, k) => runs.set(k, v + 1)); // drop in-flight results
}

// Programmatic writes (load, reset, clear) must not validate. Sync only.
function quiet(fn) {
  quietDepth++;
  try { return fn(); } finally { quietDepth--; cancelPending(); }
}

onBeforeUnmount(cancelPending);
//New ended

// Keyboard shortcuts
function onKeydown(event) {
  if (event.defaultPrevented || event.isComposing) return
  if (event.target instanceof Element && event.target.closest("[data-rform-skip-keys]")) return;
  // ESC = Cancel
  if (event.key === 'Escape') {
    event.preventDefault()
    emit('onCancel', event)
    return
  }

  // ENTER = Submit
  if (event.key !== 'Enter') return

  // Avoid modifier shortcuts
  if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) {
    return
  }

  const target = event.target

  if (!(target instanceof HTMLElement)) return

  // Ignore multiline and editable elements
  if (
    target instanceof HTMLTextAreaElement ||
    target.isContentEditable ||
    target.closest('[contenteditable="true"]')
  ) {
    return
  }

  // Only submit from normal input fields
  if (target instanceof HTMLInputElement) {
    const ignoredTypes = [
      'button',
      'submit',
      'reset',
      'checkbox',
      'radio',
      'file',
      'image'
    ]

    if (ignoredTypes.includes(target.type)) return
  } else {
    return
  }

  event.preventDefault()
  submit()
}

// Events
function onSubmit(event) {
  emit('onSubmit', event)
}

function onError(event) {
  emit('onError', event)
}

// Public methods
function submit() {
  submitted = true; // before UForm validates, so its errors are kept
  return refRTForm.value?.submit();
}

function clearValidate() {
  cancelPending();
  submitted = false;
  touched.clear();
  return refRTForm.value?.clear()
}

function RTForm() {
  return refRTForm.value
}

function cancel() {
  emit('onCancel')
}

defineExpose({
  RTForm,
  submit,
  clearValidate,
  cancel,
  quiet
})
</script>
