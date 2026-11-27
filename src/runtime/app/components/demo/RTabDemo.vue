<template>
  <div class="demo">
    <h1>RTab: every usage case</h1>
    <p class="demo__note">v-model is the item's <code>value</code> when items have one, otherwise the tab index (number). Props are array-style: write <code>:is-object="true"</code>, <code>:content="false"</code>, <code>:NotClearRoute="true"</code>.</p>

    <!-- 1 ─ Minimal -->
    <RCard>
      <h2>1. Minimal (items[].content)</h2>
      <RTab :items="basic" />
    </RCard>

    <!-- 2 ─ v-model -->
    <RCard>
      <h2>2. v-model (controlled): active = {{ active }}</h2>
      <RTab v-model="active" :items="basic" />
      <div class="row">
        <UButton size="xs" @click="active = 0">Tab 1</UButton>
        <UButton size="xs" @click="active = 2">Tab 3</UButton>
      </div>
    </RCard>

    <!-- 3 ─ defaultIndex -->
    <RCard>
      <h2>3. defaultIndex (uncontrolled, starts on the 2nd tab)</h2>
      <RTab :default-index="1" :items="basic" />
    </RCard>

    <!-- 4 ─ onChange -->
    <RCard>
      <h2>4. @on-change: {{ lastChange }}</h2>
      <p class="hint">Index by default, the item object with <code>:is-object="true"</code>. Fires on user clicks only.</p>
      <RTab :items="basic" @on-change="(i) => (lastChange = `index ${i}`)" />
      <RTab :items="basic" :is-object="true" @on-change="(it) => (lastChange = `item ${it.label}`)" />
    </RCard>

    <!-- 5 ─ Panels: shared slot -->
    <RCard>
      <h2>5. Shared #item slot (every item without its own slot)</h2>
      <RTab :items="basic">
        <template #item="{ item, index, selected, disabled }">
          Panel {{ index + 1 }} for "{{ item.label }}" (selected: {{ selected }}, disabled: {{ disabled }})
        </template>
      </RTab>
    </RCard>

    <!-- 6 ─ Panels: one named slot per item -->
    <RCard>
      <h2>6. Per-item slots (items[].slot)</h2>
      <RTab :items="slotted">
        <template #account="{ item, index }">
          <p>Account panel ({{ item.label }}, index {{ index }})</p>
          <UInput placeholder="Name" />
        </template>
        <template #password>
          <p>Password panel</p>
          <UInput type="password" placeholder="New password" />
        </template>
      </RTab>
    </RCard>

    <!-- 7 ─ Mixed: some items with slot, the rest with #item / content -->
    <RCard>
      <h2>7. Mixed: named slot + shared #item + plain content</h2>
      <RTab :items="mixed">
        <template #special>Named slot panel</template>
        <template #item="{ index }">Shared panel for item {{ index + 1 }}</template>
      </RTab>
    </RCard>

    <!-- 8 ─ Trigger content -->
    <RCard>
      <h2>8. Trigger content: #default, #leading, #trailing</h2>
      <RTab :items="withIcons">
        <template #leading="{ item }"><UIcon :name="item.icon" /></template>
        <template #default="{ item, selected }">
          <span :style="{ fontWeight: selected ? 700 : 500 }">{{ item.label }}</span>
        </template>
        <template #trailing="{ item }">
          <UBadge v-if="item.count" size="sm" color="neutral" variant="subtle">{{ item.count }}</UBadge>
        </template>
      </RTab>
    </RCard>

    <!-- 9 ─ Orientation -->
    <RCard>
      <h2>9. Vertical</h2>
      <RTab orientation="vertical" :items="basic" />
    </RCard>

    <!-- 10 ─ Variant / colour / size -->
    <RCard>
      <h2>10. variant / color / size (passed through to UTabs)</h2>
      <RTab variant="pill" size="lg" :items="basic" />
      <RTab variant="link" color="neutral" size="sm" :items="basic" />
    </RCard>

    <!-- 11 ─ Toggle only -->
    <RCard>
      <h2>11. :content="false" (toggle only) → {{ ranges[rangeIndex].label }}</h2>
      <p class="hint">RTab renders no panels here, so animate your own area with a keyed &lt;Transition&gt;.</p>
      <RTab v-model="rangeIndex" :content="false" :items="ranges" />
      <Transition name="demo-fade" mode="out-in">
        <div :key="rangeIndex" class="demo__box">Data for the {{ ranges[rangeIndex].label.toLowerCase() }} range</div>
      </Transition>
    </RCard>

    <!-- 12 ─ Disabled + exposed API -->
    <RCard>
      <h2>12. Disabled items and exposed methods</h2>
      <RTab ref="rtab" v-model="active2" :items="withDisabled" />
      <div class="row">
        <UButton size="xs" @click="rtab.jumpTo(0)">jumpTo(0)</UButton>
        <UButton size="xs" @click="rtab.disabled(1, true)">disable tab 2</UButton>
        <UButton size="xs" @click="rtab.disabled(1, false)">enable tab 2</UButton>
        <UButton size="xs" @click="log(rtab.RTab())">RTab() returns the UTabs instance</UButton>
      </div>
    </RCard>

    <!-- 13 ─ Route query -->
    <RCard>
      <h2>13. Route-bound (?tab=...) with :NotClearRoute</h2>
      <RTab v-model="queryTab" :NotClearRoute="true" :items="routeTabs">
        <template #item="{ index }">"{{ routeKeys[index] }}" is stored in the URL</template>
      </RTab>
    </RCard>

    <!-- 14 ─ Keep state -->
    <RCard>
      <h2>14. :unmount-on-hide="false" keeps typed text (fade-in only)</h2>
      <RTab :unmount-on-hide="false" :items="slotted">
        <template #account><UInput v-model="draft" placeholder="Type, switch tab, come back" /></template>
        <template #password>Typed so far: {{ draft || '(nothing)' }}</template>
      </RTab>
    </RCard>

    <!-- 15 ─ Styling -->
    <RCard>
      <h2>15. Styling: CSS tokens and ui classes</h2>
      <RTab :items="basic" style="--rtab-height: 44px; --rtab-radius: 999px; --rtab-gap: 10px" />
      <RTab :items="basic" style="--rtab-out: 120ms; --rtab-in: 220ms; --rtab-in-delay: 60ms; --rtab-travel: 24px" />
      <RTab :items="basic" :ui="{ list: 'demo-list', trigger: 'demo-trigger' }" />
    </RCard>

    <!-- 16 ─ String values: v-model = items[].value -->
    <RCard>
      <h2>16. v-model by value: viewMode = "{{ viewMode }}"</h2>
      <p class="hint">Give items a <code>value</code> and bind a plain string ref. No get()/set().</p>
      <RTab v-model="viewMode" :content="false" :items="viewTabs" />
      <Transition name="demo-fade" mode="out-in">
        <div :key="viewMode" class="demo__box">{{ viewMode === 'card' ? 'Card grid' : 'List rows' }}</div>
      </Transition>
    </RCard>

    <!-- 17 ─ Same usage as the Nuxt UI "With custom slot" docs -->
    <RCard>
      <h2>17. Nuxt UI usage as is: link variant, grow triggers, icons, #slot with item.description</h2>
      <RTab :items="nuxtItems" variant="link" :ui="{ trigger: 'grow' }" class="gap-4 w-full">
        <template #account="{ item }">
          <p class="text-muted mb-4">{{ item.description }}</p>
          <UForm :state="state" class="flex flex-col gap-4">
            <UFormField label="Name" name="name"><UInput v-model="state.name" class="w-full" /></UFormField>
            <UFormField label="Username" name="username"><UInput v-model="state.username" class="w-full" /></UFormField>
            <UButton label="Save changes" type="submit" variant="soft" class="self-end" />
          </UForm>
        </template>

        <template #password="{ item }">
          <p class="text-muted mb-4">{{ item.description }}</p>
          <UForm :state="state" class="flex flex-col gap-4">
            <UFormField label="Current Password" name="current" required><UInput v-model="state.currentPassword" type="password" class="w-full" /></UFormField>
            <UFormField label="New Password" name="new" required><UInput v-model="state.newPassword" type="password" class="w-full" /></UFormField>
            <UFormField label="Confirm Password" name="confirm" required><UInput v-model="state.confirmPassword" type="password" class="w-full" /></UFormField>
            <UButton label="Change password" type="submit" variant="soft" class="self-end" />
          </UForm>
        </template>
      </RTab>
    </RCard>

    <!-- 18 ─ Dynamic + translated items -->
    <RCard>
      <h2>18. Dynamic items and translated labels</h2>
      <RTab v-model="dynIndex" :items="dynamic" />
      <UButton size="xs" @click="dynamic.push({ label: `Tab ${dynamic.length + 1}`, content: 'New tab' })">Add tab</UButton>
      <RTab :items="translated" />
    </RCard>
  </div>
