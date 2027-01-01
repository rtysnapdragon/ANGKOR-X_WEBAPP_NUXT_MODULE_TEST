<template>
  <div>
    <RSelect
      v-if="input.type == 'select'"
      v-model="state[input.name]"
      :required="input.required"
      :localData="isNotEmpty(input.options) ? input.options : null"
      :api="
        isNotEmpty(input.api)
          ? {
              url: input.api.url,
              method: input.api.method,
              filter: input.api.filter,
              where: input.api.where,
            }
          : null
      "
      :searchable="input.search"
      :selectBy="input.pk"
      :ref="(elm) => setRefInput(elm, input.name)"
      :disabled="input.disabled"
      :multiple="input.multiple"
      :pk="input.pk"
      :isNotAllowRemoteSelect="input.isNotAllowRemoteSelect"
      :templateLeading="input.templateLeading"
      :templateOption="input.templateOption"
      @selected="
        (v) => (isNotEmpty(input.selected) ? input.selected(v, state) : '')
      "
      @mapData="(v) => (isNotEmpty(input.mapData) ? input.mapData(v) : '')"
      variant="outline"
    >
      <template #leading="{ data }" v-if="isEmpty(input?.templateLeading)">
        <div v-if="isEmpty(input.template)">
           <RTruncateText :text="isNotEmpty(input.title)
              ? data[input.title]
              : tBy({ km: data.Name, en: data.EnglishName })" />
          <!-- {{
            isNotEmpty(input.title)
              ? data[input.title]
              : tBy({ km: data.Name, en: data.EnglishName })
          }} -->
        </div>
        <div
          v-else-if="isNotEmpty(input.template)"
          class="flex items-center gap-1"
        >
          <RAvatar
            v-if="
              input.template(data)?.avatar != null &&
              input.template(data)?.avatar != undefined
            "
            size="3xs"
            round="l"
            border="s"
            :src="input.template(data)?.avatar"
          />
          <RTooltip :text="input.template(data)?.title">
            <div class="flex items-center gap-1">
              <RViewInfo :title="input.template(data)?.title" size="line-clamp-1" />
            </div>
          </RTooltip>
        </div>
      </template>
      <template #option="{ data }" v-if="isEmpty(input?.templateOption)">
        <div v-if="data.isDefault != true">
          <div v-if="isEmpty(input.template)">
            {{
              isNotEmpty(input.title)
                ? data[input.title]
                : tBy({ km: data.Name, en: data.EnglishName })
            }}
          </div>
          <div
            v-else-if="isNotEmpty(input.template)"
            class="flex items-center gap-1"
          >
            <RAvatar
              v-if="
                input.template(data)?.avatar != null &&
                input.template(data)?.avatar != undefined
              "
              size="2xs"
              round="l"
              border="s"
              :src="input.template(data)?.avatar"
            />
            <RViewInfo
              :title="input.template(data)?.title"
              :subTitle="input.template(data)?.subtitle"
            />
          </div>
        </div>
      </template>
    </RSelect>

    <RTextarea
      v-else-if="input.type == 'textarea'"
      v-model="state[input.name]"
      :placeholder="getPlaceholder()"
      :disabled="input.disabled"
      :ui="input.ui"
      :size="input.size"
      :name="input.name"
      :rows="input.rows"
      :maxRows="input.maxRows"
      :resize="input.resize"
      :autoResize="input.autoResize"
      :showCount="input.showCount"
      :maxlength="input.maxlength"
      :textareaClass="input.textareaClass"
      :padded="input.padded"
      :autofocus="input.autofocus"
      :autofocusDelay="input.autofocusDelay"
      :ref="(elm) => setRefInput(elm, input.name)"
      @onInput="
        (v) => (isNotEmpty(input.onInput) ? input.onInput(v, state) : '')
      "
    />

    <RDatePicker
      v-else-if="input.type == 'date'"
      :format="dateForm"
      class="startDate"
      v-model="state[input.name]"
      :modelValue="input.date"
      :label="input.date"
      :disabled="input.disabled"
      :attrs="input.attrs"
      :mode="input.mode"
      :hideTimeHeader="input.hideTimeHeader"
      :attributes="input.attributes"
      :dateRangePicker="input.dateRangePicker"
      :minDate="input.minDate"
      :maxDate="input.maxDate"
      :masks="input.masks"
      :ui="input.ui"
      :hover="input.hover ?? false"
      :is24hr="input.is24hr ?? false"
      :placeholder="getPlaceholder()"
      @update:model-value="
        (v) =>
          isNotEmpty(input.updateModelValue)
            ? input.updateModelValue(v, state)
            : ''
      "
      @close="() => (isNotEmpty(input.onClose) ? input.onClose() : '')"
      :ref="(elm) => setRefInput(elm, input.name)"
    />

    <RDatePicker
      v-else-if="input.type == 'time'"
      mode="time"
      class="startDate"
      v-model="state[input.name]"
      :format="input.format ?? timeForm"
      :modelValue="input.time"
      :label="input.time"
      :disabled="input.disabled"
      :attrs="input.attrs"
      :hideTimeHeader="input.hideTimeHeader"
      :attributes="input.attributes"
      :dateRangePicker="input.dateRangePicker"
      :minDate="input.minDate"
      :maxDate="input.maxDate"
      :masks="input.masks"
      :ui="input.ui"
      :hover="input.hover ?? false"
      :is24hr="true"
      :placeholder="getPlaceholder()"
      @update:model-value="
        (v) =>
          isNotEmpty(input.updateModelValue)
            ? input.updateModelValue(v, state)
            : ''
      "
      @close="() => (isNotEmpty(input.onClose) ? input.onClose() : '')"
      :ref="(elm) => setRefInput(elm, input.name)"
    />

    <RDatePicker
      v-else-if="input.type == 'dateRange'"
      v-model="input.value"
      :label="input.value"
      :range="input.range ?? []"
      :format="input.format ?? dateForm"
      :hide-time-header="input.hideTimeHeader"
      :predefined="input.predefined"
      :disabled="input.disabled"
      :attributes="input.attributes"
      :ui="input.ui"
      :minDate="input.minDate"
      :maxDate="input.maxDate"
      :placeholder="getPlaceholder()"
      @update:model-value="
        (a) => {
          isNotEmpty(input.update) ? input.update(a) : '';
          input.value = { start: new Date(a.start), end: new Date(a.end) };
          if (typeof input.name == 'object') {
            if (isNotEmpty(input.name.start)) state[input.name.start] = a.start;
            if (isNotEmpty(input.name.end)) state[input.name.end] = a.end;
          } else {
            state[input.name] = a;
          }
        }
      "
      :ref="(elm) => setRefInput(elm, input.name)"
    />
    <!-- range: { start: new Date(), end: add(new Date(), { days: 30 }) },
         modelApi:{start:'Start',end:'End'}
    -->

    <!-- <RCheckbox
      v-else-if="input.type == 'checkbox'"
      v-model="state[input.name]"
      :label="input.label"
      :name="input.name"
      :required="input.required"
      :value="input.value"
      :disabled="input.disabled"
      :ui="input.ui"
      :help="input.help"
      :id="input.id"
      :ref="(elm) => setRefInput(elm, input.name)"
    >
      <template #label v-if="isNotEmpty(input.slotLabel)">
        {{ input.slotLabel }}
      </template>
    </RCheckbox>

    <RCheckboxes
      v-else-if="input.type == 'groupCheckbox'"
      v-model="state[input.name]"
      :options="input.options"
      :disabled="input.disabled"
      :ui="input.ui"
      :ref="(elm) => setRefInput(elm, input.name)"
    >
      <template #label v-if="isNotEmpty(input.slotLabel)">
        {{ input.slotLabel }}
      </template>
    </RCheckboxes> -->

    <!--
      checkbox: boolean / 'indeterminate' / array (with `value`) model.
      input: label, description, help, name, id, required, value, disabled, indeterminate, nowrap,
             size, variant, indicator, color, icon, indeterminateIcon, loading, permission, resource,
             ui, class, slotLabel, slotDescription (string | (state) => string), onChange(value, state)
    -->
    <RCheckbox
      v-else-if="input.type == 'checkbox'"
      v-model="state[input.name]"
      :label="input.label"
      :description="input.description"
      :help="input.help"
      :name="input.name"
      :id="input.id"
      :required="input.required"
      :value="input.value"
      :disabled="input.disabled"
      :indeterminate="input.indeterminate"
      :nowrap="input.nowrap"
      :size="input.size"
      :variant="input.variant"
      :indicator="input.indicator"
      :color="input.color"
      :icon="input.icon"
      :indeterminate-icon="input.indeterminateIcon"
      :loading="input.loading"
      :permission="input.permission"
      :resource="input.resource"
      :ui="input.ui"
      :class="input.class"
      :ref="(elm) => setRefInput(elm, input.name)"
      @update:model-value="
        (v) => (isNotEmpty(input.onChange) ? input.onChange(v, state) : '')
      "
    >
      <template #label v-if="isNotEmpty(input.slotLabel)">
        {{ slotText(input.slotLabel, state) }}
      </template>
      <template #description v-if="isNotEmpty(input.slotDescription)">
        {{ slotText(input.slotDescription, state) }}
      </template>
    </RCheckbox>

    <!--
      groupCheckbox: array model of item values.
      input: items | options, valueKey, labelKey, descriptionKey, legend, name, id, required, disabled,
             orientation, variant, indicator, size, color, icon, loading, permission, resource,
             columns, minItemWidth, gap, nowrap, isBorder, ui {root,legend,grid,item}, uiCheckbox,
             slotLegend, slotLabel, slotDescription (string | ({ item, value, label, checked }) => string),
             onChange(next, state, item)
      item:  string | number | { value, label, description, disabled, permission, resource, color, icon }
    -->
    <RCheckboxes
      v-else-if="input.type == 'groupCheckbox'"
      v-model="state[input.name]"
      :items="input.items"
      :options="input.options"
      :value-key="input.valueKey"
      :label-key="input.labelKey"
      :description-key="input.descriptionKey"
      :legend="input.legend"
      :name="input.name"
      :id="input.id"
      :required="input.required"
      :disabled="input.disabled"
      :orientation="input.orientation"
      :variant="input.variant"
      :indicator="input.indicator"
      :size="input.size"
      :color="input.color"
      :icon="input.icon"
      :loading="input.loading"
      :permission="input.permission"
      :resource="input.resource"
      :columns="input.columns"
      :min-item-width="input.minItemWidth"
      :gap="input.gap"
      :nowrap="input.nowrap"
      :is-border="input.isBorder"
      :ui="input.ui"
      :ui-checkbox="input.uiCheckbox"
      :ref="(elm) => setRefInput(elm, input.name)"
      @change="
        (next, item) =>
          isNotEmpty(input.onChange) ? input.onChange(next, state, item) : ''
      "
    >
      <template #legend v-if="isNotEmpty(input.slotLegend)">
        {{ slotText(input.slotLegend, state) }}
      </template>
      <template #label="slot" v-if="isNotEmpty(input.slotLabel)">
        {{ slotText(input.slotLabel, slot) }}
      </template>
      <template #description="slot" v-if="isNotEmpty(input.slotDescription)">
        {{ slotText(input.slotDescription, slot) }}
      </template>
    </RCheckboxes>

    <RRadios
      v-else-if="input.type == 'radio'"
      v-model="state[input.name]"
      :options="input.options"
      :disabled="input.disabled"
      :ui="input.ui"
      :uiRadio="input.uiRadio"
      :optionAttribute="input.optionAttribute"
      :valueAttribute="input.valueAttribute"
      :modeCheckBox="input.modeCheckBox"
      :ref="(elm) => setRefInput(elm, input.name)"
      @onChange="
        (n) => {
          isNotEmpty(input.onChange) ? input.onChange(n) : '';
        }
      "
    >
      <template #label="{ option }" v-if="isNotEmpty(input.slotLabel)">
        {{ input.slotLabel(option) }}
      </template>
    </RRadios>

    <!-- ═════ NEW · typed date (UInputDate + calendar popover) · range → range:true + rangeKeys ═════ -->
    <RDateInputPicker
      v-else-if="input.type == 'dateInput'"
      v-model="pickerModel"
      :range="input.range"
      :placeholder="input.placeholder"
      :size="input.size"
      :disabled="input.disabled"
      :readonly="input.readonly"
      :clearable="input.clearable"
      :required="input.range && input.required"
      :value-type="input.valueType ?? 'date'"
      :display-format="input.displayFormat"
      :min-value="input.minValue ?? input.minDate"
      :max-value="input.maxValue ?? input.maxDate"
      :min-days="input.minDays"
      :max-days="input.maxDays"
      :disabled-dates="input.disabledDates"
      :disabled-weekdays="input.disabledWeekdays"
      :is-date-disabled="input.isDateDisabled"
      :is-date-unavailable="input.isDateUnavailable"
      :shortcuts="input.shortcuts"
      :week-starts-on="input.weekStartsOn"
      :ref="(elm) => setRefInput(elm, input.name)"
      @change="(v) => hook('onChange', v, state)"
      v-bind="input.props"
    />

    <!-- ═════ NEW · time drum picker (button trigger, Done/Cancel draft) ═════ -->
    <RTimePicker
      v-else-if="input.type == 'timePicker'"
      v-model="state[input.name]"
      :placeholder="input.placeholder"
      :size="input.size"
      :disabled="input.disabled"
      :readonly="input.readonly"
      :clearable="input.clearable"
      :value-type="input.valueType ?? 'string'"
      :hour-cycle="input.hourCycle ?? 24"
      :granularity="input.granularity"
      :minute-step="input.minuteStep"
      :min-value="input.minValue"
      :max-value="input.maxValue"
      :is-time-disabled="input.isTimeDisabled"
      :shortcuts="input.shortcuts"
      :ref="(elm) => setRefInput(elm, input.name)"
      @change="(v) => hook('onChange', v, state)"
      v-bind="input.props"
    />

    <!-- ═════ NEW · typed time (UInputTime + drum popover) · supports range ═════ -->
    <RTimeInputPicker
      v-else-if="input.type == 'timeInput'"
      v-model="pickerModel"
      :range="input.range"
      :placeholder="input.placeholder"
      :size="input.size"
      :disabled="input.disabled"
      :readonly="input.readonly"
      :clearable="input.clearable"
      :required="input.range && input.required"
      :auto-open="input.autoOpen"
      :value-type="input.valueType ?? 'string'"
      :hour-cycle="input.hourCycle ?? 24"
      :granularity="input.granularity"
      :minute-step="input.minuteStep"
      :min-value="input.minValue"
      :max-value="input.maxValue"
      :min-duration="input.minDuration"
      :max-duration="input.maxDuration"
      :allow-overnight="input.allowOvernight"
      :is-time-disabled="input.isTimeDisabled"
      :shortcuts="input.shortcuts"
      :ui="input.ui"
      :ref="(elm) => setRefInput(elm, input.name)"
      @change="(v) => hook('onChange', v, state)"
      v-bind="input.props"
    />

    <!-- ═════ NEW · tags (emits update:data, NOT update:modelValue) ═════ -->
    <div v-else-if="input.type == 'tags'" data-rform-skip-keys>
      <RInputTags
        :model-value="asArray(state[input.name])"
        :name="input.name"
        :placeholder="getPlaceholder()"
        :disabled="input.disabled"
        :size="input.size"
        :max="input.max"
        :max-length="input.maxLength"
        :duplicate="input.duplicate"
        :delimiter="input.delimiter ?? ','"
        :add-on-blur="input.addOnBlur ?? true"
        :add-on-paste="input.addOnPaste ?? true"
        :add-on-tab="input.addOnTab"
        :mode="input.mode"
        :options="input.options"
        :fetch-options="input.fetchOptions"
        :option-label="input.optionLabel"
        :option-value="input.optionValue"
        :debounce="input.debounce"
        :min-chars="input.minChars"
        :allow-custom="input.allowCustom"
        :ref="(elm) => setRefInput(elm, input.name)"
        @update:data="(v) => { state[input.name] = v; hook('onChange', v, state) }"
        v-bind="input.props"
      />
    </div>

    <!-- ═════ NEW · tabs as a value picker (segmented control) ═════ -->
    <RTab
      v-else-if="input.type == 'tabs'"
      v-model="state[input.name]"
      :items="tabItems"
      :variant="input.variant"
      :size="input.size"
      :compact="input.compact"
      :aria-label="input.ariaLabel ?? input.label"
      :ref="(elm) => setRefInput(elm, input.name)"
      @select="(tab, id) => hook('onChange', id, state, tab)"
      v-bind="input.props"
    />

    <div
      v-else-if="input.type == 'color'"
      class="flex items-center gap-2 w-full"
    >
      <RInputColor
        v-model="state[input.name]"
        :disabled="input.disabled"
        @onChange="
          (color) => {
            isNotEmpty(input.onChange) ? input.onChange(color) : '';
          }
        "
        @onPicker="isNotEmpty(input.onPicker) ? input.onPicker() : ''"
      />
    </div>

    <RSwitch
      v-else-if="input.type == 'switch'"
      v-model="state[input.name]"
      :mode="input.mode"
      :loading="input.loading"
      :disabled="input.disabled"
      :readonly="input.readonly"
      @onChange="(v) => (isNotEmpty(input.onChange) ? input.onChange(v, state) : '')"
    />

    <div v-else-if="input.type == 'file'">
      <FileUpload v-model="state[input.name]" showIconDelete="test" />
    </div>
    
    <RInput
      v-else
      v-model="state[input.name]"
      :type="input.type"
      :placeholder="getPlaceholder()"
      :disabled="input.disabled"
      :size="input.size"
      :name="input.name"
      :ui="input.ui"
      :icon="input.icon"
      :autofocus="input.autofocus"
      :autofocusDelay="input.autofocusDelay"
      :loading="input.loading"
      :loadingIcon="input.loadingIcon"
      :leading="input.leading"
      :trailing="input.trailing"
      :leadingIcon="input.leadingIcon"
      :trailingIcon="input.trailingIcon"
      :autocomplete="input.autocomplete"
      full-width
      @onInput="
        (v) => (isNotEmpty(input.onInput) ? input.onInput(v, state) : '')
      "
      @onFocus="
        (v) => (isNotEmpty(input.onFocus) ? input.onFocus(v, state) : '')
      "
      @onBlur="(v) => (isNotEmpty(input.onBlur) ? input.onBlur(v, state) : '')"
      :min="input.min"
      :max="input.max"
      :ref="(elm) => setRefInput(elm, input.name)"
    >
      <template #leading v-if="isNotEmpty(input.slotLeading)">
        {{ input.slotLeading }}
      </template>
      <template #trailing v-if="isNotEmpty(input.slotTrailing)">
        {{ input.slotTrailing }}
      </template>
    </RInput>
  </div>
