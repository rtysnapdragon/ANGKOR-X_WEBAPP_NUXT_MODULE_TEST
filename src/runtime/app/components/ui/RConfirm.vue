<template>
  <Teleport to="body">
    <!-- `fade` mode: .fade-enter-active / .fade-leave-active run keyframes on the root and on the card.
         Explicit durations so Vue never ends the transition early on a child's animationend. -->
    <Transition name="r-confirm-fade" :duration="{ enter: 340, leave: 220 }">
      <div
        v-if="!!confirmStore.data"
        class="r-confirm"
        @click.stop
        @pointerdown.stop
        @keydown.esc="!confirmStore.data?.persistent && onCancel()"
      >
        <!-- persistent=true means Esc must NOT close the dialog -->
        <div class="r-confirm__overlay" aria-hidden="true" />

        <div class="r-confirm__content" @pointerdown.stop @click.stop>
          <div
            ref="cardRef"
            class="r-confirm__card"
            :class="`is-${tone}`"
            role="alertdialog"
            aria-modal="true"
            tabindex="-1"
            :aria-labelledby="titleText ? 'r-confirm-title' : undefined"
            :aria-describedby="message ? 'r-confirm-message' : undefined"
            @click.stop
            @pointerdown.stop
          >
            <button
              v-if="confirmStore?.data?.hasCloseBtn ?? false"
              type="button"
              class="r-confirm__close"
              :aria-label="$t('cancel')"
              :disabled="confirmStore.loading"
              @click.stop="onCancel"
            >
              <i class="ri-close-line" />
            </button>

            <div class="r-confirm__head">
              <!-- <span class="r-confirm__icon" aria-hidden="true"><i :class="typeIcon" /></span> -->

              <div class="r-confirm__body">
                <h3 v-if="titleText" id="r-confirm-title" v-html="titleText" class="r-confirm__title"></h3>
                <p v-if="message" id="r-confirm-message" v-html="message" class="r-confirm__message" />

                <div v-if="description" class="r-confirm__description r-confirm__extra">
                  <span v-if="typeof description === 'string'" v-html="description" />
                  <component :is="description" v-else-if="isVNode(description)" />
                  <component :is="description" v-else-if="typeof description === 'object'" />
                </div>

                <component
                  :is="confirmStore.data.descriptionComponent"
                  v-if="confirmStore.data?.descriptionComponent"
                  v-bind="confirmStore.data.descriptionProps || {}"
                />
              </div>
            </div>

            <div class="r-confirm__actions">
              <RBtn type="cancel" :label="labelCancel" size="s" variant="solid" :no-icon="true"
                    :disabled="confirmStore.loading" @click.stop="onCancel" />
              <RBtn :type="btnType" :icon="btnType" :label="labelBtnConfirm" size="s" :color="btnType"
                    :variant="confirmStore.loading ? 'outline' : 'solid'"
                    :no-icon="!confirmStore.loading" :loading="confirmStore.loading" @click.stop="onConfirm" />
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
  <!--
EX
const confirm = useConfirmStore()
confirm.show({
  type:'confirm',
  title:'Confirm',
  message:'Do you want to update?',
  onConfirm: async ()=>{
    console.log('confirm')
  },
  onCancel:async ()=>{
    await console.log('cancel') //for using with api
  }
})
-->
</template>

<script setup>
import { h, isVNode, computed, defineComponent, onBeforeUnmount, nextTick } from 'vue'
import { useConfirmStore } from '../../stores/confirm'
const confirmStore = useConfirmStore();

// const isOpen = computed(() => !!confirmStore.data);
const isOpen = computed({
  get: () => !!confirmStore.data,
  set: (value) => {
    if (!value) {
      confirmStore.hide()
    }
  }
})

// const DescriptionRenderer = computed(() =>
//   defineComponent({
//     setup() {
//       return () => confirmStore.data?.description
//     }
//   })
// )
const DescriptionRenderer = defineComponent({
  props: {
    content: {
      type: [String, Object, Array],
      default: ''
    }
  },
  setup(props) {
    return () => {
      if (typeof props.content === 'string') {
        return h('div', {
          innerHTML: props.content
        })
      }

      if (isVNode(props.content)) {
        return props.content
      }

      if (props.content) {
        return h(props.content)
      }

      return null
    }
  }
})
const { t,te } = useI18n()
const titleProp = computed(() => confirmStore.data?.title);
// const description = computed(() => confirmStore.data?.description ?? "");
const confirmText = computed(() => confirmStore.data?.confirmText || confirmStore.data.labelBtn);
// const cancelText = computed(() => confirmStore.data?.cancelText ?? "Cancel");
// const type = computed(() => confirmStore.data?.type ?? "confirm");
const toast = useToast();
const type = ref("");
const title = ref("");
const message = ref("");
const labelBtnConfirm = ref("");
const description = ref("");

