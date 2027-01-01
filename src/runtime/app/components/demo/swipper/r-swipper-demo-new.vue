<template>
  <main class="rd">
    <header class="rd-head">
      <h1>RSwipper — all usages</h1>
      <button class="rd-btn" type="button" @click="toggleDark">{{ dark ? 'Dark' : 'Light' }} — switch (affects theme="auto")</button>
    </header>

    <nav class="rd-tabs" role="tablist">
      <button
        v-for="t in tabs"
        :key="t.id"
        type="button"
        role="tab"
        class="rd-tab"
        :class="{ 'is-active': tab === t.id }"
        :aria-selected="tab === t.id"
        @click="tab = t.id"
      >
        {{ t.label }}
      </button>
    </nav>

    <section class="rd-panel">
      <div class="rd-stage">
        <!-- 1. BASIC -->
        <RSwipper v-if="tab === 'basic'" :items="items" />

        <!-- 2. NAVIGATION / PAGINATION / SCROLLBAR -->
        <template v-else-if="tab === 'nav'">
          <RSwipper
            :items="items"
            :navigation="nav.navigation"
            :pagination="nav.pagination === 'off' ? false : nav.pagination"
            :scrollbar="nav.scrollbar"
            :loop="nav.loop"
          />
          <div class="rd-controls">
            <label><input v-model="nav.navigation" type="checkbox" /> navigation</label>
            <label><input v-model="nav.scrollbar" type="checkbox" /> scrollbar</label>
            <label><input v-model="nav.loop" type="checkbox" /> loop</label>
            <label>
              pagination
              <select v-model="nav.pagination">
                <option v-for="p in ['off', 'bullets', 'dynamic', 'fraction', 'progressbar', 'custom']" :key="p">{{ p }}</option>
              </select>
            </label>
          </div>
        </template>

        <!-- 3. AUTOPLAY -->
        <template v-else-if="tab === 'autoplay'">
          <RSwipper ref="apRef" :items="items" :autoplay="2500" loop pagination @autoplay-start="log('autoplayStart')" @autoplay-stop="log('autoplayStop')" />
          <div class="rd-controls">
            <button class="rd-btn" type="button" @click="apRef.autoplay.pause()">pause()</button>
            <button class="rd-btn" type="button" @click="apRef.autoplay.resume()">resume()</button>
            <button class="rd-btn" type="button" @click="apRef.autoplay.stop()">stop()</button>
            <button class="rd-btn" type="button" @click="apRef.autoplay.start()">start()</button>
          </div>
          <p class="rd-note">{{ events.slice(0, 3).join(' · ') }}</p>
        </template>

        <!-- 4. EFFECTS -->
        <template v-else-if="tab === 'effects'">
          <RSwipper :key="fx" :items="items" :effect="fx" :effect-options="fxOptions" pagination navigation :loop="fx !== 'cards'" :slides-per-view="fx === 'coverflow' ? 'auto' : 1" :ratio="fx === 'coverflow' ? '' : '16 / 9'" :height="fx === 'coverflow' ? 300 : ''" />
          <div class="rd-controls">
            <button v-for="e in effects" :key="e" type="button" class="rd-chip" :class="{ 'is-active': fx === e }" @click="fx = e">{{ e }}</button>
          </div>
        </template>

        <!-- 5. LAYOUT -->
        <template v-else-if="tab === 'layout'">
          <RSwipper
            :key="layoutKey"
            :items="items"
            :slides-per-view="lay.spv"
            :space-between="lay.space"
            :grid="lay.grid || undefined"
            :free-mode="lay.free"
            :centered-slides="lay.centered"
            :direction="lay.vertical ? 'vertical' : 'horizontal'"
            :loop="lay.loop"
            :rtl="lay.rtl"
            :breakpoints="lay.breakpoints ? { 640: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } } : undefined"
            :height="lay.vertical || lay.grid ? 340 : ''"
            :ratio="lay.vertical || lay.grid ? '' : '16 / 7'"
            pagination
            navigation
          />
          <div class="rd-controls">
            <label>slidesPerView <input v-model.number="lay.spv" type="number" min="1" max="4" /></label>
            <label>spaceBetween <input v-model.number="lay.space" type="number" min="0" max="40" /></label>
            <label>grid rows <input v-model.number="lay.grid" type="number" min="0" max="3" /></label>
            <label><input v-model="lay.free" type="checkbox" /> freeMode</label>
            <label><input v-model="lay.centered" type="checkbox" /> centeredSlides</label>
            <label><input v-model="lay.vertical" type="checkbox" /> vertical</label>
            <label><input v-model="lay.loop" type="checkbox" /> loop</label>
            <label><input v-model="lay.rtl" type="checkbox" /> rtl</label>
            <label><input v-model="lay.breakpoints" type="checkbox" /> breakpoints</label>
          </div>
        </template>

        <!-- 6. THUMBS -->
        <RSwipper v-else-if="tab === 'thumbs'" :items="items" thumbs :thumbs="{ slidesPerView: 4 }" navigation />

        <!-- 7. ZOOM + PARALLAX -->
        <div v-else-if="tab === 'zoom'" class="rd-two">
          <div>
            <p class="rd-label">zoom (double-click / pinch)</p>
            <RSwipper :items="items" zoom navigation pagination />
          </div>
          <div>
            <p class="rd-label">parallax</p>
            <RSwipper :items="items" parallax :speed="700" pagination>
              <template #media="{ item }">
                <div class="rs-media rd-parallax">
                  <img class="rs-img" :src="item.image" alt="" data-swiper-parallax-x="-15%" />
                </div>
              </template>
            </RSwipper>
          </div>
        </div>

        <!-- 8. KEYBOARD + MOUSEWHEEL -->
        <template v-else-if="tab === 'input'">
          <RSwipper :items="items" keyboard mousewheel pagination="fraction" />
          <p class="rd-note">Hover and use the arrow keys or the mouse wheel.</p>
        </template>

        <!-- 9. VIRTUAL -->
        <template v-else-if="tab === 'virtual'">
          <RSwipper :items="bigItems" :virtual="{ addSlidesAfter: 2, addSlidesBefore: 2 }" pagination="fraction" navigation :space-between="8" />
          <p class="rd-note">200 slides, only a few are in the DOM.</p>
        </template>

        <!-- 10. CONTROLLER -->
        <template v-else-if="tab === 'controller'">
          <RSwipper :items="items" height="180" :ratio="''" @ready="(s) => (follower = s)" />
          <RSwipper :items="items" :control="follower" navigation pagination />
          <p class="rd-note">The lower swiper drives the upper one.</p>
        </template>

        <!-- 11. CUSTOM PAGINATION -->
        <div v-else-if="tab === 'render'" class="rd-two">
          <div>
            <p class="rd-label">renderBullet</p>
            <RSwipper :items="items" :pagination="{ clickable: true }" :render-bullet="renderBullet" />
          </div>
          <div>
            <p class="rd-label">renderFraction</p>
            <RSwipper :items="items" pagination="fraction" :render-fraction="renderFraction" />
          </div>
          <div>
            <p class="rd-label">renderCustom</p>
            <RSwipper :items="items" pagination="custom" :render-custom="renderCustom" />
          </div>
        </div>

        <!-- 12. HEADER / FOOTER -->
        <RSwipper v-else-if="tab === 'header'" :items="items" :custom="headerCustom" :autoplay="3000" navigation />

        <!-- 13. GROUPS -->
        <div v-else-if="tab === 'groups'" class="rd-two">
          <div>
            <p class="rd-label">group tabs + badge</p>
            <RSwipper :items="groupItems" :custom="{ group: { by: 'group', tabs: true, badge: true, labels: { events: 'Events', tickets: 'Tickets', reports: 'Reports' } } }" navigation />
          </div>
          <div>
            <p class="rd-label">group.size = 3 (3 items per slide), tabs at bottom</p>
            <RSwipper :items="groupItems" :custom="{ group: { by: 'group', size: 3, position: 'bottom' } }" :ratio="'16 / 6'" pagination />
          </div>
        </div>

        <!-- 14. SLOTS -->
        <RSwipper v-else-if="tab === 'slots'" :items="items" navigation pagination :custom="{ header: { title: 'Slots', counter: true }, footer: { counter: true } }">
          <template #header-actions="{ next, prev }">
            <button class="rd-btn" type="button" @click="prev()">‹ prev</button>
            <button class="rd-btn" type="button" @click="next()">next ›</button>
          </template>
          <template #slide-before="{ item }"><div class="rd-bg" :style="{ background: item.image ? '#000' : '#fff' }" /></template>
          <template #caption-title="{ item }"><strong class="rd-cap">{{ item.title }}</strong></template>
          <template #slide-overlay="{ index, isActive }">
            <span class="rd-tag" :class="{ 'is-active': isActive }">#{{ index + 1 }}</span>
          </template>
          <template #prev> <i class="ri-arrow-left-circle-line"></i></template>
          <template #next><i class="ri-arrow-right-circle-line"></i></template>
          <template #footer="{ index, total }">
            <span>custom footer — {{ index + 1 }} of {{ total }}</span>
          </template>
        </RSwipper>

        <!-- 15. THEME -->
        <div v-else-if="tab === 'theme'" class="rd-two">
          <div><p class="rd-label">theme="auto" (follows .dark)</p><RSwipper :items="items" :custom="themeCustom" pagination /></div>
          <div><p class="rd-label">theme="light"</p><RSwipper :items="items" theme="light" :custom="themeCustom" pagination /></div>
          <div class="rd-dark"><p class="rd-label">theme="dark" variant="glass"</p><RSwipper :items="items" theme="dark" variant="glass" :custom="themeCustom" pagination /></div>
          <div><p class="rd-label">variant="flat" + colors</p><RSwipper :items="items" variant="flat" :colors="{ accent: '#60a5fa', surface: '#eef4ff' }" radius="28px" :custom="themeCustom" pagination /></div>
        </div>

        <!-- 16. MANIPULATION -->
        <template v-else-if="tab === 'manip'">
          <RSwipper ref="mp" :items="items.slice(0, 3)" navigation pagination />
          <div class="rd-controls">
            <button class="rd-btn" type="button" @click="mp.appendSlide(newItem())">appendSlide</button>
            <button class="rd-btn" type="button" @click="mp.prependSlide(newItem())">prependSlide</button>
            <button class="rd-btn" type="button" @click="mp.addSlide(1, newItem())">addSlide(1)</button>
            <button class="rd-btn" type="button" @click="mp.removeSlide(mp.active)">removeSlide(active)</button>
            <button class="rd-btn" type="button" @click="mp.removeAllSlides()">removeAllSlides</button>
            <button class="rd-btn" type="button" @click="mp.slideTo(0)">slideTo(0)</button>
          </div>
        </template>

        <!-- 17. EVENTS / V-MODEL / HASH -->
        <template v-else-if="tab === 'events'">
          <RSwipper
            v-model="idx"
            :items="items"
            navigation
            pagination
            hash-navigation
            @ready="log('ready')"
            @change="(i) => log('change ' + i)"
            @reach-end="log('reachEnd')"
            @reach-beginning="log('reachBeginning')"
            @touch-start="log('touchStart')"
          />
          <div class="rd-controls">
            <label>v-model <input v-model.number="idx" type="range" min="0" :max="items.length - 1" /> {{ idx }}</label>
          </div>
          <ul class="rd-log"><li v-for="(e, i) in events.slice(0, 6)" :key="i">{{ e }}</li></ul>
        </template>

        <!-- 18. RAW swiperOptions -->
        <template v-else-if="tab === 'raw'">
          <RSwipper :items="items" :swiper-options="{ slidesPerView: 2, spaceBetween: 16, pagination: { clickable: true, type: 'bullets' }, cssMode: false, touchRatio: 1.4 }" />
          <RSwipper :items="items" :modules="[]" :swiper-options="{ effect: 'slide', slidesPerView: 1, resistanceRatio: 0.4 }" navigation />
        </template>

        
        <!-- 8. SCREEN / EMPTY -->
        <div v-else-if="tab === 'screen_empty'" class="dm-two">
          <div>
            <p class="dm-label">#screen — replaces the carousel</p>
            <RSwipper :slides="slides" accent="#ff8c42">
              <template #screen>
                <div class="dm-static">
                  <strong>Static screen</strong>
                  <span>Any markup, no carousel</span>
                </div>
              </template>
            </RSwipper>
          </div>
          <div>
            <p class="dm-label">#empty — no slides</p>
            <RSwipper :slides="[]" accent="#ff8c42">
              <template #empty>No preview yet</template>
            </RSwipper>
          </div>
        </div>
      </div>
      
      <pre class="rd-code"><code>{{ code[tab] }}</code></pre>
    </section>
  </main>
