<template>
  <RPopoverPanel
    v-if="hasTasks"
    mode="click"
    side="bottom"
    align="end"
    :side-offset="8"
    size="auto"
    no-padding
    :panel-style="{ width: '320px', maxWidth: '85vw' }"
  >
    <!-- Trigger: the circular progress indicator button -->
    <button
      type="button"
      class="upload-status"
      :class="[`upload-status--${state}`, { 'is-active': uploading }]"
      :title="label"
      :aria-label="label"
    >
      <span class="upload-status__ring" :style="ringStyle" aria-hidden="true" />
      <Transition name="us-icon" mode="out-in">
        <i :key="icon" :class="icon" aria-hidden="true" />
      </Transition>
      <span v-if="uploading && activeCount > 1" class="upload-status__badge">{{ activeCount }}</span>
    </button>

    <!-- Panel: task list -->
    <template #body>
      <div class="us-panel" role="dialog" :aria-label="t('rtyCms.upload.title')">
        <header class="us-panel__head">
          <span class="us-panel__title">
            {{ t('rtyCms.upload.title') }}
            <em v-if="uploading">· {{ activeCount }}</em>
          </span>
          <button
            v-if="finishedCount"
            type="button"
            class="us-panel__clear"
            @click="store.clearFinished()"
          >
            {{ t('rtyCms.upload.clear') }}
          </button>
        </header>

        <ul class="us-panel__list">
          <li
            v-for="task in ordered"
            :key="task.id"
            class="us-task"
            :class="`us-task--${task.status}`"
          >
            <i :class="TASK_ICONS[task.status]" class="us-task__icon" aria-hidden="true" />
            <div class="us-task__main">
              <div class="us-task__row">
                <span class="us-task__name" :title="task.name">{{ task.name }}</span>
                <span class="us-task__meta">{{ taskMeta(task) }}</span>
              </div>
              <div v-if="task.status === 'uploading' || task.status === 'pending'" class="us-task__bar">
                <span class="us-task__fill" :style="{ width: `${task.progress}%` }" />
              </div>
              <p v-else-if="task.status === 'error' && task.error" class="us-task__error">
                {{ task.error }}
              </p>
            </div>
            <button
              v-if="isActive(task.status)"
              type="button"
              class="us-task__cancel"
              :title="t('rtyCms.upload.cancel')"
              @click="store.cancel(task.id)"
            >
              <i class="ri-close-line" />
            </button>
          </li>
        </ul>
      </div>
    </template>
  </RPopoverPanel>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia'
import type { UploadStatus, UploadTask } from '~/stores/upload'

type IndicatorState = 'uploading' | 'error' | 'done'

const { t }   = useI18n()
const store   = useUploadStore()
const { uploading, activeCount, hasTasks, hasError, finishedCount, overallProgress, ordered } =
  storeToRefs(store)

const state = computed<IndicatorState>(() => {
  if (uploading.value) return 'uploading'
  if (hasError.value)  return 'error'
  return 'done'
})

const ICONS: Record<IndicatorState, string> = {
  uploading: 'ri-upload-cloud-2-line',
  error:     'ri-error-warning-line',
  done:      'ri-checkbox-circle-line',
}

const LABELS: Record<IndicatorState, string> = {
  uploading: 'rtyCms.upload.uploading',
  error:     'rtyCms.upload.failed',
  done:      'rtyCms.upload.uploaded',
}

const TASK_ICONS: Record<UploadStatus, string> = {
  pending:   'ri-time-line',
  uploading: 'ri-loader-4-line',
  success:   'ri-checkbox-circle-fill',
  error:     'ri-error-warning-fill',
  canceled:  'ri-close-circle-fill',
}

const icon  = computed(() => ICONS[state.value])
const label = computed(() =>
  uploading.value ? `${t(LABELS[state.value])} ${overallProgress.value}%` : t(LABELS[state.value])
)

const ringStyle = computed(() => {
  const pct = uploading.value ? overallProgress.value : state.value === 'done' ? 100 : 0
  return { background: `conic-gradient(var(--us-tone) ${pct * 3.6}deg, transparent 0deg)` }
})

const isActive = (status: UploadStatus) => status === 'uploading' || status === 'pending'

function taskMeta(task: UploadTask): string {
  if (isActive(task.status)) return `${task.progress}%`
  if (task.status === 'success') return t('rtyCms.upload.uploaded')
  if (task.status === 'error')   return t('rtyCms.upload.failed')
  return t('rtyCms.upload.canceled')
}

let hideTimer: ReturnType<typeof setTimeout> | undefined
watch([uploading, finishedCount], () => {
  if (hideTimer) { clearTimeout(hideTimer); hideTimer = undefined }
  if (!uploading.value && finishedCount.value > 0) {
    hideTimer = setTimeout(() => store.clearFinished(), 6000)
  }
})

onBeforeUnmount(() => {
  if (hideTimer) clearTimeout(hideTimer)
})
</script>

