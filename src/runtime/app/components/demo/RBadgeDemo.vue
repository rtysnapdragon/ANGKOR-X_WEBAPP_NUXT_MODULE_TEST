<template>
  <div class="demo">
    <header class="demo__head">
      <h1>RBadge / RBadgeUi — all cases</h1>
      <RBtnSwitchTheme />
    </header>

    <!-- ═════════════ RBadge (standalone) ═════════════ -->
    <h2 class="demo__part">RBadge</h2>

    <section>
      <h3>1 · color × variant</h3>
      <div v-for="v in variants" :key="v" class="demo__row">
        <code>{{ v }}</code>
        <RBadge v-for="c in colors" :key="c" :color="c" :variant="v" :label="c" />
      </div>
    </section>

    <section>
      <h3>2 · sizes (xs sm md lg xl)</h3>
      <div class="demo__row">
        <RBadge v-for="s in sizes" :key="s" :size="s" color="blue" variant="subtle" :label="s" />
        <RBadge v-for="s in sizes" :key="`d${s}`" :size="s" color="green" variant="solid" dot :label="s" />
      </div>
    </section>

    <section>
      <h3>3 · label prop vs default slot</h3>
      <div class="demo__row">
        <RBadge color="info" label="label prop" />
        <RBadge color="info">default slot</RBadge>
        <RBadge color="info"><b>rich</b> <i>content</i></RBadge>
        <RBadge color="info" :label="42" />
      </div>
    </section>

    <section>
      <h3>4 · dot · pulse · custom dot slot</h3>
      <div class="demo__row">
        <RBadge v-for="v in variants" :key="v" color="success" :variant="v" dot :label="`dot ${v}`" />
        <RBadge color="error" variant="soft" dot pulse label="Live" />
        <RBadge color="warning" variant="subtle" dot pulse pill label="Syncing" />
        <RBadge color="violet" variant="soft">
          <template #dot><UIcon name="i-lucide-sparkles" class="size-3.5" /></template>
          custom dot slot
        </RBadge>
      </div>
    </section>

    <section>
      <h3>5 · icons — icon · leading · trailing · leadingIcon + trailingIcon · icon-only</h3>
      <div class="demo__row">
        <RBadge color="primary" icon="i-lucide-star" label="icon" />
        <RBadge color="primary" icon="i-lucide-star" leading label="icon + leading" />
        <RBadge color="primary" icon="i-lucide-arrow-right" trailing label="icon + trailing" />
        <RBadge color="teal" variant="outline" leading-icon="i-lucide-bell" trailing-icon="i-lucide-chevron-down" label="both sides" />
        <RBadge color="rose" variant="solid" icon="i-lucide-heart" square size="md" />
        <RBadge color="rose" variant="soft" icon="i-lucide-heart" square pill size="lg" />
      </div>
    </section>

    <section>
      <h3>6 · avatar</h3>
      <div class="demo__row">
        <RBadge color="neutral" variant="subtle" :avatar="{ text: 'SK' }" label="Sokha" />
        <RBadge color="blue" variant="soft" pill size="lg" :avatar="{ text: 'AB', alt: 'A B' }" label="Admin" />
      </div>
    </section>

    <section>
      <h3>7 · custom slots — leading / default / trailing</h3>
      <div class="demo__row">
        <RBadge color="orange" variant="subtle">
          <template #leading><UIcon name="i-lucide-flame" /></template>
          Hot
          <template #trailing><kbd>⌘K</kbd></template>
        </RBadge>
        <RBadge color="cyan" variant="outline" pill>
          <template #leading><span class="demo__emoji">🚀</span></template>
          Launch
        </RBadge>
      </div>
    </section>

    <section>
      <h3>8 · pill · square</h3>
      <div class="demo__row">
        <RBadge color="pink" label="rounded (default)" />
        <RBadge color="pink" pill label="pill" />
        <RBadge color="pink" square label="9" />
        <RBadge color="pink" square pill label="9" />
      </div>
    </section>

    <section>
      <h3>9 · mode — forced light / dark (ignores page theme)</h3>
      <div class="demo__row">
        <template v-for="m in ['auto', 'light', 'dark']" :key="m">
          <RBadge v-for="v in variants" :key="`${m}${v}`" color="emerald" :variant="v" :mode="m" :label="`${m} · ${v}`" />
        </template>
      </div>
    </section>

    <section>
      <h3>10 · custom CSS color</h3>
      <div class="demo__row">
        <RBadge color="#ff00aa" variant="solid" label="#ff00aa" />
        <RBadge color="#ff00aa" variant="soft" label="soft" />
        <RBadge color="oklch(0.72 0.17 150)" variant="subtle" label="oklch()" />
        <RBadge color="var(--r-c-capture)" variant="outline" label="var(--r-c-capture)" />
      </div>
    </section>

    <section>
      <h3>11 · legacy variants (old API → soft + semantic color)</h3>
      <div class="demo__row">
        <RBadge v-for="l in legacy" :key="l" :variant="l" :label="l" />
        <RBadge variant="success" dot pill size="md" label="dot + pill + md" />
      </div>
    </section>

    <section>
      <h3>12 · as — link / button / component</h3>
      <div class="demo__row">
        <RBadge as="a" href="#" color="blue" variant="subtle" icon="i-lucide-link" trailing label="as a" class="demo__link" />
        <RBadge as="button" type="button" color="primary" variant="solid" :label="`clicked ${clicks}`" class="demo__link" @click="clicks++" />
        <RBadge as="div" color="gray" label="as div" />
      </div>
    </section>

    <section>
      <h3>13 · ui overrides + class / style passthrough</h3>
      <div class="demo__row">
        <RBadge color="violet" variant="subtle" :ui="{ root: 'uppercase tracking-wide', label: 'font-bold' }" label="ui.root / ui.label" />
        <RBadge color="green" dot pulse :ui="{ dot: 'ring-1 ring-white' }" label="ui.dot" />
        <RBadge color="orange" variant="solid" class="shadow-md" style="letter-spacing: 0.08em" label="class + style" />
      </div>
    </section>

    <section>
      <h3>14 · in context — table status</h3>
      <table class="demo__table">
        <tr v-for="o in orders" :key="o.id">
          <td>{{ o.id }}</td>
          <td>{{ o.customer }}</td>
          <td>
            <RBadge
              :color="STATUS[o.status].color"
              :icon="STATUS[o.status].icon"
              :dot="STATUS[o.status].dot"
              :pulse="STATUS[o.status].dot"
              variant="subtle"
              size="md"
              pill
              :label="o.status"
            />
          </td>
        </tr>
      </table>
    </section>

    <!-- ═════════════ RBadgeUi (UBadge wrapper) ═════════════ -->
    <h2 class="demo__part">RBadgeUi</h2>

    <section>
      <h3>1 · color × variant</h3>
      <div v-for="v in variants" :key="v" class="demo__row">
        <code>{{ v }}</code>
        <RBadgeUi v-for="c in colors" :key="c" :color="c" :variant="v" :label="c" />
      </div>
    </section>

    <section>
      <h3>2 · sizes</h3>
      <div class="demo__row">
        <RBadgeUi v-for="s in sizes" :key="s" :size="s" color="blue" variant="subtle" :label="s" />
      </div>
    </section>

    <section>
      <h3>3 · UBadge props — icon · leading · trailing · avatar · square</h3>
      <div class="demo__row">
        <RBadgeUi color="primary" icon="i-lucide-star" label="icon" />
        <RBadgeUi color="primary" icon="i-lucide-arrow-right" trailing label="trailing" />
        <RBadgeUi color="teal" variant="outline" leading-icon="i-lucide-bell" trailing-icon="i-lucide-chevron-down" label="both" />
        <RBadgeUi color="neutral" variant="subtle" :avatar="{ text: 'SK' }" label="Sokha" />
        <RBadgeUi color="rose" variant="solid" icon="i-lucide-heart" square size="md" />
      </div>
    </section>

    <section>
      <h3>4 · dot · pulse · pill · dot slot</h3>
      <div class="demo__row">
        <RBadgeUi color="success" dot label="Online" />
        <RBadgeUi color="error" variant="soft" dot pulse label="Live" />
        <RBadgeUi color="warning" variant="subtle" dot pulse pill label="Syncing" />
        <RBadgeUi color="violet" variant="soft">
          <template #dot><UIcon name="i-lucide-sparkles" class="size-3.5" /></template>
          custom dot slot
        </RBadgeUi>
      </div>
    </section>

    <section>
      <h3>5 · count — prop and slot</h3>
      <div class="demo__row">
        <RBadgeUi color="primary" variant="solid" label="Inbox" :count="12" />
        <RBadgeUi color="blue" variant="subtle" label="Mentions" count="99+" pill />
        <RBadgeUi color="orange" variant="outline" label="Custom">
          <template #count><UIcon name="i-lucide-flame" class="size-3.5" /></template>
        </RBadgeUi>
      </div>
    </section>

    <section>
      <h3>6 · closable — @close · close slot (removable tags)</h3>
      <div class="demo__row">
        <RBadgeUi v-for="t in tags" :key="t" color="violet" variant="subtle" size="md" closable :label="t" @close="removeTag(t)" />
        <RBadgeUi color="rose" variant="solid" size="md" closable close-label="Dismiss" label="custom close">
          <template #close><UIcon name="i-lucide-circle-x" /></template>
        </RBadgeUi>
        <UButton v-if="tags.length < 4" size="xs" variant="ghost" label="reset" @click="tags = ['Vue', 'Nuxt', 'Sass', 'Zod']" />
      </div>
    </section>

    <section>
      <h3>7 · custom slots — leading / default / trailing</h3>
      <div class="demo__row">
        <RBadgeUi color="orange" variant="subtle">
          <template #leading><UIcon name="i-lucide-flame" /></template>
          Hot
          <template #trailing><kbd>⌘K</kbd></template>
        </RBadgeUi>
        <RBadgeUi color="cyan" variant="outline" pill closable>
          <template #leading><span class="demo__emoji">🚀</span></template>
          Launch <template #count>3</template>
        </RBadgeUi>
      </div>
    </section>

    <section>
      <h3>8 · mode · custom color · legacy · as · ui</h3>
      <div class="demo__row">
        <RBadgeUi color="emerald" variant="soft" mode="light" label="light" />
        <RBadgeUi color="emerald" variant="soft" mode="dark" label="dark" />
        <RBadgeUi color="#ff00aa" variant="solid" label="#ff00aa" />
        <RBadgeUi variant="danger" label="legacy danger" />
        <RBadgeUi as="a" href="#" color="blue" variant="subtle" label="as a" class="demo__link" />
        <RBadgeUi color="violet" variant="subtle" :ui="{ base: 'uppercase tracking-wide' }" label="ui.base" />
      </div>
    </section>
  </div>