const noIcon = ref(true);
const loading = ref(false);

watch(
  () => confirmStore.data,
  () => {
    if (confirmStore.data) {
      labelCancel.value = t("cancel");
      confirmStore.data.type != undefined
        ? (type.value = confirmStore.data.type)
        : (type.value = "delete"); // if user does't pass type when call store
      if (
        confirmStore.data.type == "delete" ||
        confirmStore.data.type == undefined ||
        confirmStore.data.type == ""
      ) {
        title.value =  titleProp.value || t("confirm");
        message.value = confirmStore.data?.message || t("do_you_want_to_delete");
        labelBtnConfirm.value = confirmText.value || t("delete");
        description.value = confirmStore.data?.description || t("this_action_cannot_be_undone");
      }
      if (confirmStore.data.type == "save") {
        title.value =  titleProp.value || t("confirm");
        message.value = confirmStore.data?.message || t("do_you_want_to_save");
        labelBtnConfirm.value = confirmText.value || t("save");
        description.value = "";
      }
      if (confirmStore.data.type == "update") {
        title.value =  titleProp.value || t("confirm");
        message.value = t("do_you_want_to_update");
        labelBtnConfirm.value = confirmText.value || t("update");
        description.value = "";
      }
      if (confirmStore.data.type == "confirm") {
        type.value = "save";
        title.value =  titleProp.value || t("confirm");
        message.value = '';
        labelBtnConfirm.value = confirmText.value || t("ok");
        description.value = "";
      }
      if (confirmStore.data.type == "warning") {
        type.value = "print";
        title.value =  titleProp.value || '';
        message.value = '';
        labelBtnConfirm.value = confirmText.value || t("ok");
        description.value = "";
      }
      if (confirmStore.data.type == "view") {
        type.value = "view";
        title.value =  titleProp.value || '';
        message.value = '';
        labelBtnConfirm.value = confirmText.value || t("ok");
        description.value = "";
      }
      if (confirmStore.data.type == "create") {
        type.value = "create";
        title.value =  titleProp.value || '';
        message.value = '';
        labelBtnConfirm.value = confirmText.value || t("create");
        description.value = "";
      }
      if (confirmStore.data.type == "update") {
        type.value = "update";
        title.value =  titleProp.value || '';
        message.value = '';
        labelBtnConfirm.value = confirmText.value || t("update");
        description.value = "";
      }
      if (confirmStore.data.type == "info") {
        type.value = "info";
        title.value =  titleProp.value || '';
        message.value = '';
        labelBtnConfirm.value = confirmText.value || t("ok");
        description.value = "";
      }
     if (confirmStore.data.type == "cancel") {
        type.value = "cancel";
        title.value =  titleProp.value || '';
        message.value = '';
        labelBtnConfirm.value = confirmText.value || t("ok");
        description.value = "";
      }
      if (confirmStore.data.type == "custom") {
        type.value = "custom";
        title.value =  titleProp.value || '';
        message.value = '';
        labelBtnConfirm.value = confirmText.value || t("ok");
        description.value = "";
      }

      if (confirmStore.data.title ?? "" != "") title.value = confirmStore.data.title;
      if (confirmStore.data.message ?? "" != "") message.value = confirmStore.data.message;
      if (confirmStore.data.description ?? "" != "") description.value = confirmStore.data.description;
      if (confirmStore.data.labelBtn ?? "" != "") labelBtnConfirm.value = confirmStore.data.labelBtn;
      if (confirmStore.data.labelCancel) labelCancel.value = confirmStore.data.labelCancel;
      if (confirmStore.data.type == "discard") {
        title.value           = tBy({ en: "Discard unsaved changes?", km: "បោះបង់ការផ្លាស់ប្តូរដែលមិនទាន់រក្សាទុក?" });
        message.value         = tBy({ en: "You have unsaved changes. If you leave now, they will be lost.", km: "អ្នកមានការផ្លាស់ប្តូរដែលមិនទាន់បានរក្សាទុក។ ប្រសិនបើចាកចេញឥឡូវនេះ នឹងបាត់បង់ទាំងអស់។" });
        labelBtnConfirm.value = confirmText.value || tBy({ en: "Discard", km: "បោះបង់" });
        labelCancel.value     = tBy({ en: "Keep editing", km: "បន្តកែសម្រួល" });
        description.value     = "";
      }
    }
  }
);


