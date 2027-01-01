<template>
  <main class="dm">
    <header class="dm-head">
      <h1>RSwiperFrame — usage demo</h1>
      <button class="dm-toggle" type="button" @click="toggleDark">
        {{ dark ? 'Dark (space black)' : 'Light (silver)' }} — switch
      </button>
    </header>

    <!-- Tabs -->
    <nav class="dm-tabs" role="tablist">
      <button
        v-for="t in tabs"
        :key="t.id"
        type="button"
        role="tab"
        class="dm-tab"
        :class="{ 'is-active': tab === t.id }"
        :aria-selected="tab === t.id"
        @click="tab = t.id"
      >
        {{ t.label }}
      </button>
    </nav>

    <section class="dm-panel">
      <div class="dm-stage">
        <!-- 1. BASIC -->
        <RSwiperFrame v-if="tab === 'basic'" :slides="slides" accent="#ff8c42" />

        <!-- 2. OPTIONS -->
        <template v-else-if="tab === 'options'">
          <RSwiperFrame
            :slides="slides"
            accent="#ff8c42"
            :theme="opt.theme"
            :autoplay="opt.autoplay ? 3000 : 0"
            :loop="opt.loop"
            :pagination="opt.pagination"
            :navigation="opt.navigation"
            :show-notch="opt.notch"
            :show-menubar="opt.menubar"
            menubar-title="Sarika"
            menubar-right="Tue 9:41"
            :show-dock="opt.dock"
            max-width="620px"
            :ratio="opt.ratio"
            @change="(i) => (last = i)"
          />
          <div class="dm-controls">
            <label><input v-model="opt.autoplay" type="checkbox" /> autoplay</label>
            <label><input v-model="opt.loop" type="checkbox" /> loop</label>
            <label><input v-model="opt.pagination" type="checkbox" /> pagination</label>
            <label><input v-model="opt.navigation" type="checkbox" /> navigation</label>
            <label><input v-model="opt.notch" type="checkbox" /> show-notch</label>
            <label><input v-model="opt.menubar" type="checkbox" /> show-menubar</label>
            <label><input v-model="opt.dock" type="checkbox" /> show-dock</label>
            <label>
              theme
              <select v-model="opt.theme">
                <option>auto</option>
                <option>light</option>
                <option>dark</option>
              </select>
            </label>
            <label>
              ratio
              <select v-model="opt.ratio">
                <option>16 / 10</option>
                <option>16 / 9</option>
                <option>4 / 3</option>
              </select>
            </label>
            <span class="dm-pill">@change → {{ last }}</span>
          </div>
        </template>

        <!-- 3. SLIDE SLOTS -->
        <RSwiperFrame v-else-if="tab === 'slide-slots'" :slides="slides" accent="#ff8c42">
          <template #slide-before="{ slide }">
            <div class="dm-slide-bg" :style="{ background: slide.bg }" />
          </template>

          <template #slide-media="{ slide, active }">
            <img class="dm-media" :class="{ 'is-active': active }" :src="slide.image" :alt="slide.title" />
          </template>

          <template #slide-caption-title="{ slide }">
            <strong class="dm-cap-title">{{ slide.title }}</strong>
          </template>
          <template #slide-caption-text="{ slide }">
            <span class="dm-cap-text">{{ slide.caption }}</span>
          </template>

          <template #slide-overlay="{ slide, index }">
            <span class="dm-badge">#{{ index + 1 }} · {{ slide.tag }}</span>
          </template>

          <template #slide-after="{ active }">
            <i class="dm-progress" :class="{ 'is-active': active }" />
          </template>
        </RSwiperFrame>

        <!-- 4. FULL REPLACE + VNODE COMPONENT -->
        <template v-else-if="tab === 'vnode'">
          <RSwiperFrame :slides="slides" accent="#60a5fa">
            <template #slide="{ slide }">
              <component :is="Card" :slide="slide" />
            </template>
            <template #slide-overlay="{ slide }">
              <component :is="SlideOverlay" :slide="slide" accent="#60a5fa" />
            </template>
          </RSwiperFrame>
          <p class="dm-note">Slides can also carry their own component: <code>{ component, props }</code></p>
          <RSwiperFrame :slides="componentSlides" accent="#4ade80" :pagination="true" />
        </template>

        <!-- 5. LAPTOP SLOTS -->
        <RSwiperFrame v-else-if="tab === 'laptop-slots'" :slides="slides" accent="#ff8c42" show-menubar show-dock>
          <template #top><span class="dm-pill">#top slot</span></template>
          <template #menubar>
            <span class="dm-mb">Custom</span>
            <span class="dm-mb">File</span>
            <span class="dm-mb">Edit</span>
            <span style="flex: 1" />
            <span class="dm-mb">100%</span>
          </template>
          <template #notch><span class="dm-cam" /></template>
          <template #dock>
            <span v-for="c in dockColors" :key="c" class="dm-dock-i" :style="{ background: c }" />
          </template>
          <template #overlay><button class="dm-play" type="button">▶ Play</button></template>
          <template #footer>
            <p class="dm-note">#footer slot — put buttons, links or thumbnails here.</p>
          </template>
        </RSwiperFrame>

        <!-- 6. THEME -->
        <div v-else-if="tab === 'theme'" class="dm-two">
          <div>
            <p class="dm-label">theme="light" — silver</p>
            <RSwiperFrame :slides="slides" theme="light" accent="#ff8c42" />
          </div>
          <div class="dm-dark-box">
            <p class="dm-label">theme="dark" — space black</p>
            <RSwiperFrame :slides="slides" theme="dark" accent="#ff8c42" />
          </div>
          <div>
            <p class="dm-label">theme="auto" — follows the .dark class (use the switch above)</p>
            <RSwiperFrame :slides="slides" accent="#ff8c42" />
          </div>
        </div>

        <!-- 7. PNG FRAMES -->
        <template v-else-if="tab === 'png'">
          <RSwiperFrame
            :slides="slides"
            accent="#ff8c42"
            :frame-light="frameLight"
            :frame-dark="frameDark"
            screen-inset="3.2% 4.2% 9% 4.2%"
          />
          <p class="dm-note">
            The frames here are generated placeholders. Replace them with your own PNGs and tune
            <code>screen-inset</code>.
          </p>
        </template>

        <!-- 8. SCREEN / EMPTY -->
        <div v-else-if="tab === 'screen'" class="dm-two">
          <div>
            <p class="dm-label">#screen — replaces the carousel</p>
            <RSwiperFrame :slides="slides" accent="#ff8c42">
              <template #screen>
                <div class="dm-static">
                  <strong>Static screen</strong>
                  <span>Any markup, no carousel</span>
                </div>
              </template>
            </RSwiperFrame>
          </div>
          <div>
            <p class="dm-label">#empty — no slides</p>
            <RSwiperFrame :slides="[]" accent="#ff8c42">
              <template #empty>No preview yet</template>
            </RSwiperFrame>
          </div>
        </div>
      </div>
      <!-- <RSwiperFrame
        :slides="slides"
        frame-light="/mock/macbook-pro-16-2021-transparent.png"
        frame-dark="/mock/macbook-pro-16-2021-transparent.png"
        screen-inset="4% 4.4% 9.5% 4.4%"
      /> -->
      <pre class="dm-code"><code>{{ code[tab] }}</code></pre>
    </section>
  </main>