</template>

<script setup>
// Demo only. Real screens use t('snake_case_key') for short labels and tBy({ en, km }) for long text.
const { t } = useI18n()

const basic = [
  { label: 'Tab 1', content: 'Content 1' },
  { label: 'Tab 2', content: 'Content 2' },
  { label: 'Tab 3', content: 'Content 3' },
]
const slotted = [
  { label: 'Account', icon: 'i-heroicons-user', slot: 'account' },
  { label: 'Password', icon: 'i-heroicons-lock-closed', slot: 'password' },
]
const mixed = [
  { label: 'Special', slot: 'special' },
  { label: 'Shared 1' },
  { label: 'Plain', content: 'Plain text content' },
]
const withIcons = [
  { label: 'Inbox', icon: 'i-heroicons-inbox', count: 12, content: 'Inbox' },
  { label: 'Sent', icon: 'i-heroicons-paper-airplane', content: 'Sent' },
  { label: 'Spam', icon: 'i-heroicons-shield-exclamation', count: 3, content: 'Spam' },
]
const withDisabled = [
  { label: 'Overview', content: 'Overview' },
  { label: 'Billing', content: 'Billing' },
  { label: 'Locked', content: 'Never shown', disabled: true },
]
const ranges = [{ label: 'Day' }, { label: 'Week' }, { label: 'Month' }]
const routeTabs = [{ label: 'Account' }, { label: 'Security' }, { label: 'Billing' }]
const routeKeys = ['account', 'security', 'billing'] // index <-> ?tab= value
const dynamic = reactive([{ label: 'Tab 1', content: 'One' }, { label: 'Tab 2', content: 'Two' }])