watch(
  () => confirmStore.loading,
  (n) => {
    if (confirmStore.loading === false) {
      confirmStore.hide();
    }
  }
);


watch(
  () => !!confirmStore.data,
  (isOpen) => {
    if (import.meta.client) {
      document.body.style.overflow = isOpen ? 'hidden' : ''
    }
  },
  { immediate: true }
)

// Move focus into the dialog when it opens so Esc works and keyboard users land inside it
const cardRef = ref(null)
watch(
  () => !!confirmStore.data,
  async (isOpen) => {
    if (!isOpen) return
    await nextTick()
    cardRef.value?.focus({ preventScroll: true })
  }
)

onBeforeUnmount(() => {
  if (import.meta.client) {
    document.body.style.overflow = ''
  }
})

// watch(
//   () => confirmStore.data,
//   (val) => {
//     console.log("confirmStore.data changed:", val);
//   },
//   { deep: true }
// );

// watch(
//   () => confirmStore.loading,
//   (val) => {
//     console.log("loading changed:", val);
//   }
// );

async function onConfirm() {
  confirmStore.setLoading(true);

  if (confirmStore.data && typeof confirmStore.data.onConfirm === "function") {
    Promise.resolve(confirmStore.data.onConfirm())
      .then(() => {
        confirmStore.setLoading(false);
      })
      .catch((error) => {
        console.log(error);
        toast.add({title: error.Message, color: 'red' });
        confirmStore.setLoading(false);
      });
  } else {
    // If confirmStore.data or confirmStore.data.onConfirm is undefined, handle accordingly
    confirmStore.setLoading(false);
  }
}

// close only on success (no auto close)
async function onConfirm1() {
  if (confirmStore.loading) return;

  confirmStore.setLoading(true);

  try {
    await confirmStore.data?.onConfirm?.();

    // Close only after success
    confirmStore.hide();
  } catch (error) {
    console.error(error);

    toast.add({
      title: error?.message || 'Error',
      color: 'red'
    });
  } finally {
    confirmStore.setLoading(false);
  }
}
// Dynamic icon based on confirm type using RemixIcon
const _typeConfig = {
  success: { icon: "ri-checkbox-circle-fill", color: "green" },
  warning: { icon: "ri-error-warning-fill", color: "yellow" },
  error: { icon: "ri-close-circle-fill", color: "red" },
  create: { icon: "ri-add-circle-fill", color: "green" },
  update: { icon: "ri-edit-circle-fill", color: "blue" },
  delete: { icon: "ri-delete-bin-fill", color: "red" },
  confirm: { icon: "ri-question-fill", color: "blue" },
  view: { icon: "ri-eye-fill", color: "indigo" },
  info: { icon: "ri-information-fill", color: "blue" },
  print: { icon: "ri-printer-fill", color: "blue" },
  ok: { icon: "ri-check-fill", color: "blue" },
  cancel: { icon: "ri-close-fill", color: "red" },
  save: { icon: "ri-save-line", color: "blue" },
  custom: { icon: "ri-information-fill", color: "blue" },
};
// Tone is derived from the ORIGINAL type. `type.value` gets remapped below
// (warning→print, confirm→save), which would give wrong icons.
const typeConfig = {
  success: { icon: "ri-checkbox-circle-fill", tone: "success" },
  warning: { icon: "ri-error-warning-fill",   tone: "warning" },
  error:   { icon: "ri-close-circle-fill",    tone: "danger"  },
  create:  { icon: "ri-add-circle-fill",      tone: "success" },
  update:  { icon: "ri-edit-circle-fill",     tone: "info"    },
  delete:  { icon: "ri-delete-bin-fill",      tone: "danger"  },
  discard: { icon: "ri-error-warning-fill",   tone: "warning" },
  confirm: { icon: "ri-question-fill",        tone: "accent"  },
  view:    { icon: "ri-eye-fill",             tone: "info"    },
  info:    { icon: "ri-information-fill",     tone: "info"    },
  print:   { icon: "ri-printer-fill",         tone: "warning" },
  ok:      { icon: "ri-check-fill",           tone: "accent"  },
  cancel:  { icon: "ri-close-fill",           tone: "danger"  },
  save:    { icon: "ri-save-line",            tone: "accent"  },
  custom:  { icon: "ri-information-fill",     tone: "info"    },
};
const rawType     = computed(() => confirmStore.data?.type ?? "delete");
const currentType = computed(() => typeConfig[rawType.value] ?? typeConfig.confirm);
const typeIcon    = computed(() => confirmStore.data?.icon ?? currentType.value.icon);
const tone        = computed(() => confirmStore.data?.tone ?? currentType.value.tone);
const btnType     = computed(() => (type.value === "discard" ? "delete" : type.value)); // RBtn knows "delete"
const labelCancel = ref("");