</template>

<script setup>
const colors = [
  'primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral',
  'red', 'orange', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan',
  'sky', 'blue', 'violet', 'purple', 'pink', 'rose', 'gray',
]
const variants = ['solid', 'outline', 'soft', 'subtle']
const sizes = ['xs', 'sm', 'md', 'lg', 'xl']
const legacy = ['default', 'success', 'danger', 'warning', 'info', 'muted']

const clicks = ref(0)
const tags = ref(['Vue', 'Nuxt', 'Sass', 'Zod'])
const removeTag = (t) => (tags.value = tags.value.filter((x) => x !== t))

const STATUS = {
  paid: { color: 'success', icon: 'i-lucide-check' },
  pending: { color: 'warning', dot: true },
  failed: { color: 'error', icon: 'i-lucide-x' },
  refunded: { color: 'info', icon: 'i-lucide-undo-2' },
}
const orders = [
  { id: '#1024', customer: 'Sokha', status: 'paid' },
  { id: '#1025', customer: 'Dara', status: 'pending' },
  { id: '#1026', customer: 'Vanna', status: 'failed' },
  { id: '#1027', customer: 'Rith', status: 'refunded' },
]
</script>

<style lang="scss" scoped>
.demo {
  max-width: 64rem;
  margin: 0 auto;
  padding: 1.5rem;
  display: grid;
  gap: 1.5rem;
  font-family: var(--font-fallback, system-ui, sans-serif);

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;

    h1 { font-size: 1.5rem; font-weight: 600; }
  }

  &__part {
    padding-top: 1rem;
    border-top: 1px solid var(--border-card);
    font-size: 1.25rem;
    font-weight: 600;
  }

  h3 {
    margin-bottom: 0.5rem;
    font-size: 0.8rem;
    font-weight: 500;
    color: var(--c-muted);
  }

  &__row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.5rem;

    code { width: 4rem; font-size: 0.75rem; color: var(--c-muted); }
  }

  &__link { cursor: pointer; text-decoration: none; }
  &__emoji { line-height: 1; }

  &__table {
    td { padding: 0.375rem 1.5rem 0.375rem 0; font-size: 0.85rem; }
  }
}
</style>