// computed so labels follow the language switch
const translated = computed(() => [
  { label: t('details'), content: t('details') },
  { label: t('payment'), content: t('payment') },
])

const nuxtItems = [
  { label: 'Account', description: "Make changes to your account here. Click save when you're done.", icon: 'i-lucide-user', slot: 'account' },
  { label: 'Password', description: "Change your password here. After saving, you'll be logged out.", icon: 'i-lucide-lock', slot: 'password' },
]
const state = reactive({ name: 'Benjamin Canac', username: 'benjamincanac', currentPassword: '', newPassword: '', confirmPassword: '' })

const viewMode = ref('list')
const viewTabs = [
  { value: 'list', label: 'List' },
  { value: 'card', label: 'Cards' },
]

const active = ref(0)
const active2 = ref(0)
const dynIndex = ref(0)
const rangeIndex = ref(1)
const lastChange = ref('-')
const draft = ref('')
const rtab = ref()
const log = (v) => console.log(v)

// route-bound tab: always a number, first tab when the query is missing or unknown
const route = useRoute()
const router = useRouter()
const queryTab = computed({
  get: () => Math.max(0, routeKeys.indexOf(route.query.tab)),
  set: (i) => router.replace({ query: { ...route.query, tab: routeKeys[i] } }),
})
</script>

<style lang="scss">
.demo {
  max-width: 760px;
  margin: 0 auto;
  padding: 24px 16px 64px;
  display: grid;
  gap: 16px;

  h1 { font-size: 1.5rem; font-weight: 700; }
  h2 { font-size: 0.875rem; font-weight: 600; margin-bottom: 12px; }
  .demo__note, .hint { font-size: 0.8125rem; opacity: 0.7; line-height: 1.5; margin-bottom: 8px; }
  code { padding: 1px 6px; border-radius: 6px; background: rgba(127, 127, 127, 0.15); font-size: 0.75rem; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
  .demo__box { margin-top: 12px; padding: 16px; border-radius: 10px; border: 1px dashed rgba(127, 127, 127, 0.4); }
  .rtab + .rtab { margin-top: 16px; }

  // ui class strings from case 15
  .demo-list { border-bottom: 1px solid rgba(127, 127, 127, 0.3); }
  .demo-trigger { text-transform: uppercase; letter-spacing: 0.04em; }
}

// own-area transition for the toggle-only case (RTab animates nothing when :content="false")
.demo-fade-enter-active, .demo-fade-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.demo-fade-enter-from { opacity: 0; transform: translateY(8px); }
.demo-fade-leave-to { opacity: 0; transform: translateY(-4px); }
</style>