</template>

<script setup>
import FileUpload from '../files/FileUpload.vue'
import RRadios from '../checkRadio/RRadios.vue'
import RTooltip from '../RTooltip.vue'
import RViewInfo from '../RViewInfo.vue'
import RDateInputPicker from "../datetime/RDateInputPicker.vue";
import RTimePicker from "../datetime/RTimePicker.vue";
import RTimeInputPicker from "../datetime/RTimeInputPicker.vue";
import RInputTags from "../input/RInputTags.vue";
import RTab from "../RTab.vue";
const state = defineModel("state");
const props = defineProps(["input"]);
const input = computed(() => props.input);
const dateForm = "MMM dd,yyyy";
const timeForm = "hh:mm";
const dataUpdate = defineModel("dataUpdate");
const copyUpdateData = computed(() => copyWith(dataUpdate.value));
const refInput = ref({});

function setRefInput(elm, name) {
  if (isNotEmpty(elm)) refInput.value[name] = elm;
}
defineExpose({
  refInput: () => refInput,
});
setTimeout(() => {
  watch(
    copyUpdateData,
    (n, o) => {
      if (isNotEmpty(n) && input.value.type == "select") {
        let selectRef = refInput.value[input.value.name];
        let keySelect = isNotEmpty(input.value.pk)
          ? input.value.pk
          : input.value.name;
        if (isNotEmpty(selectRef)) {
          setTimeout(() => {
            selectRef.remoteSelect({
              pk: keySelect,
              [keySelect]: n[input.value.name],
            });
          }, 300);
        }
      }
    },
    { deep: true, immediate: true }
  );
}, 300);
// slot content from config: a plain string, or a function receiving the slot props / state
const slotText = (v, ...args) => (typeof v === "function" ? v(...args) : v);