</template>

<script setup>
const tab = ref('basic')
const dark = ref(false)
const toggleDark = () => {
  dark.value = !dark.value
  document.documentElement.classList.toggle('dark', dark.value)
}
onMounted(() => (dark.value = document.documentElement.classList.contains('dark')))

definePageMeta({
  layout: 'navbar',
})

const tabs = [
  { id: 'basic', label: '1 Basic' },
  { id: 'nav', label: '2 Nav / Pagination' },
  { id: 'autoplay', label: '3 Autoplay' },
  { id: 'effects', label: '4 Effects' },
  { id: 'layout', label: '5 Layout' },
  { id: 'thumbs', label: '6 Thumbs' },
  { id: 'zoom', label: '7 Zoom / Parallax' },
  { id: 'input', label: '8 Keyboard / Wheel' },
  { id: 'virtual', label: '9 Virtual' },
  { id: 'controller', label: '10 Controller' },
  { id: 'render', label: '11 Custom pagination' },
  { id: 'header', label: '12 Header / Footer' },
  { id: 'groups', label: '13 Groups' },
  { id: 'slots', label: '14 Slots' },
  { id: 'theme', label: '15 Theme' },
  { id: 'manip', label: '16 Manipulation' },
  { id: 'events', label: '17 Events / v-model' },
  { id: 'raw', label: '18 Raw options' },
  { id: 'screen_empty', label: '19 Screen/Empty' },
]

