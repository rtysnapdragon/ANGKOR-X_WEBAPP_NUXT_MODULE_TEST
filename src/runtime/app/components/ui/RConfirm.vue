<template>
  <Teleport to="body">
    <!-- `fade` mode: .fade-enter-active / .fade-leave-active run keyframes on the root and on the card.
         Explicit durations so Vue never ends the transition early on a child's animationend. -->
    <Transition name="fade" :duration="{ enter: 340, leave: 220 }">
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
            role="dialog"
            aria-modal="true"
            tabindex="-1"
            :aria-labelledby="title ? 'r-confirm-title' : undefined"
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

            <!-- Body: title, message, then whatever description the caller passes (string / VNode / component) -->
            <div class="r-confirm__body">
              <h3 v-if="title" id="r-confirm-title" v-html="$t(`${type}`) || title" class="r-confirm__title" />

              <p v-if="message" v-html="message" class="r-confirm__message" />

              <div v-if="description" class="r-confirm__description r-confirm__extra">
                <!-- String -->
                <span v-if="typeof description === 'string'" v-html="description" />

                <!-- Vue VNode -->
                <component :is="description" v-else-if="isVNode(description)" />

                <!-- Vue Component -->
                <component :is="description" v-else-if="typeof description === 'object'" />
              </div>

              <!-- Component with props -->
              <component
                :is="confirmStore.data.descriptionComponent"
                v-if="confirmStore.data?.descriptionComponent"
                v-bind="confirmStore.data.descriptionProps || {}"
              />
            </div>

            <!-- Actions -->
            <div class="r-confirm__actions">
              <RBtn
                type="cancel"
                :label="$t('cancel')"
                size="s"
                variant="solid"
                :no-icon="true"
                :disabled="confirmStore.loading"
                @click.stop="onCancel"
              />
              <RBtn
                :type="type"
                :icon="type"
                :label="labelBtnConfirm"
                size="s"
                :variant="confirmStore.loading ? 'outline' : 'solid'"
                :no-icon="!confirmStore.loading"
                :loading="confirmStore.loading"
                @click.stop="onConfirm"
              />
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
// const title = computed(() => confirmStore.data?.title ?? "");
// const description = computed(() => confirmStore.data?.description ?? "");
const confirmText = computed(() => confirmStore.data?.confirmText ?? "Confirm");
// const cancelText = computed(() => confirmStore.data?.cancelText ?? "Cancel");
// const type = computed(() => confirmStore.data?.type ?? "confirm");
const { t } = useI18n()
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
      confirmStore.data.type != undefined
        ? (type.value = confirmStore.data.type)
        : (type.value = "delete"); // if user does't pass type when call store
      if (
        confirmStore.data.type == "delete" ||
        confirmStore.data.type == undefined ||
        confirmStore.data.type == ""
      ) {
        title.value = t("confirm");
        message.value = t("do_you_want_to_delete");
        labelBtnConfirm.value = t("delete");
        description.value = "";
      }
      if (confirmStore.data.type == "save") {
        title.value = t("confirm");
        message.value = t("do_you_want_to_save");
        labelBtnConfirm.value = t("save");
        description.value = "";
      }
      if (confirmStore.data.type == "update") {
        title.value = t("confirm");
        message.value = t("do_you_want_to_update");
        labelBtnConfirm.value = t("update");
        description.value = "";
      }
      if (confirmStore.data.type == "confirm") {
        type.value = "save";
        labelBtnConfirm.value = t("ok");
        description.value = "";
      }
      if (confirmStore.data.type == "warning") {
        type.value = "print";
        labelBtnConfirm.value = t("ok");
        description.value = "";
      }
      if (confirmStore.data.type == "view") {
        type.value = "view";
        labelBtnConfirm.value = t("ok");
        description.value = "";
      }
      if (confirmStore.data.type == "create") {
        type.value = "create";
        labelBtnConfirm.value = t("create");
        description.value = "";
      }
      if (confirmStore.data.type == "update") {
        type.value = "update";
        labelBtnConfirm.value = t("update");
        description.value = "";
      }
      if (confirmStore.data.type == "info") {
        type.value = "info";
        labelBtnConfirm.value = t("ok");
        description.value = "";
      }
     if (confirmStore.data.type == "cancel") {
        type.value = "cancel";
        labelBtnConfirm.value = t("ok");
        description.value = "";
      }
      if (confirmStore.data.type == "custom") {
        type.value = "custom";
        labelBtnConfirm.value = t("ok");
        description.value = "";
      }

      if (confirmStore.data.title ?? "" != "") title.value = confirmStore.data.title;
      if (confirmStore.data.message ?? "" != "") message.value = confirmStore.data.message;
      if (confirmStore.data.description ?? "" != "") description.value = confirmStore.data.description;
      if (confirmStore.data.labelBtn ?? "" != "") labelBtnConfirm.value = confirmStore.data.labelBtn;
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
const typeConfig = {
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

const currentType = computed(
  () => typeConfig[type.value] ?? typeConfig.confirm
);

const typeIcon = computed(() => currentType.value.icon);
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
// ClickUp-style motion: a fast start with a long, soft landing on the way in, and a quicker,
// plainer exit so the UI never feels like it is making you wait.
$ease-out: cubic-bezier(0.16, 1, 0.3, 1);
$ease-in: cubic-bezier(0.4, 0, 1, 1);

.r-confirm {
  position: fixed;
  inset: 0;
  z-index: 2147483647;

  // Block all pointer interactions with background elements.
  isolation: isolate;
  pointer-events: auto;

  &__overlay {
    position: absolute;
    inset: 0;
    z-index: 0;
    background: rgba(9, 11, 17, 0.55);
    backdrop-filter: blur(3px);
  }

  // Centering layer. Clicks pass through it; only the card takes pointer events.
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

  &__card {
    position: relative;
    z-index: 2;
    width: 100%;
    max-width: 440px;
    padding: 1.25rem 1.375rem 1.125rem;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;

    background: var(--bg-c-card);
    color: var(--c-text);
    // border: 1px solid color-mix(in srgb, var(--c-border) 70%, transparent);
    border-radius: 1rem;
    box-shadow:
      0 24px 64px -16px rgba(0, 0, 0, 0.5),
      0 2px 6px rgba(0, 0, 0, 0.2);
    transform-origin: center;

    // Allow interactions inside the dialog.
    pointer-events: auto;
    outline: none;
  }

  &__close {
    position: absolute;
    top: 0.875rem;
    right: 0.875rem;
    display: grid;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    border: 0;
    border-radius: 0.5rem;
    background: transparent;
    color: var(--c-muted);
    font-size: 1.125rem;
    cursor: pointer;
    transition:
      background 0.15s ease,
      color 0.15s ease,
      transform 0.15s ease;

    &:hover:not(:disabled) {
      background: color-mix(in srgb, var(--c-text) 10%, transparent);
      color: var(--c-text);
    }

    &:active:not(:disabled) {
      transform: scale(0.92);
    }

    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    &:focus-visible {
      outline: 2px solid var(--color-accent, #4f63d2);
      outline-offset: 2px;
    }
  }

  &__body {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    // padding-right: 2rem; // room for the close button
    text-align: left;
  }

  &__title {
    font-family: var(--font-600);
    font-size: 1.0625rem;
    font-weight: 700;
    line-height: 1.3;
    color: var(--c-text);
  }

  &__message {
    font-family: var(--font-400);
    font-size: 0.875rem;
    line-height: 1.55;
    color: var(--color-w-b-2);
  }

  &__description {
    font-family: var(--font-400);
    font-size: 0.875rem;
    line-height: 1.55;
    color: var(--color-sub-text);
  }

  &__extra {
    margin-top: 0.25rem; // breathing room above a caller-supplied VNode (e.g. a checkbox row)
  }

  &__actions {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: flex-end;
    gap: 0.5rem;
    white-space: nowrap;
  }

  // ── fade mode ───────────────────────────────────────────────
  // Classes land on this root element. The root fades (overlay + card together) and the card
  // comes forward from the back (scale up) on top, so the card lands a beat after the backdrop.
  &.fade-enter-active {
    animation: s_wrapper 0.3s ease-out both;

    .r-confirm__card {
      animation: s_confirm 0.34s $ease-out both;
    }
  }

  &.fade-leave-active {
    animation: h_wrapper 0.2s ease-in both;

    .r-confirm__card {
      animation: h_confirm 0.2s $ease-in both;
    }
  }
}

@keyframes s_wrapper {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes s_confirm {
  // Starts "behind" (smaller, faded) and comes forward to full size: no vertical movement
  from {
    opacity: 0;
    transform: scale(0.9);
  }

  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes h_wrapper {
  from {
    opacity: 1;
  }

  to {
    opacity: 0;
  }
}

@keyframes h_confirm {
  // Recedes back the way it came
  from {
    opacity: 1;
    transform: scale(1);
  }

  to {
    opacity: 0;
    transform: scale(0.94);
  }
}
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