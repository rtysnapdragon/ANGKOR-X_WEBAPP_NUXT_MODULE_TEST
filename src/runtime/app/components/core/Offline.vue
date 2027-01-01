<template>
  <Teleport to="body">
    <Transition name="offline-fade">
      <div
        v-if="!isOnline"
        class="offline-lock"
        role="alertdialog"
        aria-modal="true"
        aria-live="assertive"
        :aria-label="title"
      >
        <div class="offline-lock__content">
          <svg
            class="offline-lock__illustration"
            viewBox="0 0 240 160"
            fill="none"
            aria-hidden="true"
          >
            <circle class="offline-lock__disc" cx="120" cy="80" r="64" />

            <!-- Rays -->
            <g class="offline-lock__rays">
              <path d="M16 34l10 6M12 80h16M16 126l10-6" />
              <path d="M224 34l-10 6M228 80h-16M224 126l-10-6" />
            </g>

            <!-- Wi-Fi -->
            <g class="offline-lock__wifi">
              <path d="M89 77A44 44 0 0 1 151 77" />
              <path d="M102 90A26 26 0 0 1 138 90" />
              <circle cx="120" cy="110" r="7" class="offline-lock__dot" />
            </g>

            <!-- Slash -->
            <path class="offline-lock__slash" d="M96 58L148 110" />
          </svg>

          <h2 class="offline-lock__title">{{ title }}</h2>
          <p class="offline-lock__desc">{{ description }}</p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useOnline } from '#imports'
// Start as online so SSR and first client render match (no hydration mismatch)
// const isOnline = ref(true)
const isOnline = useOnline()

const title = computed(() =>
  tBy({
    km: 'គ្មានការតភ្ជាប់អ៊ីនធឺណិត',
    en: 'No internet connection',
    zh: '无网络连接',
  })
)

const description = computed(() =>
  tBy({
    km: 'ហាក់ដូចជាអ្នកមិនបានភ្ជាប់អ៊ីនធឺណិតទេ។ សូមពិនិត្យការតភ្ជាប់របស់អ្នក។ ការជូនដំណឹងនេះនឹងបិទដោយស្វ័យប្រវត្តិ នៅពេលមានអ៊ីនធឺណិតឡើងវិញ។',
    en: "Looks like you're not connected to the internet. Please check your connection. This will close automatically once you're back online.",
    zh: '您似乎未连接到互联网。请检查网络连接,恢复后此提示将自动关闭。',
  })
)

const syncStatus = () => {
  // isOnline.value = navigator.onLine
  isOnline.value
}
// const handleOnline = () => { isOnline.value = true }
// const handleOffline = () => { isOnline.value = false }

// Lock scroll + make the app inert (blocks keyboard/tab and pointer interaction)
const applyLock = (locked) => {
  document.body.style.overflow = locked ? 'hidden' : ''
  document.getElementById('__nuxt')?.toggleAttribute('inert', locked)
}

watch(isOnline, (online) => applyLock(!online))

onMounted(() => {
  syncStatus()
  // window.addEventListener('online', handleOnline)
  // window.addEventListener('offline', handleOffline)
  document.addEventListener('visibilitychange', syncStatus)
})

onUnmounted(() => {
  // window.removeEventListener('online', handleOnline)
  // window.removeEventListener('offline', handleOffline)
  document.removeEventListener('visibilitychange', syncStatus)
  applyLock(false)
})
</script>

<style lang="scss" scoped>
$fade-duration: 300ms;
$fade-easing: cubic-bezier(0.25, 0.1, 0.25, 1);

.offline-lock {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  background: color-mix(in srgb, var(--bg-content) 92%, transparent);
  backdrop-filter: blur(6px);
}

.offline-lock__content {
  width: 100%;
  max-width: 360px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.offline-lock__illustration {
  width: 240px;
  max-width: 100%;
  height: auto;
  margin-bottom: 1.5rem;
}

.offline-lock__disc {
  fill: color-mix(in srgb, var(--c-danger) 10%, transparent);
}

.offline-lock__rays path,
.offline-lock__wifi path {
  stroke: var(--c-danger);
  stroke-linecap: round;
  stroke-linejoin: round;
}
.offline-lock__rays path { stroke-width: 3; opacity: 0.85; }
.offline-lock__wifi path { stroke-width: 8; opacity: 0.85; }
.offline-lock__dot { fill: var(--c-danger); opacity: 0.85; }

.offline-lock__slash {
  stroke: color-mix(in srgb, var(--c-danger) 80%, #000);
  stroke-width: 7;
  stroke-linecap: round;
}

.offline-lock__title {
  margin: 0 0 0.6rem;
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.3;
  color: var(--c-text);
}

.offline-lock__desc {
  margin: 0;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: var(--color-sub-text);
}

// Fade in/out
.offline-fade-enter-active,
.offline-fade-leave-active {
  transition: opacity $fade-duration $fade-easing;
}
.offline-fade-enter-from,
.offline-fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .offline-fade-enter-active,
  .offline-fade-leave-active {
    transition-duration: 1ms;
  }
}
</style>