// ── data ──
const palette = ['#ff8c42', '#60a5fa', '#4ade80', '#f87171', '#a78bfa', '#ffb347']
const img = (c1, c2, label) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="640" height="400" fill="url(#g)"/><circle cx="510" cy="100" r="70" fill="#fff" opacity=".18"/><text x="40" y="215" font-size="46" font-family="sans-serif" font-weight="700" fill="#fff">${label}</text></svg>`,
  )
const mk = (count, start = 0) =>
  Array.from({ length: count }, (_, k) => {
    const i = start + k
    return {
      id: i + 1,
      image: img(palette[i % palette.length], palette[(i + 2) % palette.length], 'Slide ' + (i + 1)),
      title: 'Slide ' + (i + 1),
      caption: 'Caption ' + (i + 1),
      hash: 'slide-' + (i + 1),
    }
  })
const items = mk(6)
const bigItems = mk(200)
const groupNames = ['events', 'tickets', 'reports']
const groupItems = mk(9).map((it, i) => ({ ...it, group: groupNames[Math.floor(i / 3)] }))
let counter = 100
const newItem = () => mk(1, counter++)[0]

// ── state ──
const nav = reactive({ navigation: true, scrollbar: false, loop: false, pagination: 'bullets' })
const lay = reactive({ spv: 1, space: 12, grid: 0, free: false, centered: false, vertical: false, loop: false, rtl: false, breakpoints: false })
const layoutKey = computed(() => `${lay.vertical}-${lay.grid}-${lay.rtl}`)
const effects = ['slide', 'fade', 'cube', 'coverflow', 'flip', 'cards', 'creative']
const fx = ref('fade')
const fxOptions = computed(() => (fx.value === 'cube' ? { cubeEffect: { shadow: false, slideShadows: true } } : {}))
const apRef = ref()
const follower = shallowRef(null)
const mp = ref()
const idx = ref(2)
const events = ref([])
const log = (m) => events.value.unshift(m)

// ── custom pagination renderers ──
const renderBullet = (i, cls) => '<span class="' + cls + ' rd-bullet">' + (i + 1) + '</span>'
const renderFraction = (cur, total) => '<span class="' + cur + '"></span> of <span class="' + total + '"></span>'
const renderCustom = (swiper, current, total) => 'Slide ' + current + ' / ' + total

// ── custom sections ──
const headerCustom = {
  header: { title: 'Header & footer', subtitle: 'custom.header / custom.footer', counter: true, arrows: true },
  footer: { text: 'Swipe to explore', progress: true, counter: true, autoplayToggle: true },
}
const themeCustom = { header: { title: 'Theme', counter: true }, footer: { text: 'Footer text' } }

// ── code under each tab ──
const code = {
  basic: `<RSwipper :items="items" />

