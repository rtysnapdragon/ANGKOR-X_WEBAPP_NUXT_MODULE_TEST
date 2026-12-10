<template>
  <div class="mx-auto max-w-5xl space-y-14 px-4 py-10">
    <header>
      <h1 class="text-2xl font-semibold text-highlighted">RPopover · usage guide</h1>
      <p class="mt-1 max-w-2xl text-sm text-muted">
        One popover API on top of Nuxt UI 4 <code>UPopover</code>. Every section below is a live example with the exact
        code beside it.
      </p>
    </header>

    <!-- 1 ─ Basics -->
    <section class="sec">
      <h2>1 · Basics</h2>
      <p>Without a <code>#trigger</code> slot you get the kebab button. The panel is the default slot.</p>
      <div class="demo">
        <div class="flex items-center gap-8">
          <div class="size-9">
            <RPopover>
              <p class="w-48 text-sm">Default kebab trigger. Parent size = trigger size.</p>
            </RPopover>
          </div>

          <RPopover placement="bottom-start">
            <template #trigger="{ open }">
              <UButton color="neutral" variant="subtle" class="gap-1.5">
                Options
                <i class="ri-arrow-down-s-line transition-transform duration-200" :class="open && 'rotate-180'" />
              </UButton>
            </template>
            <p class="w-56 text-sm">Custom trigger. <code>open</code> is exposed to the trigger slot.</p>
          </RPopover>
        </div>
      </div>
      <pre class="code">{{ code.basic }}</pre>
    </section>

    <!-- 2 ─ Modes -->
    <section class="sec">
      <h2>2 · Click vs hover, with delays</h2>
      <p>
        <code>mode="hover"</code> uses Reka's HoverCard under the hood: <code>open-delay</code> /
        <code>close-delay</code> are in ms. <code>close</code> from the slot is click-mode only.
      </p>
      <div class="demo flex flex-wrap gap-3">
        <RPopover placement="bottom-start">
          <template #trigger><UButton color="neutral" variant="outline">Click me</UButton></template>
          <p class="text-sm">Opened on click.</p>
        </RPopover>

        <RPopover mode="hover" :open-delay="300" :close-delay="150" placement="bottom-start" arrow>
          <template #trigger><UButton color="neutral" variant="outline">Hover me (300 ms)</UButton></template>
          <p class="text-sm">Opens after 300 ms, closes 150 ms after leaving.</p>
        </RPopover>
      </div>
      <pre class="code">{{ code.modes }}</pre>
    </section>

    <!-- 3 ─ Placement -->
    <section class="sec">
      <h2>3 · All 12 placements</h2>
      <p>
        <code>placement="side-align"</code> is shorthand for <code>content.side</code> + <code>content.align</code>. Use
        <code>:content</code> for offsets and collision tuning.
      </p>
      <div class="demo grid grid-cols-3 gap-3 sm:grid-cols-4">
        <RPopover v-for="p in placements" :key="p" :placement="p" mode="hover" :content="{ sideOffset: 10 }" arrow padding="sm">
          <template #trigger>
            <UButton color="neutral" variant="soft" size="sm" block>{{ p }}</UButton>
          </template>
          <span class="px-1 text-xs font-medium">{{ p }}</span>
        </RPopover>
      </div>
      <pre class="code">{{ code.placement }}</pre>
    </section>

    <!-- 4 ─ Look & feel -->
    <section class="sec">
      <h2>4 · Look &amp; feel</h2>
      <p>
        <code>variant</code> (<code>solid</code> | <code>glass</code>), <code>padding</code>, <code>width</code>,
        <code>arrow</code> and per-instance tokens through <code>ui.content</code>.
      </p>

      <div class="demo space-y-6">
        <div class="flex flex-wrap items-start gap-3">
          <RPopover variant="solid" placement="bottom-start" width="240">
            <template #trigger><UButton color="neutral" variant="subtle">Solid</UButton></template>
            <p class="text-sm">Default surface: hairline border + layered soft shadow.</p>
          </RPopover>

          <RPopover :arrow="{ rounded: true }" placement="bottom" width="240">
            <template #trigger><UButton color="neutral" variant="subtle">Rounded arrow</UButton></template>
            <p class="text-sm">Arrow inherits the same surface and border.</p>
          </RPopover>

          <RPopover v-for="pad in ['none', 'sm', 'md', 'lg']" :key="pad" :padding="pad" placement="bottom-start">
            <template #trigger><UButton color="neutral" variant="ghost">padding="{{ pad }}"</UButton></template>
            <div class="w-40 bg-primary/10 text-center text-xs">padding: {{ pad }}</div>
          </RPopover>
        </div>

        <!-- Glass needs something colourful behind it -->
        <div class="flex h-56 items-start justify-center rounded-2xl bg-linear-to-br from-indigo-500 via-fuchsia-500 to-amber-400 pt-6">
          <RPopover variant="glass" placement="bottom" width="260" arrow>
            <template #trigger><UButton color="neutral" variant="solid">Glass variant</UButton></template>
            <div class="space-y-1">
              <p class="text-sm font-medium">Frosted surface</p>
              <p class="text-xs opacity-70">Backdrop blur + saturation. Falls back to solid when unsupported.</p>
            </div>
          </RPopover>
        </div>

        <div class="flex flex-wrap gap-3">
          <RPopover placement="bottom-start" :ui="{ content: '[--rpp-radius:28px] [--rpp-pad:18px]' }">
            <template #trigger><UButton color="neutral" variant="subtle">Bigger radius</UButton></template>
            <p class="w-48 text-sm">Tokens via <code>ui.content</code>.</p>
          </RPopover>

          <RPopover placement="bottom-start" :ui="{ content: '[--rpp-border:var(--ui-error)] [--rpp-shadow:0_10px_30px_-8px_rgb(239_68_68/0.35)]' }">
            <template #trigger><UButton color="error" variant="subtle">Danger tint</UButton></template>
            <p class="w-48 text-sm">Border + shadow tinted per instance.</p>
          </RPopover>
        </div>
      </div>
      <pre class="code">{{ code.look }}</pre>
    </section>

    <!-- 5 ─ Controlled -->
    <section class="sec">
      <h2>5 · Controlled (v-model, events, shortcut, close from inside)</h2>
      <p>
        <code>v-model</code> is the open state. <code>@open</code> / <code>@close</code> fire on transitions. Press
        <kbd>O</kbd> to toggle. The default slot receives <code>close</code>.
      </p>
      <div class="demo flex flex-wrap items-center gap-3">
        <RPopover v-model="controlled" arrow placement="bottom-start" width="260" @open="log('open')" @close="log('close')">
          <template #trigger><UButton color="neutral" variant="subtle">Controlled</UButton></template>
          <template #default="{ close }">
            <div class="space-y-3">
              <p class="text-sm">Closed from inside with the slot's <code>close()</code>.</p>
              <UButton size="sm" color="neutral" block @click="close()">Done</UButton>
            </div>
          </template>
        </RPopover>

        <UButton color="neutral" variant="outline" @click="controlled = !controlled">
          {{ controlled ? 'Close' : 'Open' }} from outside
        </UButton>
        <span class="text-xs text-muted">events: {{ events.join(' → ') || '—' }}</span>
      </div>
      <pre class="code">{{ code.controlled }}</pre>
    </section>

    <!-- 6 ─ Non-dismissible -->
    <section class="sec">
      <h2>6 · Non-dismissible (<code>no-close</code>)</h2>
      <p>No outside click, no <kbd>Esc</kbd>. Use for blocking steps. It can also be driven by state.</p>
      <div class="demo">
        <RPopover no-close placement="bottom-start" width="300" padding="lg">
          <template #trigger><UButton color="neutral" variant="subtle">Open wizard step</UButton></template>
          <template #default="{ close }">
            <div class="space-y-3">
              <p class="text-sm font-medium">Finish this step</p>
              <p class="text-xs text-muted">Clicking outside or pressing Esc does nothing.</p>
              <div class="flex justify-end gap-2">
                <UButton size="sm" color="neutral" variant="ghost" @click="close()">Cancel</UButton>
                <UButton size="sm" @click="close()">Continue</UButton>
              </div>
            </div>
          </template>
        </RPopover>
      </div>
      <pre class="code">{{ code.noClose }}</pre>
    </section>

    <!-- 7 ─ Anchor -->
    <section class="sec">
      <h2>7 · Anchor slot (positioned against an input)</h2>
      <p>
        The <code>#anchor</code> slot replaces the trigger (click mode only). Match the width with
        <code>w-(--reka-popper-anchor-width)</code> and keep focus with <code>@mousedown.prevent</code>.
      </p>
      <div class="demo">
        <RPopover
          v-model="anchorOpen"
          no-close
          padding="sm"
          :content="{ side: 'bottom', align: 'start', sideOffset: 6 }"
          :ui="{ content: 'w-(--reka-popper-anchor-width)' }"
        >
          <template #anchor>
            <UInput v-model="query" class="w-72" placeholder="Search people…" @focus="anchorOpen = true" @blur="anchorOpen = false" />
          </template>
          <div class="space-y-0.5" @mousedown.prevent>
            <button v-for="person in filteredPeople" :key="person" type="button" class="menu-item" @click="pick(person)">
              <i class="ri-user-line" /> {{ person }}
            </button>
            <p v-if="!filteredPeople.length" class="px-2 py-1.5 text-sm text-muted">No results</p>
          </div>
        </RPopover>
      </div>
      <pre class="code">{{ code.anchor }}</pre>
    </section>

    <!-- 8 ─ Reference -->
    <section class="sec">
      <h2>8 · <code>reference</code>: position against another element, or follow the cursor</h2>
      <p>
        <code>reference</code> accepts a real element or a virtual one (<code>getBoundingClientRect</code>). Add
        <code>updatePositionStrategy: 'always'</code> when the point moves.
      </p>
      <div class="demo grid gap-6 sm:grid-cols-2">
        <div class="flex items-center gap-4">
          <RPopover :reference="targetEl" placement="bottom-start" arrow>
            <template #trigger><UButton color="neutral" variant="subtle">Anchor to the card →</UButton></template>
            <p class="text-sm">Opened by the button, positioned against the card.</p>
          </RPopover>
          <div ref="targetEl" class="rounded-lg border border-default px-4 py-3 text-sm">Target card</div>
        </div>

        <RPopover
          v-model="cursor.open"
          :reference="cursorReference"
          :content="{ side: 'top', sideOffset: 16, updatePositionStrategy: 'always' }"
          padding="sm"
        >
          <template #trigger>
            <div
              class="grid h-28 place-items-center rounded-lg border border-dashed border-default text-sm text-muted"
              @mousemove="onCursorMove"
              @mouseenter="cursor.open = true"
              @mouseleave="cursor.open = false"
            >
              Hover and move the mouse
            </div>
          </template>
          <span class="px-1 text-xs tabular-nums">{{ cursor.x.toFixed(0) }}, {{ cursor.y.toFixed(0) }}</span>
        </RPopover>
      </div>
      <pre class="code">{{ code.reference }}</pre>
    </section>

    <!-- 9 ─ Recipes -->
    <section class="sec">
      <h2>9 · Real-world recipes</h2>
      <div class="demo space-y-8">
        <!-- 9a action menu -->
        <div>
          <h3>Action menu (+ nested submenu)</h3>
          <div class="size-9">
            <RPopover placement="bottom-start" padding="sm" width="200" arrow>
              <template #default="{ close }">
                <div class="space-y-0.5">
                  <button type="button" class="menu-item" @click="act('Edit', close)"><i class="ri-edit-line" /> Edit</button>
                  <button type="button" class="menu-item" @click="copyLink(close)"><i class="ri-file-copy-line" /> Copy link</button>

                  <!-- nested popover: clicks inside it never dismiss the parent -->
                  <RPopover mode="hover" placement="right-start" padding="sm" width="170" :open-delay="80" :content="{ sideOffset: 12 }">
                    <template #trigger>
                      <button type="button" class="menu-item justify-between">
                        <span class="inline-flex items-center gap-2"><i class="ri-folder-transfer-line" /> Move to</span>
                        <i class="ri-arrow-right-s-line opacity-60" />
                      </button>
                    </template>
                    <div class="space-y-0.5">
                      <button v-for="f in ['Inbox', 'Archive', 'Projects']" :key="f" type="button" class="menu-item" @click="act(`Moved to ${f}`, close)">
                        {{ f }}
                      </button>
                    </div>
                  </RPopover>

                  <div class="my-1 h-px bg-(--ui-border)" />
                  <button type="button" class="menu-item menu-item--danger" @click="act('Deleted', close)">
                    <i class="ri-delete-bin-6-line" /> Delete
                  </button>
                </div>
              </template>
            </RPopover>
          </div>
        </div>

        <!-- 9b hover card -->
        <div>
          <h3>Profile hover card</h3>
          <RPopover mode="hover" :open-delay="250" :close-delay="120" placement="bottom-start" width="280" padding="lg">
            <template #trigger>
              <a href="#" class="text-sm font-medium text-primary underline-offset-2 hover:underline" @click.prevent>@sokha.dev</a>
            </template>
            <div class="flex items-start gap-3">
              <UAvatar alt="Sokha Dev" size="lg" />
              <div class="min-w-0">
                <p class="text-sm font-semibold text-highlighted">Sokha Dev</p>
                <p class="text-xs text-muted">Senior engineer · Phnom Penh</p>
                <div class="mt-2 flex gap-1.5"><UBadge color="neutral" variant="subtle" size="sm">Vue</UBadge><UBadge color="neutral" variant="subtle" size="sm">Nuxt</UBadge></div>
              </div>
            </div>
          </RPopover>
        </div>

        <!-- 9c confirm -->
        <div>
          <h3>Confirm destructive action (locks while busy)</h3>
          <RPopover :no-close="deleting" placement="bottom-start" width="280" padding="lg" arrow>
            <template #trigger><UButton color="error" variant="subtle">Delete project</UButton></template>
            <template #default="{ close }">
              <div class="space-y-3">
                <p class="text-sm font-medium">Delete this project?</p>
                <p class="text-xs text-muted">This cannot be undone.</p>
                <div class="flex justify-end gap-2">
                  <UButton size="sm" color="neutral" variant="ghost" :disabled="deleting" @click="close()">Cancel</UButton>
                  <UButton size="sm" color="error" :loading="deleting" @click="confirmDelete(close)">Delete</UButton>
                </div>
              </div>
            </template>
          </RPopover>
        </div>

        <!-- 9d filter form -->
        <div>
          <h3>Filter form (v-model + Apply/Reset)</h3>
          <RPopover v-model="filterOpen" placement="bottom-start" width="300" padding="lg">
            <template #trigger>
              <UButton color="neutral" variant="outline" class="gap-1.5">
                <i class="ri-filter-3-line" /> Filters
                <UBadge v-if="activeFilters" size="sm" color="primary">{{ activeFilters }}</UBadge>
              </UButton>
            </template>
            <div class="space-y-3">
              <label class="field">Status
                <select v-model="filters.status" class="input">
                  <option value="">Any</option><option>Active</option><option>Paused</option><option>Archived</option>
                </select>
              </label>
              <label class="field">Owner
                <input v-model="filters.owner" class="input" placeholder="Name…" />
              </label>
              <div class="flex justify-between pt-1">
                <UButton size="sm" color="neutral" variant="ghost" @click="resetFilters">Reset</UButton>
                <UButton size="sm" @click="filterOpen = false">Apply</UButton>
              </div>
            </div>
          </RPopover>
        </div>

        <!-- 9e notifications -->
        <div>
          <h3>Notifications (<code>padding="none"</code>, fixed width, scrolls on its own)</h3>
          <RPopover placement="bottom-end" padding="none" width="340" arrow>
            <template #trigger>
              <UButton color="neutral" variant="ghost" aria-label="Notifications"><i class="ri-notification-3-line text-lg" /></UButton>
            </template>
            <div class="sticky top-0 border-b border-default bg-default px-4 py-3 text-sm font-semibold">Notifications</div>
            <ul class="divide-y divide-default">
              <li v-for="n in 14" :key="n" class="flex gap-3 px-4 py-3 text-sm hover:bg-elevated/60">
                <span class="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                <span>Build #{{ 400 + n }} finished<span class="block text-xs text-muted">{{ n }}h ago</span></span>
              </li>
            </ul>
          </RPopover>
        </div>
      </div>
      <pre class="code">{{ code.recipes }}</pre>
    </section>

    <!-- 10 ─ Inside clickable rows -->
    <section class="sec">
      <h2>10 · Inside clickable rows / tables</h2>
      <p>
        The kebab trigger and the whole panel stop propagation, so row handlers never fire from the popover. Row clicks:
        <strong>{{ rowClicks }}</strong>.
      </p>
      <div class="demo">
        <div
          v-for="r in ['Invoice #1001', 'Invoice #1002']"
          :key="r"
          class="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-elevated/60"
          @click="rowClicks++"
        >
          {{ r }}
          <div class="size-8">
            <RPopover placement="bottom-end" padding="sm" width="160">
              <template #default="{ close }">
                <button type="button" class="menu-item" @click="act('Downloaded', close)"><i class="ri-download-2-line" /> Download</button>
              </template>
            </RPopover>
          </div>
        </div>
      </div>
    </section>

    <!-- 11 ─ Legacy engines -->
    <section class="sec">
      <h2>11 · Legacy engines (<code>use="flowbite" | "headless"</code>)</h2>
      <p>
        Same slots and styling tokens. <code>v-model</code>, <code>mode</code>, <code>arrow</code> and <code>reference</code>
        are Nuxt UI only. <code>close</code> is passed to the default slot by <code>headless</code>.
      </p>
      <div class="demo flex flex-wrap items-start gap-10">
        <div class="size-9">
          <RPopover use="headless" placement="bottom-start">
            <template #default="{ close }">
              <div class="w-44 space-y-2">
                <p class="text-sm">Headless UI panel</p>
                <UButton size="xs" color="neutral" variant="subtle" @click="close()">Close</UButton>
              </div>
            </template>
          </RPopover>
        </div>
        <div class="size-9">
          <RPopover use="flowbite" placement="bottom">
            <p class="w-44 text-sm">Flowbite dropdown</p>
          </RPopover>
        </div>
      </div>
      <pre class="code">{{ code.legacy }}</pre>
    </section>

    <!-- 12 ─ API -->
    <section class="sec">
      <h2>12 · API reference</h2>
      <div v-for="group in api" :key="group.title" class="mb-6">
        <h3>{{ group.title }}</h3>
        <div class="overflow-x-auto rounded-lg border border-default">
          <table class="w-full text-left text-sm">
            <thead class="bg-elevated/60 text-xs uppercase tracking-wide text-muted">
              <tr><th class="px-3 py-2">Name</th><th class="px-3 py-2">Type / default</th><th class="px-3 py-2">Notes</th></tr>
            </thead>
            <tbody class="divide-y divide-default">
              <tr v-for="row in group.rows" :key="row[0]">
                <td class="whitespace-nowrap px-3 py-2 font-mono text-xs text-highlighted">{{ row[0] }}</td>
                <td class="px-3 py-2 font-mono text-xs text-muted">{{ row[1] }}</td>
                <td class="px-3 py-2">{{ row[2] }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'

const toast = useToast()

// ── 3 · placements ──────────────────────────────────────────────────────────
const placements = [
  'top-start', 'top', 'top-end', 'right-start',
  'right', 'right-end', 'bottom-start', 'bottom',
  'bottom-end', 'left-start', 'left', 'left-end',
]

// ── 5 · controlled ──────────────────────────────────────────────────────────
const controlled = ref(false)
const events = ref([])
const log = (name) => (events.value = [...events.value, name].slice(-6))
defineShortcuts({ o: () => (controlled.value = !controlled.value) })

// ── 7 · anchor ──────────────────────────────────────────────────────────────
const anchorOpen = ref(false)
const query = ref('')
const people = ['Sokha Dev', 'Dara Chan', 'Rithy Sok', 'Vanna Lim', 'Sreyneang Hout']
const filteredPeople = computed(() => people.filter((p) => p.toLowerCase().includes(query.value.toLowerCase())))
function pick(person) {
  query.value = person
  anchorOpen.value = false
}

// ── 8 · reference ───────────────────────────────────────────────────────────
const targetEl = ref(null)
const cursor = reactive({ open: false, x: 0, y: 0 })
const cursorReference = computed(() => ({
  getBoundingClientRect: () => ({
    width: 0, height: 0, left: cursor.x, right: cursor.x, top: cursor.y, bottom: cursor.y, x: cursor.x, y: cursor.y,
  }),
}))
const onCursorMove = (e) => {
  cursor.x = e.clientX
  cursor.y = e.clientY
}

// ── 9 · recipes ─────────────────────────────────────────────────────────────
function act(title, close) {
  toast.add({ title, color: 'neutral' })
  close?.()
}
async function copyLink(close) {
  try {
    await navigator.clipboard.writeText(window.location.href)
    toast.add({ title: 'Link copied', color: 'success' })
  } catch {
    toast.add({ title: 'Could not copy', color: 'error' })
  }
  close?.()
}

const deleting = ref(false)
async function confirmDelete(close) {
  deleting.value = true
  await new Promise((r) => setTimeout(r, 900)) // your API call
  deleting.value = false
  toast.add({ title: 'Project deleted', color: 'success' })
  close()
}

const filterOpen = ref(false)
const filters = reactive({ status: '', owner: '' })
const activeFilters = computed(() => Object.values(filters).filter(Boolean).length)
const resetFilters = () => Object.assign(filters, { status: '', owner: '' })

// ── 10 · rows ───────────────────────────────────────────────────────────────
const rowClicks = ref(0)

// ── Code samples shown beside each demo ─────────────────────────────────────
const code = {
  basic: `<!-- kebab trigger: the parent's size is the trigger's size -->
<div class="size-9"><RPopover>…panel…</RPopover></div>

<!-- custom trigger; \`open\` is exposed -->
<RPopover placement="bottom-start">
  <template #trigger="{ open }"><UButton>Options</UButton></template>
  …panel…
</RPopover>`,
  modes: `<RPopover mode="hover" :open-delay="300" :close-delay="150" arrow>
  <template #trigger><UButton>Hover me</UButton></template>
  …
</RPopover>`,
  placement: `<RPopover placement="bottom-start" :content="{ sideOffset: 10, alignOffset: -4 }">…</RPopover>
<!-- also accepted: :content="{ side: 'bottom-start' }" -->`,
  look: `<RPopover variant="glass" padding="lg" width="260" :arrow="{ rounded: true }">…</RPopover>

<!-- per-instance tokens (any CSS custom property works) -->
<RPopover :ui="{ content: '[--rpp-radius:28px] [--rpp-border:var(--ui-error)]' }">…</RPopover>`,
  controlled: `<RPopover v-model="open" @open="…" @close="…">
  <template #trigger><UButton>Open</UButton></template>
  <template #default="{ close }"><UButton @click="close()">Done</UButton></template>
</RPopover>
<script setup>defineShortcuts({ o: () => (open.value = !open.value) })<\/script>`,
  noClose: `<RPopover no-close>…</RPopover>
<RPopover :no-close="saving">…</RPopover> <!-- lock only while busy -->`,
  anchor: `<RPopover v-model="open" no-close :ui="{ content: 'w-(--reka-popper-anchor-width)' }">
  <template #anchor>
    <UInput @focus="open = true" @blur="open = false" />
  </template>
  <div @mousedown.prevent>…results…</div>  <!-- keeps input focus -->
</RPopover>`,
  reference: `<!-- real element -->
<RPopover :reference="targetEl">…</RPopover>

<!-- virtual element: follow the cursor -->
const reference = computed(() => ({ getBoundingClientRect: () => ({ width: 0, height: 0,
  left: x.value, right: x.value, top: y.value, bottom: y.value, x: x.value, y: y.value }) }))
<RPopover v-model="open" :reference="reference" :content="{ updatePositionStrategy: 'always' }">…</RPopover>`,
  recipes: `<!-- menu: close after an action -->
<RPopover padding="sm" width="200">
  <template #default="{ close }">
    <button class="menu-item" @click="remove(); close()">Delete</button>
  </template>
</RPopover>

<!-- nested: put another <RPopover mode="hover" placement="right-start"> inside the panel -->`,
  legacy: `<RPopover use="headless" placement="bottom-start">…</RPopover>
<RPopover use="flowbite" placement="bottom">…</RPopover>`,
}

const api = [
  {
    title: 'Props',
    rows: [
      ['use', "'nuxtui' | 'flowbite' | 'headless' · 'nuxtui'", 'Rendering engine.'],
      ['v-model', 'boolean', 'Open state (Nuxt UI engine).'],
      ['mode', "'click' | 'hover' · 'click'", 'Hover uses HoverCard; delays apply.'],
      ['placement', "'bottom-start', 'top', 'left-end'…", 'Shorthand for content.side + content.align.'],
      ['content', 'object', 'Reka content props: side, align, sideOffset, alignOffset, collisionPadding, updatePositionStrategy…'],
      ['arrow', 'boolean | { width, height, rounded }', 'Arrow styled with the same surface.'],
      ['no-close', 'boolean · false', 'Disables outside-click and Esc dismissal.'],
      ['open-delay / close-delay', 'number (ms)', 'Hover mode.'],
      ['reference', 'Element | VirtualElement', 'Position against another element or a point.'],
      ['variant', "'solid' | 'glass' · 'solid'", 'Surface style.'],
      ['padding', "'none' | 'sm' | 'md' | 'lg' · 'md'", 'Inner padding (6 / 10 / 16 px).'],
      ['width', 'number (px) | CSS length', 'Panel width; capped to the viewport.'],
      ['label', "string · 'More options'", 'aria-label of the default kebab trigger.'],
      ['ui', '{ content?, arrow? }', 'Extra classes, appended to ours per slot.'],
      ['class', 'any', 'Class on the inner panel.'],
      ['close-inside', 'boolean · true', 'Flowbite engine only.'],
    ],
  },
  {
    title: 'Slots & events',
    rows: [
      ['#trigger', '{ open }', 'Trigger element. Omit for the kebab button. Must be a single element.'],
      ['#default', '{ close }', 'Panel content. close() exists for Nuxt UI click mode and headless.'],
      ['#anchor', '—', 'Position against this element instead of a trigger (click mode).'],
      ['@open / @close', '—', 'Emitted when the open state changes.'],
    ],
  },
  {
    title: 'Theme tokens (CSS custom properties, all optional)',
    rows: [
      ['--rpp-bg', 'color', 'Surface. Defaults to --bg-wrapper, then --ui-bg.'],
      ['--rpp-border', 'color', 'Hairline border (also the arrow stroke).'],
      ['--rpp-radius', '14px', 'Corner radius.'],
      ['--rpp-shadow', 'box-shadow', 'Elevation (light and dark have separate defaults).'],
      ['--rpp-blur', '18px', 'Glass backdrop blur.'],
      ['--rpp-pad', 'length', 'Overrides the padding preset.'],
      ['--rpp-z', '5555555', 'Stacking order.'],
      ['--rpp-duration / --rpp-ease', '170ms / cubic-bezier(.16,1,.3,1)', 'Open animation.'],
    ],
  },
]
</script>

<style scoped>
.sec h2 { font-size: 1.05rem; font-weight: 600; color: var(--ui-text-highlighted); }
.sec h3 { margin-bottom: 0.5rem; font-size: 0.8rem; font-weight: 600; color: var(--ui-text-muted); }
.sec > p { margin-top: 0.25rem; max-width: 46rem; font-size: 0.85rem; color: var(--ui-text-muted); }
.sec code, .sec kbd { padding: 0.05rem 0.35rem; border-radius: 6px; background: var(--ui-bg-elevated); font-size: 0.78em; }
.demo { margin-top: 1rem; padding: 1.25rem; border: 1px solid var(--ui-border); border-radius: 14px; }
.code {
  margin-top: 0.75rem; padding: 0.9rem 1rem; overflow-x: auto; border-radius: 12px;
  background: var(--ui-bg-elevated); font-size: 0.75rem; line-height: 1.55; white-space: pre;
}

/* Rows inside panels. Scoped styles still apply here: slot content belongs to this page. */
.menu-item {
  display: flex; align-items: center; gap: 0.5rem; width: 100%;
  padding: 0.4rem 0.6rem; border-radius: 8px; font-size: 0.85rem; text-align: left;
  transition: background-color 0.12s ease;
}
.menu-item:hover, .menu-item:focus-visible { background: color-mix(in oklab, currentColor 8%, transparent); outline: none; }
.menu-item--danger { color: var(--ui-error); }
.menu-item--danger:hover { background: color-mix(in oklab, var(--ui-error) 12%, transparent); }

.field { display: grid; gap: 0.25rem; font-size: 0.75rem; font-weight: 500; color: var(--ui-text-muted); }
.input {
  width: 100%; padding: 0.4rem 0.6rem; border: 1px solid var(--ui-border); border-radius: 8px;
  background: transparent; color: var(--ui-text-highlighted); font-size: 0.85rem;
}
.input:focus { outline: 2px solid var(--ui-primary); outline-offset: -1px; }
</style>