</template>

<script setup>
// ── helpers ──────────────────────────────────────────────
const tab = ref('basic')
const last = ref(0)
const dark = ref(false)

const toggleDark = () => {
  dark.value = !dark.value
  document.documentElement.classList.toggle('dark', dark.value)
}
onMounted(() => {
  dark.value = document.documentElement.classList.contains('dark')
})
definePageMeta({
  layout: 'navbar',
})
const tabs = [
  { id: 'basic', label: '1. Basic' },
  { id: 'options', label: '2. Options' },
  { id: 'slide-slots', label: '3. Slide slots' },
  { id: 'vnode', label: '4. Full replace / VNode' },
  { id: 'laptop-slots', label: '5. Laptop slots' },
  { id: 'theme', label: '6. Theme' },
  { id: 'png', label: '7. PNG frames' },
  { id: 'screen', label: '8. Screen / Empty' },
]

const opt = reactive({
  autoplay: false,
  loop: true,
  pagination: true,
  navigation: false,
  notch: true,
  menubar: true,
  dock: true,
  theme: 'auto',
  ratio: '16 / 10',
})

// ── demo data (inline SVG images, no assets needed) ──────
const makeImg = (c1, c2, label) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="640" height="400" fill="url(#g)"/><circle cx="510" cy="105" r="70" fill="#fff" opacity=".18"/><path d="M0 330 C160 250 300 390 640 280 V400 H0Z" fill="#fff" opacity=".12"/><text x="40" y="200" font-size="42" font-family="sans-serif" font-weight="700" fill="#fff">${label}</text></svg>`,
  )

const slides = [
  { id: 1, image: makeImg('#ff8c42', '#ffb347', 'Ticketing'), title: 'Ticketing', caption: 'Sell tickets online', tag: 'Sales', bg: '#ff8c42' },
  { id: 2, image: makeImg('#60a5fa', '#4f46e5', 'Check-in'), title: 'Check-in', caption: 'Scan QR at the gate', tag: 'Entry', bg: '#60a5fa' },
  { id: 3, image: makeImg('#4ade80', '#0d9488', 'Reports'), title: 'Reports', caption: 'Live revenue and attendance', tag: 'Insight', bg: '#4ade80' },
]

const dockColors = ['#ff8c42', '#60a5fa', '#4ade80', '#f87171', '#ffb347', '#a78bfa']

// ── components built as VNodes ───────────────────────────
const Card = (p) =>
  h('div', { class: 'dm-card' }, [
    h('img', { src: p.slide.image, alt: p.slide.title, class: 'dm-card-img' }),
    h('div', { class: 'dm-card-body' }, [h('strong', p.slide.title), h('small', p.slide.caption)]),
  ])
Card.props = ['slide']

const SlideOverlay = (p) =>
  h('div', { class: 'dm-ov', style: { '--ov': p.accent || '#ff8c42' } }, [
    h('span', { class: 'dm-ov-dot' }),
    h('strong', p.slide?.title),
  ])
SlideOverlay.props = ['slide', 'accent']

const ScreenA = (p) => h('div', { class: 'dm-screen', style: { background: p.bg } }, [h('strong', p.text)])
ScreenA.props = ['bg', 'text']

const componentSlides = [
  { id: 'c1', component: ScreenA, props: { bg: '#4ade80', text: 'Component slide 1' } },
  { id: 'c2', component: ScreenA, props: { bg: '#60a5fa', text: 'Component slide 2' } },
]

// ── placeholder PNG-style frames (swap with your real PNGs) ──
const makeFrame = (fill) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 450"><path fill-rule="evenodd" fill="${fill}" d="M24 0H676Q700 0 700 24V426Q700 450 676 450H24Q0 450 0 426V24Q0 0 24 0Z M29.4 14.4V409.5H670.6V14.4Z"/></svg>`,
  )