// items
[{ id: 1, image: '/a.jpg', title: 'A', caption: 'First', fallback: '/a.svg' }, 'https://img.url/b.jpg']`,

  nav: `<RSwipper :items="items" navigation pagination="fraction" scrollbar loop />
// pagination: true | 'bullets' | 'dynamic' | 'fraction' | 'progressbar' | 'custom' | { ...swiperPagination }
// navigation: true | { hideOnClick, prevEl, nextEl }`,

  autoplay: `<RSwipper ref="r" :items="items" :autoplay="2500" loop />
// autoplay: true | ms | { delay, pauseOnMouseEnter, reverseDirection }
r.value.autoplay.pause() / resume() / stop() / start()
@autoplay-start / @autoplay-stop`,

  effects: `<RSwipper :items="items" effect="cube" :effect-options="{ cubeEffect: { shadow: false } }" />
// effect: slide | fade | cube | coverflow | flip | cards | creative
// coverflow: slidesPerView="auto" (centeredSlides is set automatically)`,

  layout: `<RSwipper
  :slides-per-view="2" :space-between="12" :grid="2" free-mode centered-slides
  direction="vertical" loop rtl
  :breakpoints="{ 640: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } }"
  height="340"
/>`,

  thumbs: `<RSwipper :items="items" thumbs :thumbs="{ slidesPerView: 4 }" />
// item.thumb overrides the thumbnail image`,

  zoom: `<RSwipper :items="items" zoom />

<RSwipper :items="items" parallax :speed="700">
  <template #media="{ item }">
    <div class="rs-media">
      <img :src="item.image" data-swiper-parallax-x="-15%" style="width:130%" />
    </div>
  </template>
</RSwipper>`,

  input: `<RSwipper :items="items" keyboard mousewheel />
// keyboard: true | { onlyInViewport, pageUpDown }   mousewheel: true | { forceToAxis, sensitivity }`,

  virtual: `<RSwipper :items="bigItems" :virtual="{ addSlidesAfter: 2, addSlidesBefore: 2 }" />`,

  controller: `<RSwipper :items="items" @ready="(s) => (follower = s)" />
<RSwipper :items="items" :control="follower" />   // this swiper drives the other one`,

  render: `<RSwipper :pagination="{ clickable: true }" :render-bullet="(i, cls) => '<span class=&quot;' + cls + '&quot;>' + (i + 1) + '</span>'" />
<RSwipper pagination="fraction" :render-fraction="(cur, total) => ..." />
<RSwipper pagination="custom" :render-custom="(swiper, current, total) => current + ' / ' + total" />`,

  header: `const custom = {
  header: { title, subtitle, align: 'left|center|right', counter: true, arrows: true },
  footer: { text, align, counter: true, progress: true, autoplayToggle: true },
}
<RSwipper :items="items" :custom="custom" autoplay />`,

  groups: `// items: [{ ..., group: 'events' }, ...]
<RSwipper :items="items" :custom="{ group: { by: 'group', tabs: true, badge: true, labels: { events: 'Events' } } }" />
<RSwipper :items="items" :custom="{ group: { by: 'group', size: 3, position: 'bottom' } }" />`,

  slots: `<RSwipper :items="items" :custom="{ header: {...}, footer: {...} }">
  <template #header-actions="{ next, prev }">…</template>
  <template #slide-before="{ item }">…</template>
  <template #slide="{ item }">full replace</template>
  <template #item="{ item }">replace one item</template>
  <template #media="{ item }">…</template>
  <template #caption-title="{ item }">…</template>
  <template #slide-overlay="{ index, isActive }">…</template>
  <template #prev>◀</template> <template #next>▶</template>
  <template #footer="{ index, total }">…</template>
  <template #thumb> #groups #group-tab #group-label #before #after #overlay #empty
</RSwipper>`,

  theme: `<RSwipper theme="auto" />                       // follows .dark
<RSwipper theme="light" /> <RSwipper theme="dark" variant="glass" />
<RSwipper variant="flat" radius="28px" :colors="{ accent: '#60a5fa', surface: '#eef4ff' }" />
// colors: accent, accent2, bg, surface, text, muted, border`,

  manip: `const r = ref()
r.value.appendSlide(item)      r.value.prependSlide(item)
r.value.addSlide(1, item)      r.value.removeSlide(index | [indexes])
r.value.removeAllSlides()      r.value.slideTo(0) / slideNext() / slidePrev() / update()`,

  events: `<RSwipper v-model="idx" hash-navigation
  @ready="…" @change="(i) => …" @reach-end="…" @touch-start="…" @group-change="…" />
// every Swiper event can be used as a listener (kebab-case)`,

  raw: `<RSwipper :items="items"
  :swiper-options="{ slidesPerView: 2, spaceBetween: 16, touchRatio: 1.4 }" />
<RSwipper :modules="[MyExtraModule]" :swiper-options="{ ... }" />   // swiperOptions wins over props`,
}
</script>

