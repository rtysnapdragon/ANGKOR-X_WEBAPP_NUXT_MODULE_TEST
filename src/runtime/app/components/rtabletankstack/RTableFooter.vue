<template>
  <div v-if="options?.info || options?.paging" class="pg">
    <!-- left: record count + caller slots -->
    <div class="pg__left">
      <slot name="footerLeft" />
      <div v-if="options?.info" class="pg__info">
        <!-- {{ moreFn?.showing(Number(perPage),Number(total)) }} -->
        <span class="pg__info-label">{{ t('total_record') }}</span>
        <strong class="pg__info-count">: <AnimatedValue :value="total" :num-font-size="12" :loading="loading"/></strong>
        <!-- <span v-if="total > 0" class="pg__info-range">{{ fmt(from) }}–{{ fmt(to) }}</span> -->
      </div>
      <div class="pg__other">
        <slot name="footerCenter" />
      </div>
    </div>

    <!-- right: rows per page + pager -->
    <div v-if="options?.paging" ref="paginationTBL" class="pg__right">
      <!-- <RSelectRecord v-model="selected" mode="nuxtui" @select="emit('selectRecords', selected)" /> -->
      <RSelectRecord v-model="selected" mode="nuxtui" :total="total" @select="emit('selectRecords', selected)" />
      <nav class="pg__nav" :aria-label="t('pagination')">
        <UPagination
          :page="current"
          :total="total"
          :items-per-page="perPage"
          :sibling-count="isMobile ? 0 : 1"
          :show-edges="!isMobile"
          :disabled="loading"
          ellipsis-color="neutral"
          ellipsis-variant="outline"
          size="sm"
          :ui="ui"
          @update:page="go"
        >
          <!--
            Each control is wrapped in one <span>: Reka merges its own props onto the slot's
            root element, and RTooltip may render more than one root. Our @click does the work;
            Reka's duplicate call lands on the same page, so it is harmless.
          -->
          <template #first>
            <span class="pg__slot">
              <RTooltip :text="t('first_page')">
                <UButton class="pg__btn pg__btn--flip" color="neutral" variant="outline" icon="i-heroicons-chevron-double-left-20-solid" :aria-label="t('first_page')" :disabled="loading || current <= 1" @click="go(1)" />
              </RTooltip>
            </span>
          </template>

          <template #prev>
            <span class="pg__slot">
              <RTooltip :text="t('previous_page')">
                <UButton class="pg__btn pg__btn--flip" color="neutral" variant="outline" icon="i-heroicons-chevron-left-20-solid" :aria-label="t('previous_page')" :disabled="loading || current <= 1" @click="go(current - 1)" />
              </RTooltip>
            </span>
          </template>

          <template #item="{ item }">
            <span class="pg__slot">
              <RTooltip :text="`${t('page')} ${fmt(item.value)}`">
                <UButton
                  class="pg__btn pg__btn--page"
                  :class="{ 'is-active': item.value === current }"
                  color="neutral"
                  variant="outline"
                  :label="fmt(item.value)"
                  :aria-label="`${t('page')} ${fmt(item.value)}`"
                  :aria-current="item.value === current ? 'page' : undefined"
                  :disabled="loading"
                  @click="go(item.value)"
                />
              </RTooltip>
            </span>
          </template>

          <template #next>
            <span class="pg__slot">
              <RTooltip :text="t('next_page')">
                <UButton class="pg__btn pg__btn--flip" color="neutral" variant="outline" icon="i-heroicons-chevron-right-20-solid" :aria-label="t('next_page')" :disabled="loading || current >= lastPage" @click="go(current + 1)" />
              </RTooltip>
            </span>
          </template>

          <template #last>
            <span class="pg__slot">
              <RTooltip :text="t('last_page')">
                <UButton class="pg__btn pg__btn--flip" color="neutral" variant="outline" icon="i-heroicons-chevron-double-right-20-solid" :aria-label="t('last_page')" :disabled="loading || current >= lastPage" @click="go(lastPage)" />
              </RTooltip>
            </span>
          </template>
        </UPagination>
      </nav>
    </div>
  </div>