const frameLight = makeFrame('#c4c6cb')
const frameDark = makeFrame('#16161a')

// ── code shown under each tab ────────────────────────────
const code = {
  basic: `<RSwiperFrame :slides="slides" accent="#ff8c42" />

// slides
[{ id: 1, image: '/a.png', title: 'Ticketing', caption: 'Sell online', fallback: '/a.svg' }]`,

  options: `<RSwiperFrame
  :slides="slides"
  theme="auto"            // auto | light | dark
  :autoplay="3000"        // ms, 0 = off
  :loop="true"
  :pagination="true"
  :navigation="false"
  :show-notch="true"
  :show-menubar="true" menubar-title="Sarika" menubar-right="Tue 9:41"
  :show-dock="true"
  max-width="620px"
  ratio="16 / 10"
  @change="(i) => (last = i)"
/>`,

  'slide-slots': `<RSwiperFrame :slides="slides">
  <template #slide-before="{ slide }">…</template>          // behind content
  <template #slide-media="{ slide, active }">…</template>   // image only
  <template #slide-caption="{ slide }">…</template>         // whole caption
  <template #slide-caption-title="{ slide }">…</template>
  <template #slide-caption-text="{ slide }">…</template>
  <template #slide-overlay="{ slide, index }">…</template>  // floating layer
  <template #slide-after="{ active }">…</template>
</RSwiperFrame>`,

  vnode: `const Card = (p) =>
  h('div', { class: 'card' }, [h('strong', p.slide.title)])
Card.props = ['slide']

<RSwiperFrame :slides="slides">
  <template #slide="{ slide }"><component :is="Card" :slide="slide" /></template>
</RSwiperFrame>

// or per slide data
{ id: 3, component: MyScreen, props: { foo: 1 } }`,

  'laptop-slots': `<RSwiperFrame :slides="slides" show-menubar show-dock>
  <template #top>…</template>
  <template #menubar>…</template>
  <template #notch>…</template>
  <template #dock>…</template>
  <template #overlay>…</template>
  <template #base>…</template>
  <template #footer>…</template>
</RSwiperFrame>`,

  theme: `<RSwiperFrame :slides="slides" theme="light" />  // silver
<RSwiperFrame :slides="slides" theme="dark" />   // space black
<RSwiperFrame :slides="slides" />                // follows .dark class`,

  png: `<RSwiperFrame
  :slides="slides"
  frame-light="/frames/silver.png"
  frame-dark="/frames/black.png"
  screen-inset="3.2% 4.2% 9% 4.2%"   // top right bottom left
/>`,

  screen: `<RSwiperFrame :slides="slides">
  <template #screen><MyStaticScreen /></template>
</RSwiperFrame>

<RSwiperFrame :slides="[]">
  <template #empty>No preview yet</template>
</RSwiperFrame>`,
}
</script>