// Explicit `title` wins. Legacy behaviour (translated type name) only when none is given.
const titleText = computed(() => {
  if (confirmStore.data?.title || type.value === "discard") return title.value;
  return te(type.value) ? t(type.value) : title.value;
});

const _currentType = computed(
  () => typeConfig[type.value] ?? typeConfig.confirm
);

const _typeIcon = computed(() => currentType.value.icon);
const colorMap = {
  green: {
    button:
      "bg-green-600 hover:bg-green-700 focus:ring-green-500",
    iconBg: "bg-green-100",
    iconText: "text-green-600",
  },

  yellow: {
    button:
      "bg-yellow-600 hover:bg-yellow-700 focus:ring-yellow-500",
    iconBg: "bg-yellow-100",
    iconText: "text-yellow-600",
  },

  red: {
    button:
      "bg-red-600 hover:bg-red-700 focus:ring-red-500",
    iconBg: "bg-red-100",
    iconText: "text-red-600",
  },

  blue: {
    button:
      "bg-blue-600 hover:bg-blue-700 focus:ring-blue-500",
    iconBg: "bg-blue-100",
    iconText: "text-blue-600",
  },

  indigo: {
    button:
      "bg-indigo-600 hover:bg-indigo-700 focus:ring-indigo-500",
    iconBg: "bg-indigo-100",
    iconText: "text-indigo-600",
  },
};

const typeClasses = computed(() => {
  const color = currentType.value.color

  return colorMap[color] ?? colorMap.blue
})


// Dynamic classes based on confirm type
const typeClasses1 = computed(() => {
  const base = {
    confirmButton: '',
    iconBg: '',
    iconText: ''
  };

  switch (type.value) {
    case 'success':
      return {
        ...base,
        confirmButton: 'bg-green-600 hover:bg-green-700 focus:ring-green-500',
        iconBg: 'bg-green-100',
        iconText: 'text-green-600'
      };
    case 'warning':
      return {
        ...base,
        confirmButton: 'bg-yellow-600 hover:bg-yellow-700 focus:ring-yellow-500',
        iconBg: 'bg-yellow-100',
        iconText: 'text-yellow-600'
      };
    case 'error':
      return {
        ...base,
        confirmButton: 'bg-red-600 hover:bg-red-700 focus:ring-red-500',
        iconBg: 'bg-red-100',
        iconText: 'text-red-600'
      };
    default: // info
      return {
        ...base,
        confirmButton: 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500',
        iconBg: 'bg-blue-100',
        iconText: 'text-blue-600'
      };
  }
});
async function onCancel() {
  if (confirmStore.data.onCancel) await confirmStore.data?.onCancel();
  confirmStore.hide();
}

</script>

<style lang="scss" scoped>
$ease-out: cubic-bezier(0.16, 1, 0.3, 1);
$ease-in: cubic-bezier(0.4, 0, 1, 1);

