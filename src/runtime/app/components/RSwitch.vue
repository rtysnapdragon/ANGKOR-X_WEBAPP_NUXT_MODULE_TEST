<script setup>
const model = defineModel('checked', { type: Boolean, default: false })
const props = defineProps({
  size: { type: [String, Number], default: 'md' }, // xs | sm | md | lg | px
  mode: { type: String, default: 'default' },      // default | icon | text | icon-text
  disabled: Boolean,
  readonly: Boolean,
  loading: Boolean,
  activeColor: { type: String, default: 'var(--c-success)' },
  inactiveColor: { type: String, default: 'color-mix(in srgb, var(--c-muted) 40%, transparent)' },
  checkedIcon: { type: String, default: 'ri-check-line' },
  uncheckedIcon: { type: String, default: 'ri-close-line' },
  checkedText: { type: String, default: 'ON' },
  uncheckedText: { type: String, default: 'OFF' },
})

const emit = defineEmits(['onChange']) // update:checked is already declared by defineModel
const SIZES = { xs: 18, sm: 20, md: 24, lg: 28 }
const h = computed(() => (typeof props.size === 'number' ? props.size : SIZES[props.size] ?? 24))
const showIcon = computed(() => props.mode.includes('icon'))
const showText = computed(() => props.mode.includes('text'))

function toggle() {
  if (props.disabled || props.readonly || props.loading) return
  model.value = !model.value
  emit('onChange', model.value)
  console.log( "onChange RSwitch --------", model.value)
}
</script>

<template>
  <button
    type="button"
    role="switch"
    class="r-switch"
    :class="{ 'is-on': model, 'is-readonly': readonly, 'has-text': showText }"
    :aria-checked="model"
    :aria-busy="loading"
    :disabled="disabled"
    :style="{ '--h': `${h}px`, '--sw-on': activeColor, '--sw-off': inactiveColor }"
    @click="toggle"
  >
    <span class="r-switch__track">
      <Transition name="r-fade">
        <span v-if="showText" :key="model" class="r-switch__text" :class="{ on: model }">
          {{ model ? checkedText : uncheckedText }}
        </span>
      </Transition>

      <span class="r-switch__thumb">
        <Transition name="r-fade" mode="out-in">
          <i v-if="loading" class="ri-loader-4-line r-spin" />
          <i v-else-if="showIcon" :key="model" :class="model ? checkedIcon : uncheckedIcon" />
        </Transition>
      </span>
    </span>

    <span v-if="$slots.default" class="r-switch__label"><slot :checked="model" /></span>
  </button>
</template>

<style lang="scss" scoped>
.r-switch {
  --w: calc(var(--h) * 1.8);
  display: inline-flex;
  align-items: center;
  gap: var(--sp-2);
  padding: 0;
  font: inherit;
  color: var(--c-text);
  background: none;
  border: 0;
  cursor: pointer;

  &.has-text { --w: calc(var(--h) * 2.6); }
  &:disabled { opacity: .5; cursor: not-allowed; }
  &.is-readonly { cursor: default; }
  &:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 3px; border-radius: 9999px; }

  &__track {
    position: relative;
    flex-shrink: 0;
    width: var(--w);
    height: var(--h);
    border-radius: 9999px;
    background: var(--sw-off);
    transition: background .3s var(--ease-out, ease), box-shadow .3s var(--ease-out, ease);
  }
  &.is-on &__track {
    background: var(--sw-on);
    box-shadow: 0 0 12px color-mix(in srgb, var(--sw-on) 40%, transparent);
  }

  &__thumb {
    position: absolute;
    inset-block: 2px;
    inset-inline-start: 2px;
    width: calc(var(--h) - 4px);
    display: grid;
    place-items: center;
    font-size: calc(var(--h) * .55);
    color: var(--c-muted);
    background: #fff;
    border-radius: 50%;
    box-shadow: 0 1px 3px rgb(0 0 0 / .25);
    transition: translate .3s cubic-bezier(.34, 1.4, .64, 1), color .3s;
  }
  &.is-on &__thumb { translate: calc(var(--w) - var(--h)) 0; color: var(--sw-on); }
  [dir='rtl'] &.is-on &__thumb { translate: calc(var(--h) - var(--w)) 0; }

  &__text {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    padding-inline: var(--h) 0; // keeps the label clear of the thumb
    font-size: calc(var(--h) * .42);
    font-weight: 700;
    color: var(--c-muted);
    pointer-events: none;

    &.on { padding-inline: 0 var(--h); color: #fff; }
  }

  &__label { font-size: .8125rem; font-weight: 500; }
}

.r-fade-enter-active, .r-fade-leave-active { transition: opacity .2s, scale .2s; }
.r-fade-enter-from, .r-fade-leave-to { opacity: 0; scale: .6; }

.r-spin { animation: r-spin .8s linear infinite; }
@keyframes r-spin { to { rotate: 360deg; } }

@media (prefers-reduced-motion: reduce) {
  .r-switch, .r-switch * { transition: none !important; }
}
</style>

<!-- 
<RSwitch v-model="active" />
<RSwitch v-model="active" mode="icon" size="lg" />
<RSwitch v-model="active" mode="text" checked-text="ON" unchecked-text="OFF" />
<RSwitch v-model="active" :loading="saving" @on-change="save" />
replaces .ui-switch-chip
<RSwitch :model-value="row.IsActive" readonly @click="openTab('active')">Active</RSwitch>

<RSwitch v-model:checked="active" />
<RSwitch v-model:checked="active" mode="icon" size="lg" @on-change="save" />
<RSwitch :checked="row.IsActive" readonly @click="openTab('active')">Active</RSwitch>
 -->