<style lang="scss">
.dm {
  min-height: 100vh;
  padding: var(--sp-8) var(--sp-6) var(--sp-16);
  background: var(--c-bg);
  color: var(--c-text);
  max-width: 1200px;
  margin: 0 auto;

  &-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--sp-4);
    flex-wrap: wrap;
    margin-bottom: var(--sp-6);
    h1 { font-size: 1.5rem; font-weight: 600; }
  }
  &-toggle {
    padding: 8px 16px;
    border-radius: var(--r-full);
    border: 1px solid var(--c-border);
    background: var(--bg-surface);
    color: var(--c-text);
    cursor: pointer;
  }

  &-tabs {
    display: flex;
    gap: var(--sp-2);
    overflow-x: auto;
    padding-bottom: var(--sp-2);
    border-bottom: 1px solid var(--c-border);
  }
  &-tab {
    flex: none;
    padding: 8px 16px;
    border: 0;
    border-radius: var(--r-full);
    background: transparent;
    color: var(--c-muted);
    font-weight: 600;
    cursor: pointer;
    transition: background var(--t-fast), color var(--t-fast);
    &:hover { color: var(--c-text); }
    &.is-active { background: var(--c-accent); color: #fff; }
  }

  &-panel {
    display: grid;
    grid-template-columns: 1.2fr 1fr;
    gap: var(--sp-8);
    align-items: start;
    margin-top: var(--sp-8);
    @media (max-width: 900px) { grid-template-columns: 1fr; }
  }
  &-stage { display: grid; gap: var(--sp-6); justify-items: center; min-width: 0; }
  &-code {
    margin: 0;
    padding: var(--sp-5);
    border-radius: var(--r-lg);
    background: var(--bg-surface);
    border: 1px solid var(--c-border);
    font-size: 0.8125rem;
    line-height: 1.6;
    overflow: auto;
    white-space: pre;
  }

  &-controls { display: flex; flex-wrap: wrap; gap: var(--sp-3) var(--sp-5); font-size: 0.875rem; }
  &-pill {
    padding: 4px 12px;
    border-radius: var(--r-full);
    background: var(--bg-surface);
    border: 1px solid var(--c-border);
    font-size: 0.8125rem;
  }
  &-note { color: var(--c-muted); font-size: 0.875rem; }
  &-label { margin-bottom: var(--sp-3); font-size: 0.875rem; color: var(--c-muted); }
  &-two { display: grid; gap: var(--sp-8); width: 100%; }
  &-dark-box { padding: var(--sp-4); border-radius: var(--r-lg); background: #0a0a0b; .dm-label { color: #9a95a5; } }

  // slide slots demo
  &-slide-bg { position: absolute; inset: 0; }
  &-media { width: 100%; height: 100%; object-fit: cover; display: block; transform: scale(1.08); transition: transform 0.8s; &.is-active { transform: scale(1); } }
  &-cap-title { position: absolute; left: 16px; bottom: 34px; z-index: 2; color: #fff; font-size: 1.125rem; text-shadow: 0 2px 8px rgba(0,0,0,.45); }
  &-cap-text { position: absolute; left: 16px; bottom: 18px; z-index: 2; color: #fff; font-size: 0.75rem; opacity: 0.9; }
  &-badge { position: absolute; top: 18px; right: 12px; padding: 3px 10px; border-radius: var(--r-full); background: rgba(0,0,0,.55); color: #fff; font-size: 0.6875rem; }
  &-progress { position: absolute; left: 0; bottom: 0; height: 3px; width: 0; background: var(--c-accent); &.is-active { width: 100%; transition: width 3s linear; } }

  // vnode demo
  &-card { display: grid; grid-template-rows: 1fr auto; width: 100%; height: 100%; background: var(--bg-surface); color: var(--c-text); }
  &-card-img { width: 100%; height: 100%; object-fit: cover; min-height: 0; }
  &-card-body { display: grid; padding: 8px 12px; strong { font-size: 0.875rem; } small { color: var(--c-muted); } }
  &-ov { position: absolute; top: 18px; left: 12px; display: flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: var(--r-full); background: rgba(0,0,0,.6); color: #fff; font-size: 0.6875rem; }
  &-ov-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--ov); }
  &-screen { display: grid; place-items: center; width: 100%; height: 100%; color: #fff; font-size: 1.25rem; }

  // laptop slots demo
  &-mb { font-size: 6px; }
  &-cam { width: 6px; height: 6px; border-radius: 50%; background: #3b82f6; }
  &-dock-i { width: 10px; height: 10px; border-radius: 3px; }
  &-play { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); padding: 6px 14px; border: 0; border-radius: var(--r-full); background: rgba(0,0,0,.6); color: #fff; font-size: 0.75rem; cursor: pointer; }

  // screen demo
  &-static { display: grid; place-content: center; gap: 4px; width: 100%; height: 100%; text-align: center; color: #fff; background: linear-gradient(135deg, #ff8c42, #ffb347); span { font-size: 0.75rem; opacity: .9; } }
}
</style>