const getPlaceholder = () => {
  if (isNotEmpty(input.value.placeholder)) {
    return input.value.placeholder;
  }

  switch (input.value.type) {
    case "select":
      return "Please select";
    case "number":
      return 0;
    case "phone":
      return "012345678";
    default:
      return "Please enter";
  }
};

function onSelected(v, input) {
  isNotEmpty(input.selected) ? input.selected(v) : "";
}
// ── NEW inputs: dateInput · timePicker · timeInput · tags · tabs ─────────────
const hook = (name, ...args) =>
  typeof input.value[name] === "function" ? input.value[name](...args) : undefined;

// clearForm() writes "" into every state key; tags must always receive an array
const asArray = (v) => (Array.isArray(v) ? v : []);

// Range pickers: flat server keys via `rangeKeys: { start: 'FromDate', end: 'ToDate' }`
// (keeps load + submit working with RFormBuilder untouched). Single → state[name].
const pickerModel = computed({
  get() {
    const i = input.value, s = state.value;
    return i.range && i.rangeKeys
      ? { start: s[i.rangeKeys.start] ?? null, end: s[i.rangeKeys.end] ?? null }
      : s[i.name];
  },
  set(v) {
    const i = input.value, s = state.value;
    if (i.range && i.rangeKeys) {
      s[i.rangeKeys.start] = v?.start ?? null;
      s[i.rangeKeys.end] = v?.end ?? null;
    } else s[i.name] = v;
  },
});

// RTab has no `disabled` prop, so disable per item
const tabItems = computed(() => {
  const list = input.value.items ?? input.value.options ?? [];
  return input.value.disabled ? list.map((t) => ({ ...t, disabled: true })) : list;
});

onMounted(() => {
// console.log('mounted >>>',input.value)
});
</script>

<style lang="scss" scoped>
.text-below-item {
  font-size: 11px;
  color: var(--color-w-b-3);
}

.custom-color-input {
  height: 38px;
  border: none;
  border-radius: 8px;
  background-color: #ffffff;
  cursor: pointer;
  padding: 5px;
  outline: 2px solid #ffffff;
}

:deep(.rdip--md) { --rdip-h: 38px; }
:deep(.rtp--md)  { --rtp-h: 38px; }
:deep(.rtip--md) { --rtip-h: 38px; }
</style>