<style lang="scss" scoped>
// ── Indicator button ──────────────────────────────────────────────────────
.upload-status {
  --size:    26.5px;
  // SARIKA token replaces hardcoded #6366f1
  --us-tone: var(--c-accent);

  position:      relative;
  display:       inline-grid;
  place-items:   center;
  flex-shrink:   0;
  width:         var(--size);
  height:        var(--size);
  padding:       0;
  border:        none;
  border-radius: 50%;
  color:         var(--us-tone);
  background:    none;
  cursor:        pointer;
  transition:    color 0.3s ease, opacity 0.15s ease;

  &__ring {
    position:      absolute;
    inset:         0;
    border-radius: 50%;
    pointer-events: none;
    -webkit-mask:  radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 2px));
    mask:          radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 2px));
  }

  i {
    position:  relative;
    font-size: calc(var(--size) * 0.5);
    line-height: 1;
    color:     currentColor;
  }

  &__badge {
    position:      absolute;
    top:           -4px;
    right:         -4px;
    min-width:     14px;
    height:        14px;
    padding:       0 3px;
    border-radius: var(--r-full, 9999px);
    background:    var(--us-tone);
    color:         #fff;
    font-size:     9px;
    font-weight:   700;
    line-height:   14px;
    text-align:    center;
  }

  &--uploading {
    --us-tone: var(--c-accent);
    i { animation: us-spin 1s linear infinite; }
  }
  &--error { --us-tone: var(--c-danger); }
  &--done  { --us-tone: var(--c-success); }

  &:hover { opacity: 0.85; }
}

// ── Icon swap ─────────────────────────────────────────────────────────────
.us-icon-enter-active, .us-icon-leave-active { transition: opacity 0.18s ease, transform 0.18s ease; }
.us-icon-enter-from,   .us-icon-leave-to     { opacity: 0; transform: scale(0.6); }

// ── Task panel (inside RPopoverPanel #body slot, scoped via :deep not needed) ─
.us-panel {
  display:        flex;
  flex-direction: column;
  max-height:     min(60vh, 420px);
  // background comes from RPopoverPanel .rpp-panel — no need to re-declare

  &__head {
    display:         flex;
    align-items:     center;
    justify-content: space-between;
    gap:             var(--sp-2, 8px);
    padding:         var(--sp-2, 10px) var(--sp-3, 12px);
    border-bottom:   1px solid var(--c-border);
    flex-shrink:     0;
  }

  &__title {
    font-size:   0.8125rem;
    font-weight: 600;
    color:       var(--c-text);
    em { font-style: normal; color: var(--c-muted); }
  }

  &__clear {
    border:      none;
    background:  none;
    padding:     0;
    font-size:   0.75rem;
    color:       var(--c-accent);
    cursor:      pointer;
    font-family: var(--font-fallback, inherit);
    &:hover { text-decoration: underline; }
  }

  &__list {
    list-style:  none;
    margin:      0;
    padding:     var(--sp-1, 4px);
    overflow-y:  auto;
    // SARIKA scrollbar
    scrollbar-width: thin;
    scrollbar-color: var(--color-w-b-3, #9ca3af) transparent;
    &::-webkit-scrollbar        { width: 4px; }
    &::-webkit-scrollbar-track  { background: transparent; }
    &::-webkit-scrollbar-thumb  { background: var(--color-w-b-3); border-radius: var(--r-full, 9999px); }
  }
}

.us-task {
  display:       flex;
  align-items:   flex-start;
  gap:           var(--sp-2, 8px);
  padding:       var(--sp-2, 8px);
  border-radius: var(--r-md, 8px);

  &__icon {
    margin-top:  1px;
    font-size:   1rem;
    line-height: 1.25rem;
    color:       var(--c-muted);
  }

  &--uploading &__icon { animation: us-spin 1s linear infinite; color: var(--c-accent); }
  &--success   &__icon { color: var(--c-success); }
  &--error     &__icon { color: var(--c-danger);  }

  &__main { flex: 1; min-width: 0; }

  &__row {
    display:         flex;
    align-items:     baseline;
    justify-content: space-between;
    gap:             var(--sp-2, 8px);
  }

  &__name {
    font-size:     0.78rem;
    color:         var(--c-text);
    overflow:      hidden;
    text-overflow: ellipsis;
    white-space:   nowrap;
  }

  &__meta { flex-shrink: 0; font-size: 0.68rem; color: var(--c-muted); }

  &__bar {
    margin-top:    0.35rem;
    height:        4px;
    border-radius: var(--r-full, 9999px);
    background:    color-mix(in srgb, var(--c-muted) 15%, transparent);
    overflow:      hidden;
  }

  &__fill {
    display:       block;
    height:        100%;
    border-radius: var(--r-full, 9999px);
    background:    var(--c-accent);
    transition:    width 0.2s ease;
  }

  &__error {
    margin:        0.3rem 0 0;
    font-size:     0.7rem;
    color:         var(--c-danger);
    overflow:      hidden;
    text-overflow: ellipsis;
  }

  &__cancel {
    flex-shrink:   0;
    display:       inline-grid;
    place-items:   center;
    width:         20px;
    height:        20px;
    border:        none;
    border-radius: 50%;
    background:    none;
    color:         var(--c-muted);
    cursor:        pointer;
    transition:    background var(--t-fast, 0.15s), color var(--t-fast, 0.15s);
    &:hover { background: color-mix(in srgb, var(--c-muted) 12%, transparent); color: var(--c-text); }
  }
}

@keyframes us-spin { to { transform: rotate(360deg); } }

@media (prefers-reduced-motion: reduce) {
  .upload-status i, .us-task__icon { animation: none !important; }
}
</style>