</template>

<script setup>
/**
 * Table footer: record count, rows-per-page select and Nuxt UI 4 pagination.
 * Public API is unchanged from the previous version:
 *   props   pageCount (rows per page), total, options { info, paging }, totalPages (unused), loading
 *   models  page, selected (rows per page chosen in RSelectRecord)
 *   emits   changePagination(page), selectRecords(selected)
 */
const props = defineProps({
  pageCount: { type: [Number, String], default: 10 },
  total: { type: [Number, String], default: 0 },
  options: { type: Object, default: () => ({}) },
  totalPages: { type: [Number, String], default: null }, // kept so existing callers don't warn
  loading: { type: Boolean, default: false },
})
const emit = defineEmits(['changePagination', 'selectRecords'])
const page = defineModel('page')
const selected = defineModel('selected')

const { t } = useI18n()

const paginationTBL = ref()
useScroll(paginationTBL, { behavior: 'smooth' })
useOnScroll(paginationTBL)

// phones: current page + controls only (SSR-safe, no manual resize listener)
const isMobile = useMediaQuery('(max-width: 767px)')
const moreFn = computed(() => ({
  showing: (n, t) => tBy({en:`Showing ${fmt(n)} of ${fmt(t)} records`, km:`កំពុងបង្ហាញ ${fmt(n)} ក្នុងចំណោម ${fmt(t)}`}),
}))
/* ───────── numbers ───────── */
const total = computed(() => Math.max(0, Number(props.total) || 0))
// the select is the source of truth once the user has picked a value
const perPage = computed(() => Number(selected.value) || Number(props.pageCount) || 10)
const lastPage = computed(() => Math.max(1, Math.ceil(total.value / perPage.value)))
const current = computed(() => Math.min(Math.max(Number(page.value) || 1, 1), lastPage.value))
const from = computed(() => (total.value ? (current.value - 1) * perPage.value + 1 : 0))
const to = computed(() => Math.min(current.value * perPage.value, total.value))
const _fmt = (n) => Number(n || 0).toLocaleString('en-US')
const fmt = (n) => formatNumber(Number(n || 0))

/* ───────── navigation ───────── */
function go(n) {
  const target = Math.min(Math.max(Number(n) || 1, 1), lastPage.value)
  if (target !== Number(page.value)) page.value = target
}

watch(page, (n) => {
  if (isNotEmpty(n)) emit('changePagination', n)
})

// rows were removed/filtered and the current page no longer exists: fall back to the last one
watch(lastPage, (last) => {
  if (!props.loading && total.value > 0 && Number(page.value) > last) page.value = last
})

/* ───────── Nuxt UI 4 slot classes (all visuals live in the Sass below) ───────── */
const ui = {
  root: 'pg__pager',
  list: 'pg__list',
  ellipsis: 'pg__ellipsis',
  label: 'pg__label',
}
</script>