.r-confirm {
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  isolation: isolate;
  pointer-events: auto;

  &__overlay {
    position: absolute;
    inset: 0;
    background: rgba(8, 9, 14, 0.55);
    backdrop-filter: blur(6px) saturate(120%);
  }

  &__content {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100dvh;
    padding: 1rem;
    pointer-events: none;
  }

  // ── card ─────────────────────────────────────────────
  &__card {
    // --tone: var(--c-accent);
    // --tone-soft: color-mix(in srgb, var(--tone) 12%, transparent);
    // --tone-edge: color-mix(in srgb, var(--tone) 26%, transparent);

    position: relative;
    z-index: 2;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    gap: 22px;
    width: 100%;
    max-width: 420px;
    padding: 20px;
    // padding: 24px 24px 20px;
    background: var(--bg-content);
    color: var(--c-text);
    border: 0;
    border-radius: 20px;
    box-shadow: 0 32px 72px -24px rgba(0, 0, 0, 0.45), 0 4px 14px rgba(0, 0, 0, 0.1);
    transform-origin: center;
    pointer-events: auto;
    outline: none;

    // thin tone-coloured light bar on top edge
    &::before {
      content: "";
      position: absolute;
      inset: 0 0 auto 0;
      height: 3px;
      background: linear-gradient(90deg, transparent, var(--tone), transparent);
      opacity: 0.9;
    }

    // &.is-danger  { --tone: var(--r-c-danger); }
    // &.is-warning { --tone: var(--r-c-warning); }
    // &.is-success { --tone: var(--r-c-success); }
    // &.is-info    { --tone: var(--r-c-info); }
    // &.is-accent  { --tone: var(--c-accent); }
  }

  &__head { display: flex; align-items: flex-start; gap: 16px; }

  &__icon {
    flex: none;
    display: grid;
    place-items: center;
    width: 46px;
    height: 46px;
    font-size: 22px;
    color: var(--tone);
    background: var(--tone-soft);
    border-radius: 14px;
    box-shadow: inset 0 0 0 1px var(--tone-edge);
  }

  &__body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-top: 2px;
  }

  &__title {
    margin: 0;
    font-family: var(--font-600);
    font-size: 1.0625rem;
    font-weight: bold !important;
    line-height: 1.3;
    color: var(--c-text);
  }

  &__message {
    margin: 0;
    font-family: var(--font-400);
    font-size: 0.875rem;
    line-height: 1.55;
  }

  &__description {
    font-family: var(--font-400);
    font-size: 0.875rem;
    line-height: 1.55;
    font-weight: 400;
    // color: var(--color-sub-text);
    color: var(--color-w-b-2);
  }
  &__extra { margin-top: 0.25rem; }

  // ── "changed fields" panel (rendered by RFormBuilder's descriptionComponent) ──
  &__body :deep(.r-confirm__changes) {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 10px;
    padding: 12px;
    background: var(--bg-tertiary);
    border: 1px solid var(--border-input);
    border-radius: 12px;
  }
  &__body :deep(.r-confirm__changes-title) {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--c-muted);
  }
  &__body :deep(.r-confirm__chips) {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  &__body :deep(.r-confirm__chip) {
    padding: 3px 10px;
    font-size: 12px;
    line-height: 1.5;
    color: var(--color-w-b-1);
    background: var(--bg-wrapper);
    border: 1px solid var(--border-input);
    border-radius: 999px;

    &.is-more { color: var(--tone); border-color: var(--tone-edge); background: var(--tone-soft); }
  }

  &__actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
    white-space: nowrap;
  }

  &__close {
    position: absolute;
    top: 14px;
    right: 14px;
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--c-muted);
    font-size: 1.125rem;
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease, transform 0.15s ease;

    &:hover:not(:disabled) { background: var(--bg-hover); color: var(--c-text); }
    &:active:not(:disabled) { transform: scale(0.92); }
    &:disabled { opacity: 0.4; cursor: not-allowed; }
    &:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
  }

  @media (max-width: 480px) {
    &__actions { flex-direction: column-reverse; align-items: stretch; }
  }


  // ── fade mode ───────────────────────────────────────────────
  // Classes land on this root element. The root fades (overlay + card together) and the card
  // comes forward from the back (scale up) on top, so the card lands a beat after the backdrop.
  &.r-confirm-fade-enter-active {
    .r-confirm__overlay { animation: s_fade 0.3s ease-out both; }
    .r-confirm__card { animation: s_confirm 0.34s $ease-out both; }
  }

  &.r-confirm-fade-leave-active {
    .r-confirm__overlay { animation: h_fade 0.2s ease-in both; }
    .r-confirm__card { animation: h_confirm 0.2s $ease-in both; }
  }
}
@keyframes s_fade { from { opacity: 0; } }
@keyframes h_fade { to { opacity: 0; } }
@keyframes s_confirm { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
@keyframes h_confirm { from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(0.94); } }
</style>


<!--
Usage

Normal confirmation:

confirmStore.show({
  type: "confirm",
  title: "Confirm Action",
  description: "Do you want to continue?",
});

Delete confirmation:

confirmStore.show({
  type: "delete",
  title: "Delete Academic Setting",
  description:
    "Are you sure you want to delete this academic setting?",
});

Create:

const confirmStore = useConfirmStore()
confirmStore.show({
  type: "create",
  title: "Create Academic Setting",
  description:
    "Do you want to create this academic setting?",
}); -->
