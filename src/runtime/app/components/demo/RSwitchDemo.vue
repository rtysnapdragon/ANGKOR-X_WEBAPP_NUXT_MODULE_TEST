<template>
  <div class="demo">
    <section v-for="g in groups" :key="g.title">
      <h4>{{ g.title }}</h4>
      <div class="row">
        <div v-for="c in g.items" :key="c.label" class="cell">
          <RSwitch v-model:checked="c.on" v-bind="c.props" aria-label="demo" @on-change="log(c.label, $event)">
            {{ c.slot }}
          </RSwitch>
          <small>{{ c.label }}</small>
        </div>
      </div>
    </section>

    <section>
      <h4>Async save (loading)</h4>
      <div class="row">
        <RSwitch v-model:checked="async.on" :loading="async.saving" mode="icon" @on-change="save">
          Auto sync
        </RSwitch>
      </div>
    </section>

    <section>
      <h4>Read-only chip (click opens a tab)</h4>
      <div class="row">
        <RSwitch v-for="p in perms" :key="p.name" :checked="p.on" readonly @click="log('open tab', p.name)">
          {{ p.name }}
        </RSwitch>
      </div>
    </section>

    <section>
      <h4>Uncontrolled (no v-model)</h4>
      <div class="row"><RSwitch aria-label="uncontrolled" /></div>
    </section>

    <section>
      <h4>Event log</h4>
      <pre class="log">{{ logs.join('\n') || '— toggle something —' }}</pre>
    </section>
  </div>
</template>

<script setup>
const mk = (label, props = {}, slot = '', on = false) => reactive({ label, props, slot, on })

const groups = [
  { title: 'Default', items: [mk('off'), mk('on', {}, '', true)] },
  {
    title: 'Sizes',
    items: [
      mk('xs', { size: 'xs' }, '', true),
      mk('sm', { size: 'sm' }, '', true),
      mk('md', { size: 'md' }, '', true),
      mk('lg', { size: 'lg' }, '', true),
      mk('36px', { size: 36 }, '', true),
    ],
  },
  {
    title: 'Modes',
    items: [
      mk('icon', { mode: 'icon', size: 'lg' }, '', true),
      mk('text', { mode: 'text', size: 'lg' }, '', true),
      mk('icon-text', { mode: 'icon-text', size: 'lg' }, '', true),
    ],
  },
  {
    title: 'Custom colors, icons and text',
    items: [
      mk('colors', { activeColor: 'var(--c-accent)', inactiveColor: '#444' }, '', true),
      mk('icons', { mode: 'icon', size: 'lg', checkedIcon: 'ri-sun-line', uncheckedIcon: 'ri-moon-line' }, '', true),
      mk('yes / no', { mode: 'text', size: 'lg', checkedText: 'YES', uncheckedText: 'NO' }),
      mk('km / en', { mode: 'text', size: 'lg', checkedText: 'បើក', uncheckedText: 'បិទ' }, '', true),
    ],
  },
  {
    title: 'With label slot',
    items: [mk('label', {}, 'Email notifications', true), mk('label + icon', { mode: 'icon' }, 'Dark mode')],
  },
  {
    title: 'Disabled',
    items: [mk('disabled off', { disabled: true }), mk('disabled on', { disabled: true }, '', true)],
  },
  {
    title: 'Loading',
    items: [mk('loading off', { loading: true }), mk('loading on', { loading: true }, '', true)],
  },
]

const perms = [
  { name: 'users.read', on: true },
  { name: 'users.write', on: false },
  { name: 'users.delete', on: false },
]

const async = reactive({ on: false, saving: false })
const logs = ref([])
const log = (a, b) => logs.value = [`${a}: ${b}`, ...logs.value].slice(0, 6)

function save(v) {
  async.saving = true
  log('save', v)
  setTimeout(() => (async.saving = false), 1200)
}
</script>

<style lang="scss" scoped>
.demo { display: flex; flex-direction: column; gap: 1.5rem; padding: 1.5rem; color: var(--c-text); }
h4 { margin: 0 0 .75rem; font-size: .8rem; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--c-muted); }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 1.5rem; }
.cell { display: flex; flex-direction: column; align-items: flex-start; gap: .4rem; small { font-size: .7rem; color: var(--c-muted); } }
.log { margin: 0; padding: .75rem; min-height: 4rem; font-size: .75rem; border: 1px solid var(--c-border); border-radius: var(--r-md, 8px); }
</style>