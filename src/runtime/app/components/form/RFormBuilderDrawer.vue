<template>
  <RSlider
    v-model="slideOpen"
    :ui="{ base: widthClass }"
    :class="inForm?.width"
    :title="isNotEmpty(title)
          ? title
          : isUpdate
          ? $t('update_form')
          : $t('create_form')"
    :description="description"
    :icon="icon"
    :noClose="noClose"
    @closed="closeForm"
  >
  <!-- prevent-close -->
    <!-- <template #header>
      {{
        isNotEmpty(title)
          ? title
          : isUpdate
          ? $t("update_form")
          : $t("create_form")
      }}
    </template> -->
    <RFormBuilder
      ref="refForm"
      v-model:data="dataUpdate"
      :inputs="inputs"
      :tabs="tabs"
      :form="{
        ...inForm,
        ...{
          showSubmit: false,
          showReset: false,
          showCancel: false,
          isClone: isClone,
        },
      }"
      :confirm-discard="props.confirmDiscard" 
      @onSubmitted="submitForm"
      @onCancel="cancelForm"
      @onReset="resetForm"
      @onLoading="loadingForm"
      @onError="errorForm"
      @onSuccess="successForm"
      @onDirtyChange="dirtyForm"
    />

    <template #footer>
      <RBtn
        type="cancel"
        :label="$t('cancel')"
        size="s"
        variant="solid"
        @click="requestCancel"
        :disabled="loading || disabledUpdate"
        v-if="conditionShowBtn(inForm?.showCancel)"
      />
         <!-- @click="requestCancel" was: @click="clearForm" -->
      <RBtn
        type="reset"
        :label="$t('reset')"
        size="s"
        variant="solid"
        v-if="conditionShowBtn(inForm?.showReset)"
        @click="refForm.resetForm()"
        :disabled="loading"
      />
      <RBtn
        v-if="conditionShowBtn(inForm?.showSubmit)"
        :type="isUpdate ? 'save-update' : isClone ? 'copy' : 'save'"
        :label="isUpdate ? $t('update') : isClone ? $t('clone') : $t('save')"
        size="s"
        variant="solid"
        @click="refForm.onsubmit()"
        :loading="loading"
        :disabled="disabledUpdate"
      />
    </template>
  </RSlider>
</template>

<script setup>
const props = defineProps(["form", "inputs", "title", "tabs", "isClone","disabledUpdate","description", "icon","noClose","confirmDiscard"]);
const dataUpdate = defineModel("data");
const isClone = computed(() => props.isClone ?? false);
const disabledUpdate = computed(() => props.disabledUpdate ?? false);
const isUpdate = computed(() =>  isClone.value === true ? false : isNotEmpty(dataUpdate.value) );
const show = defineModel("show");
const loading = ref(false);
const inForm = computed(() => props.form);
const title = computed(() => props.title);
const inputs = computed(() => props.inputs);
const tabs = computed(() => props.tabs);
const description = computed(() => props.description)
const icon = computed(() => props.icon)
const _noClose = computed(() => props.noClose ?? true)
const emit = defineEmits([
  "onSubmitted",
  "onCancel",
  "onReset",
  "onLoading",
  "onError",
  "onSuccess",
  "onDirtyChange"
]);
const refForm = ref();
/*    :ui="{
      base: isNotEmpty(inForm?.width)
        ? `max-w-[${inForm?.width}px]`
        : `max-w-[320px]`,
    }"
*/
// FIX: `max-w-[${width}px]` was an interpolated class — Tailwind can't generate those at
// build time, so the drawer width never applied. Every class below is a literal.
const WIDTH_CLASSES = [
  [320, "w-full max-w-[320px]"],
  [420, "w-full max-w-[420px]"],
  [520, "w-full max-w-[520px]"],
  [640, "w-full max-w-[640px]"],
  [760, "w-full max-w-[760px]"],
  [920, "w-full max-w-[920px]"],
];
const widthClass = computed(() => {
  const w = Number(props.width ?? inForm.value?.width) || 320;
  return (WIDTH_CLASSES.find(([size]) => w <= size) ?? WIDTH_CLASSES.at(-1))[1];
});
const isDirty = ref(false);
function dirtyForm(v) {
  isDirty.value = v;
  emit("onDirtyChange", v);
}
watch(show, (v) => { if (!v) isDirty.value = false; }); // builder unmount doesn't emit false

// replaces: const noClose = computed(() => props.noClose ?? true)
const noClose = computed(() => {
  if (typeof props.noClose === "boolean") return props.noClose;   // caller decides
  // auto: lock while saving, or while edited — but only if the footer has a Cancel
  // button, otherwise the user would have no way out
  return loading.value || (isDirty.value && conditionShowBtn(inForm.value?.showCancel));
});
// 3) route every close attempt (X, overlay, Esc, footer Cancel) through the guard
let asking = false;

const slideOpen = computed({
  get: () => show.value,
  set: (v) => (v === false ? requestClose() : (show.value = v)),
});

async function requestClose() {
  if (!show.value) return cancelForm();             // already closed (e.g. post-animation `closed`) → legacy behaviour
  if (asking) return;
  asking = true;
  try {
    if (!((await refForm.value?.confirmLeave?.()) ?? true)) return;   // user chose "Keep editing"
    // refForm.value?.discardChanges?.();
    if (refForm.value?.isDirty) refForm.value.discardChanges?.();
    cancelForm();
  } finally {
    asking = false;
  }
}

async function requestCancel() {
  if (asking) return;
  asking = true;
  try {
    if ((await refForm.value?.confirmLeave?.()) ?? true) refForm.value.clearForm();
  } finally {
    asking = false;
  }
}

function closeForm() { requestClose(); }            // was: cancelForm()

// 4) defineExpose: add

defineExpose({
  jumpTo: (v) => refForm.value.jumpTo(v),
  disabledTab: (i, disabled) => refForm.value.disabledTab(i, disabled),
  refInput: () => refForm.value.refInput(),
  resetForm,
  dirtyForm,
  requestClose, isDirty: () => refForm.value?.isDirty, markPristine: () => refForm.value?.markPristine(),
});
function submitForm(a) {
  console.log("Data to update ==>", a);
  emit("onSubmitted", a);
}
function cancelForm(a) {
  emit("onCancel", a);
  show.value = false;
}
function resetForm(a) {
  emit("onReset", a);
}
function loadingForm(a) {
  loading.value = a;
  emit("onLoading", a);
}
function errorForm(a) {
  emit("onError", a);
}
function successForm(a) {
  // console.log("AAAAAB=>", a);
  cancelForm();
  emit("onSuccess", a);
}
function _closeForm() {
  cancelForm();
}

function conditionShowBtn(v) {
  return v === undefined || v === null || v === "" ? true : v;
}
onMounted(() => {
  console.log(inForm.value);
});
</script>

<style lang="scss" scoped></style>



<!-- Usage
default: asks only when dirty, uses RConfirm's discard dialog
<RFormBuilderDrawer v-model:show="open" v-model:data="row" :inputs="inputs" />

this form never asks
<RFormBuilderDrawer :confirm-discard="false" … />

tweak the default dialog
<RFormBuilderDrawer
  :confirm-discard="{ title: 'Leave this form?', labelBtn: 'Leave', labelCancel: 'Stay',
                      showChanges: false, settleMs: 3000, onDiscard: () => log('discarded') }" … />

your own dialog: return / resolve true to discard, false to keep editing
<RFormBuilderDrawer
  :confirm-discard="{ dialog: ({ labels }) => myModal.open({ fields: labels }) }" … /> 
-->