<style lang="scss">
.rd {
  max-width: 1240px;
  margin: 0 auto;
  padding: var(--sp-8, 32px) var(--sp-6, 24px) var(--sp-16, 64px);
  min-height: 100vh;
  background: var(--c-bg);
  color: var(--c-text);

  &-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 24px; h1 { font-size: 1.5rem; font-weight: 600; } }
  &-btn { padding: 6px 14px; border-radius: 999px; cursor: pointer; border: 1px solid var(--c-border); background: var(--bg-surface); color: var(--c-text); font-size: 0.8125rem; }
  &-chip { padding: 6px 14px; border-radius: 999px; cursor: pointer; border: 1px solid var(--c-border); background: var(--bg-surface); color: var(--c-muted); &.is-active { background: var(--c-accent); color: #fff; border-color: var(--c-accent); } }
  &-tabs { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 8px; border-bottom: 1px solid var(--c-border); }
  &-tab { flex: none; padding: 8px 14px; border: 0; border-radius: 999px; cursor: pointer; font-weight: 600; background: transparent; color: var(--c-muted); &:hover { color: var(--c-text); } &.is-active { background: var(--c-accent); color: #fff; } }
  &-panel { display: grid; grid-template-columns: 1.4fr 1fr; gap: 32px; margin-top: 32px; align-items: start; @media (max-width: 980px) { grid-template-columns: 1fr; } }
  &-stage { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; min-width: 0; > * { min-width: 0; } }
  &-two { display: grid; grid-template-columns: minmax(0, 1fr); gap: 28px; > * { min-width: 0; } }
  &-code { margin: 0; padding: 20px; border-radius: 16px; background: var(--bg-surface); border: 1px solid var(--c-border); font-size: 0.8125rem; line-height: 1.6; overflow: auto; white-space: pre; }
  &-controls { display: flex; flex-wrap: wrap; gap: 10px 18px; align-items: center; font-size: 0.875rem; input[type='number'] { width: 56px; } }
  &-label { margin: 0 0 8px; font-size: 0.8125rem; color: var(--c-muted); }
  &-note { color: var(--c-muted); font-size: 0.8125rem; margin: 0; }
  &-log { margin: 0; padding-left: 18px; font-size: 0.8125rem; color: var(--c-muted); }
  &-dark { padding: 14px; border-radius: 16px; background: #0a0a0b; .rd-label { color: #9a95a5; } }

  // slot demos
  &-parallax { overflow: hidden; .rs-img { width: 130%; max-width: none; } }
  &-bg { position: absolute; inset: 0; }
  &-cap { position: absolute; left: 16px; bottom: 18px; z-index: 2; color: #fff; font-size: 1.1rem; }
  &-tag { position: absolute; top: 12px; right: 12px; padding: 3px 10px; border-radius: 999px; background: rgba(0, 0, 0, 0.55); color: #fff; font-size: 0.6875rem; &.is-active { background: var(--c-accent); } }
  &-bullet { display: inline-grid !important; place-items: center; width: 22px !important; height: 22px !important; font-size: 0.6875rem; color: #fff; opacity: 0.7 !important; &.swiper-pagination-bullet-active { opacity: 1 !important; } }
}
</style>