<style lang="scss">
$pg-size: 30px;
$pg-radius: 10px;
$pg-accent: var(--color-primary, var(--c-accent, #ff8c42));
$pg-on-accent: var(--color-text-in-primary-500, #1a1510);
$pg-border: var(--c-border, rgba(255, 140, 66, 0.16));
$pg-surface: var(--color-primary, var(--bg-surface, #fff));
$pg-text: var(--c-text, #1a1510);
$pg-muted: var(--c-muted, #8a7f72);
$pg-hover: var(--color-primary-hover, rgba(133, 129, 127, 0.2));

@mixin pg-focus {
  &:focus-visible { outline: 2px solid $pg-accent; outline-offset: 2px; }
}

.pg {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 16px;
  padding: 14px 0;

  /* ── left ── */
  &__left { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; min-width: 0; }
  &__other { display: contents; }

  // &__info {
  //   display: inline-flex; align-items: baseline; gap: 6px;
  //   padding: 6px 12px;
  //   border-radius: 999px;
  //   border: 1px solid $pg-border;
  //   background: $pg-surface;
  //   font-size: 13px;
  //   color: $pg-muted;
  //   white-space: nowrap;
  // }
  &__info-count { font-weight: 700; color: $pg-text; font-variant-numeric: tabular-nums; }
  &__info-range { font-size: 12px; font-variant-numeric: tabular-nums; }

  /* ── right ── */
  &__right { display: flex; align-items: center; gap: 8px; min-width: 0; }
  // &__records { display: inline-flex; }
  &__nav { min-width: 0; }
  &__slot { display: inline-flex; }

  /* Nuxt UI pager structure (classes passed through :ui) */
  &__pager { display: block;}
  &__list { display: flex; align-items: center; gap: 6px;}
  &__label { min-width: 20px; text-align: center;}

  // &__ellipsis {
  //   display: inline-flex; align-items: center; justify-content: center;
  //   width: $pg-size; height: $pg-size;
  //   color: $pg-muted;
  //   pointer-events: none;
  // }

  &__ellipsis.pg__ellipsis { //custom ellipsis styling
    display: inline-flex; align-items: center; justify-content: center;
    min-width: $pg-size; width: auto; height: $pg-size; padding: 0 8px;
    border-radius: $pg-radius;
    border: 1px solid $pg-border;
    background: $pg-surface !important;
    color: $pg-text;
    box-shadow: none;
    pointer-events: none; // decorative, not clickable
  }

  /* ── buttons: override UButton (outline / neutral) ──
     Nuxt UI 4 ships Tailwind v4 utilities inside @layer, so these un-layered rules win
     without !important. The doubled class keeps them ahead of other un-layered CSS. */
  &__btn.pg__btn {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: $pg-size; width: auto; height: $pg-size; padding: 0 8px;
    border-radius: $pg-radius;
    border: 1px solid $pg-border;
    background: $pg-surface !important;
    color: $pg-text;
    box-shadow: none;
    font-size: 11px !important; font-weight: 600; font-variant-numeric: tabular-nums;
    transition: background 0.15s, border-color 0.15s, color 0.15s, transform 0.15s;
    @include pg-focus;

    &:hover:not(:disabled):not(.is-active) { background: $pg-hover !important; border-color: none;}
    &:active:not(:disabled) { transform: scale(0.96); }

    &.is-active {
      background: var(--c-active);
      // border-color: $pg-accent;
      border: none;
      color: black !important;
      // color: var(--c-text) !important;
      cursor: default;
    }

    &:disabled { opacity: 0.45; cursor: not-allowed;color: black !important; }
    &.is-active:disabled { opacity: 1; } // keep the current page readable while loading

    // first / previous / next / last: icon size follows font-size
    &--flip {
      font-size: 13px !important;
      > :first-child { width: 1em; height: 1em; }
    }

    // chevrons mirror in right-to-left layouts
    [dir='rtl'] &--flip > :first-child { transform: scaleX(-1); }
  }

  /* ── phones: stack, keep the pager on one line ── */
  @media (max-width: 767px) {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
    &__left { justify-content: space-between; }
    &__right { justify-content: space-between; }
    &__list { gap: 4px; }
  }

  @media (prefers-reduced-motion: reduce) {
    &__btn.pg__btn { transition: none; &:active:not(:disabled) { transform: none; } }
  }
}

/* inside modals / content panels the surface token differs */
// .r-content,
// .r-modal {
//   .pg__btn.pg__btn:not(.is-active) { background: var(--bg-wrapper, #{$pg-surface}); }
// }

//For the modal/content override, extend the existing selector so it matches the other buttons:
.r-content,
.r-modal {
  .pg__btn.pg__btn:not(.is-active),
  .pg__ellipsis.pg__ellipsis { background: var(--bg-wrapper, #{$pg-surface}); }
}
</style>