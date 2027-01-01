<template>
  <RPopover arrow v-model="tipModel" :content="{ side: 'bottom-end'}">
    <template #trigger>
      <RTooltip arrow :text="label">
        <button class="lang-switcher__btn" type="button" :aria-label="label">
          <img :src="current?.flag" alt="" />
        </button>
      </RTooltip>
    </template>
    <div class="lang-switcher" :class="{ 'is-switching': switching }">
      <ul class="lang-switcher__menu">
        <li v-for="l in localesLangs" :key="l.code">
          <button
            class="lang-switcher__option"
            :class="{ 'is-active': locale === l.code }"
            :disabled="locale === l.code || switching"
            type="button"
            @click="select(l.code)"
          >
            <img :src="l.flag" alt="" />
            <span class="lang-switcher__name">{{ l.name }}</span>
          </button>
        </li>
      </ul>
    </div>
  </RPopover>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { locale, locales, setLocale, t } = useI18n()
const { str } = rtyHelper()
const menuOpen = ref(false)
const tipOpen = ref(false)
const switching = ref(false)

// The label must never sit on top of the open menu.
const tipModel = computed({
  get: () => tipOpen.value && !menuOpen.value,
  set: (value) => {
    tipOpen.value = value && !menuOpen.value
  },
})

// Same cookie nuxt.config `i18n.detectBrowserLanguage.cookieKey` restores the language from.
const LANG_COOKIE = str?.langCode || 'i18n_redirected'
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365
const langCookie = useCookie(LANG_COOKIE, {
  maxAge: COOKIE_MAX_AGE,
  path: '/',
  sameSite: 'lax',
})

const label = computed(() => t('switch_language'))
const localesLangs = computed(() =>
  locales.value.map((lang) => ({
    code: lang.code,
    name: lang.name,
    flag: `/flags/${lang.code === 'en' ? 'gb' : lang.code === 'km' ? 'kh' : 'cn'}.svg`,
  })),
)
const current = computed(() => localesLangs.value.find((l) => l.code === locale.value))
function persist(code) {
  langCookie.value = code
  if (import.meta.client && !document.cookie.split('; ').includes(`${LANG_COOKIE}=${code}`)) {
    document.cookie = `${LANG_COOKIE}=${encodeURIComponent(code)}; Max-Age=${COOKIE_MAX_AGE}; Path=/; SameSite=Lax`
  }
}
async function select(code) {
  if (switching.value || code === locale.value) return
  if (!localesLangs.value.some((l) => l.code === code)) return
  switching.value = true
  menuOpen.value = false
  tipOpen.value = false

  persist(code)
  await setLocale(code)
  await nextTick()
  persist(code) // setLocale may rewrite the cookie; make sure OUR value is the one that stays

  // const target = localePath('/', code) // explicit: never depends on the locale having flipped yet
  window.location?.reload()
  // if (typeof ui?.hardReload === 'function') ui.hardReload(target)
  // else window.location.assign(target)
}
</script>

<style lang="scss" scoped>
.lang-switcher {
  position: relative;
  display: inline-flex;

  &.is-switching {
    opacity: 0.6;
    pointer-events: none;
  }
}

// ── Trigger button ────────────────────────────────────────────────────────
.lang-switcher__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 3px;
  width: 28px !important;
  height: 28px !important;
  border-radius: var(--rounded-full, 9999px);
  border: 1px solid var(--c-border);
  background: transparent;
  color: var(--color-sub-text);
  cursor: pointer;
  transition:
    border-color var(--t-fast, 0.15s) ease,
    box-shadow var(--t-fast, 0.15s) ease;

  &:hover,
  &[data-state='open'] {
    border-color: var(--color-primary,var(--c-accent));
    // box-shadow: var(--glow-accent-sm, 0 0 8px rgba(255, 140, 66, 0.2));
  }

  img {
    // width: 22px !important;
    // height: 22px !important;
    border-radius: 50%;
    object-fit: cover;
    display: block;
  }
}

// ── Language list (RPopoverPanel #body) ───────────────────────────────────
.lang-switcher__menu {
  list-style: none;
  margin: 0;
  padding: var(--sp-1, 4px);
}

.lang-switcher__option {
  display: flex;
  align-items: center;
  gap: var(--sp-3, 12px);
  width: 100%;
  padding: var(--sp-2, 8px) var(--sp-3, 12px);
  border: none;
  border-radius: var(--r-full, 9999px);
  background: transparent;
  color: var(--c-muted);
  font-size: 0.8125rem;
  font-family: var(--font-fallback, inherit);
  cursor: pointer;
  transition:
    background var(--t-fast, 0.15s) ease,
    color var(--t-fast, 0.15s) ease;

  &:hover:not(:disabled) {
    background: color-mix(in srgb, var(--c-accent) 10%, transparent);
    color: var(--c-accent);
  }

  &.is-active {
    color: var(--c-accent);
    font-weight: 600;
    pointer-events: none;
    opacity: 0.85;
  }

  img {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    object-fit: cover;
    border: 1px solid color-mix(in srgb, var(--c-success) 60%, transparent);
    padding: 2px;
    flex-shrink: 0;
  }
}

.lang-switcher__name {
  white-space: nowrap;
}

// ── Hover label (RPopoverPanel #body) ─────────────────────────────────────
.lang-tip {
  display: block;
  padding: 6px 12px;
  color: var(--c-text);
  font-size: 0.75rem;
  font-weight: 500;
  white-space: nowrap;
}
</style>