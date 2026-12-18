<template>
  <div :class="isNotEmpty(form.width) ? `w-[${form.width}]` : 'min-w-[300px]'">
    <RForm ref="refForm" id="formId" :schema="schema" :state="state" @onSubmit="onSubmitModal" @onError="onFormError"
      class="space-y-4">
      <div v-if="isNotEmpty(tabs)">
        <RTab :items="tabs.items" :ui="tabs.ui" :orientation="tabs.orientation" :defaultIndex="tabs.defaultIndex"
          @onChange="(v) => (isNotEmpty(tabs.onChange) ? tabs.onChange(v) : '')" ref="refTabs">
          <template #item="data">
            <div v-for="i in data.item.inputs">
              <RFormGroup v-if="typeof i === 'object' && !Array.isArray(i) && !i.hidden" :label="i.label"
                :name="i.name" class="w-full mb-2" :required="i.required">
                <RInputForm v-model:state="state" v-model:dataUpdate="dataUpdate" :input="i"
                  :ref="(elm) => setRefInput(elm, i.name)" />
              </RFormGroup>

              <div class="flex gap-2" v-if="typeof i === 'object' && Array.isArray(i)">
                <RFormGroup v-for="j in i" v-if="!j?.hidden" :label="j.label" :name="j.name" class="w-full mb-2"
                  :required="j.required">
                  <RInputForm v-model:state="state" v-model:dataUpdate="dataUpdate" :input="j"
                    :ref="(elm) => setRefInput(elm, j.name)" />
                </RFormGroup>
              </div>
            </div>
          </template>
        </RTab>
      </div>

      <div v-else v-for="i in inputs">
        <RFormGroup v-if="typeof i === 'object' && !Array.isArray(i) && !i.hidden" :label="i.label" :name="i.name"
          class="w-full" :required="i.required">
          <RInputForm v-model:state="state" v-model:dataUpdate="dataUpdate" :input="i"
            :ref="(elm) => setRefInput(elm, i.name)" />
        </RFormGroup>

        <div class="grid grid-cols-2 gap-2" v-if="typeof i === 'object' && Array.isArray(i)">
          <RFormGroup v-for="j in i" :label="j.label" :name="j.name" :class="['w-full', j?.hidden ? 'hidden' : '']"
            :required="j.required">
            <RInputForm v-model:state="state" v-model:dataUpdate="dataUpdate" :input="j"
              :ref="(elm) => setRefInput(elm, j.name)" />
          </RFormGroup>
        </div>
      </div>
    </RForm>

    <div class="flex items-center gap-[6px] mt-[20px] justify-end">
      <RBtn type="cancel" :label="$t('cancel')" size="s" variant="solid" @click="clearForm" :disabled="loading"
        v-if="conditionShowBtn(form.showCancel)" />
      <RBtn type="reset" :label="$t('reset')" size="s" variant="solid" v-if="conditionShowBtn(form.showReset)"
        @click="resetForm" :disabled="loading" />
      <RBtn v-if="conditionShowBtn(form.showSubmit)" :type="isUpdate ? 'save-update' : 'save'"
        :label="isUpdate ? $t('update') : $t('save')" size="s" variant="solid" @click="refForm.submit()"
        :loading="loading" />
    </div>
  </div>
</template>

<script setup>
import { isEqual, isPlainObject, omitBy, isUndefined } from "lodash-es";
import { defineComponent, h, markRaw,toRaw  } from "vue";
import { useI18n } from "vue-i18n";
import { z } from "zod";
const { t } = useI18n();
const toast = useToast();
const confirm = useConfirmStore();
const refForm = ref();
const dataUpdate = defineModel("data");
const emit = defineEmits([
  "onSubmitted",
  "onCancel",
  "onReset",
  "onLoading",
  "onError",
  "onSuccess",
  "onDirtyChange"
]);
const refInput = ref({});
const refTabs = ref();
function setRefInput(elm, name) {
  refInput.value[name] = elm?.refInput().value[name];
}

// const props = defineProps(['form', 'tabs', 'inputs'])

const props = defineProps({
  form: {
    type: Object,
    required: true,
    default: {
      api: {
        create: "",
        update: "",
      },
      showSubmit: false,
      showReset: false, // Button reset
      showCancel: false,
      width: 360, // width of Drawer
      showErrorMassage: false,
      showSuccessMessage: false,
      confirmUpdate: "",
    },
  },
  // true | false | { enabled, settleMs, dialog, type, title, message, description,
  //                  labelBtn, labelCancel, showChanges, hasCloseBtn, persistent, onDiscard, onKeep }
  confirmDiscard: { type: [Boolean, Object], default: true },

  tabs: {
    // items: [
    //   {
    //     label: "Label 1",
    //     inputs: [
    //       {
    //         type: "select",
    //         name: "CurrencyCode",
    //         label: "Currency",
    //         required: true,
    //         disabled: false, // disCurrency.value
    //         api: {
    //           url: "api/currency/list",
    //           method: "Post",
    //           filter: {
    //             Status: [],
    //             UserType: [],
    //           },
    //         },
    //         pk: "Id",
    //         isNotAllowRemoteSelect: false,
    //         templateLeading: {},
    //         templateOption: {},
    //         template: (d) => {
    //           return {
    //             avatar: d.ImagePath,
    //             subtitle: d.ShortName,
    //             title: tBy({ en: d.EnglishName, km: d.Name }),
    //           };
    //         },
    //         mapData: (v) => {
    //           const list = [];
    //           v.filter((v) => {
    //             if (!v.IsBase) {
    //               list.push({
    //                 ...{ ImagePath: getCurrencyFlag(v.ShortName) },
    //                 ...v,
    //               });
    //             }
    //           });
    //           v.data = list;
    //         },
    //         title: tBy({ en: "EnglishName", km: "Name" }),
    //       },
    //       {
    //         type: "date",
    //         name: "Date",
    //         label: "Date",
    //         value: new Date(),
    //         required: true,
    //       },
    //     ],
    //   },
    //   {
    //     label: "Label 2",
    //     inputs: [
    //       [
    //         {
    //           type: "number",
    //           name: "ExchangeRate",
    //           label: "Exchange Rate",
    //           disabled: false,
    //           required: true,
    //           onInput: (v) => "",
    //           trailingIcon: "ri-money-dollar-circle-line",
    //           placeholder: "0",
    //           min: 0,
    //           schema: z
    //             .any()
    //             .refine((val) => val > 0 && val != null && val !== "", {
    //               message: "Exchange Rate must be greater than 0.",
    //             }),
    //         },
    //         {
    //           type: "textarea",
    //           name: "Description",
    //           label: "Description",
    //           disabled: false,
    //           required: false,
    //         },
    //       ],
    //     ],
    //   },
    // ],
    // onChange: (v) => { },
    // defaultIndex: 1,
    // orientation: "",
    // ui: "",
  },

  inputs: {
    type: Array,
    required: true,
    default: () => [
      // {
      //   type: "email", //optional
      //   name: "email",
      //   label: "Email", // optional
      //   // placeholder: '', // optional
      //   disabled: false, // optional
      //   required: false, // optional
      //   schema: "", // optional
      //   value: "", // optional in case draw input value to update
      // },
      // {
      //   type: "text",
      //   name: "text",
      //   label: "Text",
      //   // placeholder: '',
      //   disabled: false,
      //   required: false,
      //   schema: z.string().min(7, "Must be less than 7 characters"),
      // },
      // [
      //   {
      //     type: "phone",
      //     name: "phone",
      //     label: "Phone",
      //     // placeholder: '',
      //     disabled: false,
      //     required: false,
      //     schema: z.string().min(7, "Must be less than 7 characters"),
      //   },
      //   {
      //     type: "groupCheckbox",
      //     name: "groupCheckbox",
      //     label: "Group Checkbox",
      //     disabled: false,
      //     required: false,
      //     ui: "",
      //     options: [
      //       { value: "first", label: "First" },
      //       { value: "second", label: "Second" },
      //     ],
      //     // schema: z.string().min(7, 'Must be less than 7 characters')
      //   },
      // ],
      // {
      //   type: "checkbox",
      //   name: "checkbox",
      //   label: "",
      //   placeholder: "Checkbox",
      //   disabled: false,
      //   required: false,
      //   // schema: z.string().min(7, 'Must be less than 7 characters')
      // },
      // {
      //   type: "select",
      //   name: "CurrencyCode",
      //   label: "Currency",
      //   required: true,
      //   api: {
      //     url: "api/currency/list",
      //     method: "Post",
      //   },
      //   pk: "Id",
      //   isNotAllowRemoteSelect: false,
      //   templateLeading: {},
      //   templateOption: {},
      // },
      // {
      //   type: "radio",
      //   name: "radio",
      //   label: "Radio",
      //   disabled: false,
      //   required: false,
      //   options: [
      //     {
      //       value: "p1",
      //       label: "Option 1",
      //     },
      //     {
      //       value: "p2",
      //       label: "Option 2",
      //     },
      //     {
      //       value: "p3",
      //       label: "Option 3",
      //     },
      //   ],
      //   // schema: z.string().min(7, 'Must be less than 7 characters')
      // },
    ],
  },
});

const isUpdate = computed(() =>
  props.form?.isClone
    ? false
    : props.form?.isUpdate === true ||
      (props.form?.isUpdate == null && isNotEmpty(dataUpdate.value))
);

const form = computed(() => props.form);
const inputs = computed(() => props.inputs);
const tabs = computed(() => props.tabs);
const loading = ref(false);
const flatInput = computed(() =>
  isNotEmpty(tabs.value?.items)
    ? tabs.value.items.flatMap((item) => item.inputs.flat())
    : inputs.value
);
let initialVal = mapInput(flatInput.value);

function mapInput(inputs) {
  return inputs.reduce((acc, i) => {
    Array.isArray(i)
      ? i.forEach((j) => {
        if (j.type == "time") {
          acc[j.name] = isEmpty(j.value)
            ? new Date()
            : ocStrTimeToDate(j.value);
        } else {
          acc[j.name] = j.value;
        }
      })
      : i.type == "time"
        ? (acc[i.name] = isEmpty(i.value) ? new Date() : ocStrTimeToDate(i.value))
        : (acc[i.name] = i.value);
    return acc;
  }, {});
}

let state = reactive(copyWith(initialVal));

const quietly = (fn) => (refForm.value?.quiet ? refForm.value.quiet(fn) : fn());

// watch(dataUpdate…)


// resetForm()
quietly(() => Object.assign(state, initialVal));

// clearForm()
quietly(() => {
  for (const key in state) if (Object.hasOwn(state, key)) state[key] = "";
});

/* ═══════════ Unsaved-changes guard ═══════════ */
const discardCfg = computed(() => {
  const v = props.confirmDiscard;
  const off = v === false || v === "false" || v === 0;
  const obj = isPlainObject(v) ? v : {};
  return { settleMs: 2000, ...obj, enabled: !off && obj.enabled !== false };
});

const inputMeta = computed(
  () => new Map(flatInput.value.flat().filter((i) => i?.name).map((i) => [i.name, i]))
);
const selectKeys = computed(() =>
  [...inputMeta.value.values()].filter((i) => i.type === "select").map((i) => i.name)
);

// ── normalise → lodash isEqual compares *meaning*, not object identity ──
const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const timeKey = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

function normalizeValue(val, meta) {
  if (val == null || val === false) return undefined;                  // blank ≡ undefined ≡ "" ≡ false
  if (typeof val === "string") {
    const s = val.trim();
    if (!s) return undefined;
    if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return s.slice(0, 10);          // ISO datetime → date
    if (/^\d{2}:\d{2}:\d{2}$/.test(s)) return s.slice(0, 5);           // HH:mm:ss → HH:mm
    return s;
  }
  if (typeof val === "number") return String(val);                     // 5 ≡ "5"
  if (val instanceof Date)
    return Number.isNaN(+val) ? undefined : meta?.type === "time" ? timeKey(val) : dayKey(val);
  if (meta?.type === "file") {                                         // never deep-compare file bytes
    const list = (Array.isArray(val) ? val : []).map(
      (f) => `${f.Name ?? f.name ?? ""}|${f.size ?? ""}|${f.Path ?? ""}`
    );
    return list.length ? list : undefined;
  }
  if (Array.isArray(val)) {
    const list = val.map((v) => normalizeValue(v, meta?.type === "select" ? meta : undefined)).filter((v) => v !== undefined);
    return list.length ? list : undefined;
  }
  if (typeof val === "object") {
    if (val.isDefault) return undefined;                               // RSelect "clear" marker
    if (meta?.type === "select") {
      const id = val[meta.pk ?? meta.name] ?? val.Id ?? val.id ?? val.value;
      if (id !== undefined) return normalizeValue(id);
    }
    const out = {};
    for (const k of Object.keys(val)) {
      const n = normalizeValue(val[k]);
      if (n !== undefined) out[k] = n;
    }
    return Object.keys(out).length ? out : undefined;
  }
  return val;
}

function toComparable(s) {
  const out = {};
  for (const k of Object.keys(s)) {
    const n = normalizeValue(s[k], inputMeta.value.get(k));
    if (n !== undefined) out[k] = n;
  }
  return out;
}

const current  = computed(() => toComparable(state));
const baseline = shallowRef({});
const settling = ref(false);
let settleTimer = null;

const isDirty = computed(() => !isEqual(current.value, baseline.value));
const changedKeys = computed(() => {
  const a = current.value, b = baseline.value;
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => !isEqual(a[k], b[k]));
});
const changedLabels = computed(() => {
  const metas = [...inputMeta.value.values()];
  const labelOf = (k) =>
    inputMeta.value.get(k)?.label ??
    metas.find((i) => i.rangeKeys && Object.values(i.rangeKeys).includes(k))?.label ??
    k;
  return [...new Set(changedKeys.value.map(labelOf))].filter(Boolean);
});

function markPristine() { baseline.value = current.value; }

// RSelect fills its value asynchronously (remoteSelect: 300ms + timers/network).
// During this short window ONLY select keys re-baseline; every other field is
// compared for real from the first millisecond.
function beginSettle() {
  clearTimeout(settleTimer);
  markPristine();
  settling.value = true;
  settleTimer = setTimeout(() => (settling.value = false), discardCfg.value.settleMs);
}
watch(current, (cur) => {
  if (!settling.value || !selectKeys.value.length) return;
  const next = { ...baseline.value };
  for (const k of selectKeys.value) cur[k] === undefined ? delete next[k] : (next[k] = cur[k]);
  baseline.value = next;
});
watch(isDirty, (v) => emit("onDirtyChange", v));
onBeforeUnmount(() => clearTimeout(settleTimer));

// ── dialog ──
const CHANGES_HEADING = { en: "Changed fields", km: "ផ្នែកដែលបានកែប្រែ" };
const DiscardChanges = markRaw(
  defineComponent({
    props: { items: { type: Array, default: () => [] }, max: { type: Number, default: 6 }, heading: String },
    setup(p) {
      return () =>
        p.items.length
          ? h("div", { class: "r-confirm__changes" }, [
              h("span", { class: "r-confirm__changes-title" }, p.heading),
              h("ul", { class: "r-confirm__chips" }, [
                ...p.items.slice(0, p.max).map((l) => h("li", { class: "r-confirm__chip" }, l)),
                p.items.length > p.max
                  ? h("li", { class: "r-confirm__chip is-more" }, `+${p.items.length - p.max}`)
                  : null,
              ]),
            ])
          : null;
    },
  })
);

function askWithConfirmStore(cfg, ctx) {
  return new Promise((resolve) => {
    const opener = import.meta.client ? document.activeElement : null;
    let settled = false;
    const done = (v) => {
      if (settled) return;
      settled = true;
      stop();
      if (!v) nextTick(() => opener?.focus?.());
      resolve(v);
    };
    // dialog closed by any other path (hide(), unmount…) = keep editing
    const stop = watch(() => confirm.data, (d) => { if (!d) done(false); });

    confirm.show(
      omitBy(
        {
          type: cfg.type ?? "discard",
          title: cfg.title,
          message: cfg.message,
          labelBtn: cfg.labelBtn,
          labelCancel: cfg.labelCancel,
          hasCloseBtn: cfg.hasCloseBtn,
          persistent: cfg.persistent,
          description: cfg.description,
          ...(cfg.description === undefined && cfg.showChanges !== false && ctx.labels.length
            ? { descriptionComponent: DiscardChanges,
                descriptionProps: { items: ctx.labels, heading: tBy(CHANGES_HEADING) } }
            : {}),
          onConfirm: () => done(true),
          onCancel: () => done(false),
        },
        isUndefined
      )
    );
  });
}

let pendingAsk = null;
async function confirmLeave() {
  const cfg = discardCfg.value;
  if (!cfg.enabled || loading.value || !isDirty.value) return true;
  if (pendingAsk) return pendingAsk;                       // X + overlay + double-click → one dialog
  const ctx = { changes: [...changedKeys.value], labels: [...changedLabels.value] };
  pendingAsk = (async () => {
    try {
      const ok = typeof cfg.dialog === "function"
        ? !!(await cfg.dialog(ctx))                        // bring-your-own dialog
        : await askWithConfirmStore(cfg, ctx);             // default: RConfirm + confirm store
      ok ? await cfg.onDiscard?.(ctx) : await cfg.onKeep?.(ctx);
      return ok;
    } finally {
      pendingAsk = null;
    }
  })();
  return pendingAsk;
}

async function requestCancel() {
  if (await confirmLeave()) clearForm();
}
function discardChanges() { resetForm(); }

watch(
  dataUpdate,
  (n, o) => {
    if (isEmpty(n)) return;
    let newObj = {};
    for (const key in n) {
      if (n.hasOwnProperty(key)) {
        let inp = inputs.value.find((v) => v.name == key);
        let checkSelect = isNotEmpty(inp) ? inp.type == "select" : false;
        let checkDate = isNotEmpty(inp) ? inp.type == "date" : false;
        // dataUpdate watcher: server strings → Date so submit formats them like `date`
        let _checkDate = isNotEmpty(inp) ? ["date", "dateInput"].includes(inp.type) : false;
        let checkTime = isNotEmpty(inp) ? inp.type == "time" : false;
        let val = n[key];
        if (!checkSelect) newObj[key] = val;
        if (checkDate) newObj[key] = new Date(val);
        if (checkTime) newObj[key] = ocStrTimeToDate(val);
      }
    }
    initialVal = copyWith(newObj);
    Object.assign(state, newObj);
    // inside watch(dataUpdate…) callback, after `Object.assign(state, newObj);`
    quietly(() => Object.assign(state, newObj));
    beginSettle();
  },
  { deep: true, immediate: true }
);

const schemaObj = mapInputSchema(
  isNotEmpty(tabs.value?.items)
    ? tabs.value.items.flatMap((item) => item.inputs.flat())
    : inputs.value
);

// raw schema, even if the parent handed us a reactive input config
const _pickSchema = (i) =>
  isNotEmpty(toRaw(i).schema) ? toRaw(toRaw(i).schema) : defaultSchema(i.type, i.label);
// was: const pickSchema = (i) => ...
function pickSchema(i) {
  const raw = toRaw(i);
  return isNotEmpty(raw.schema) ? toRaw(raw.schema) : defaultSchema(i.type, i.label);
}
function mapInputSchema(input) {
  return input.reduce((acc, i) => {
    Array.isArray(i)
      ? i
          .filter((v) => v.required || isNotEmpty(toRaw(v).schema))
          .forEach((j) => { acc[j.name] = pickSchema(j); })
      : i.required || isNotEmpty(toRaw(i).schema)
        ? (acc[i.name] = pickSchema(i))
        : "";
    return acc;
  }, {});
}

function _mapInputSchema(input) {
  return input.reduce((acc, i) => {
    Array.isArray(i)
      ? i
        .filter((v) => v.required || isNotEmpty(v.schema))
        .forEach((j) => {
          acc[j.name] = isNotEmpty(j.schema)
            ? j.schema
            : defaultSchema(j.type, j.label);
        })
      : i.required || isNotEmpty(i.schema)
        ? (acc[i.name] = isNotEmpty(i.schema)
          ? i.schema
          : defaultSchema(i.type, i.label))
        : "";
    return acc;
  }, {});
}

function defaultSchema(type, label) {
  const msg = `This field is required`;
  return (
    {
      text: z.string({ required_error: msg }).trim().min(1, msg),
      email: z
        .string({})
        .optional()
        .refine(
          (value) => !value || z.string().email().safeParse(value).success,
          {
            message: "Invalid email",
          }
        ),
      number: z.any().refine((val) => val != null && val !== "" && val > 0, {
        message: `${label} must be more than 0`,
      }),
      phone: z
        .string({ required_error: msg })
        .min(1, msg)
        .refine(
          (phone1) => {
            const khmerPhoneRegex = /^(0\d{8,9}|\+855\d{8,9})$/;
            return khmerPhoneRegex.test(phone1);
          },
          { message: "Invalid phone number format" }
        ),
      website: z
        .string({})
        .optional()
        .refine(
          (value) => {
            if (!value) return true;
            const urlRegex = /^(https?:\/\/)?([\w-]+\.)+[\w-]{2,}(\/[\w-]*)*$/i;
            return urlRegex.test(value);
          },
          {
            message: "Invalid website URL",
          }
        ),

      checkbox: z.boolean({ required_error: msg }),

      radio: z.string().min(1, msg),

      date: z
        .date({ required_error: msg })
        .refine((val) => !isNaN(val), { message: "Invalid date" }),
      // defaultSchema(): next to `date:`
        dateInput:  z.date({ required_error: msg, invalid_type_error: msg }),
        timePicker: z.string({ required_error: msg }).min(1, msg),
        timeInput:  z.string({ required_error: msg }).min(1, msg),
        tags:       z.array(z.any()).min(1, msg),
      // time: z
      //   .date({ required_error: msg })
      //   .refine((val) => !isNaN(val), { message: "Invalid time" }),

      color: z.string().regex(/^#([0-9A-Fa-f]{3}){1,2}$/, {
        message: "Invalid hex color format",
      }),
    }[type] ||
    z.any().refine((val) => val != null && val !== "", { message: msg })
  );
}
const schema = z.object(schemaObj);

function resolveApiConfig(config) {
  return typeof config === "object"
    ? {
      url: config.url,
      method: isNotEmpty(config.method) ? config.method : "POST",
    }
    : { url: config, method: "POST" };
}

async function _onSubmitModal() {
  if (isEmpty(form.value.api?.create) && isEmpty(form.value.api?.update)) {
    emit("onSubmitted", stateToServer(state));
    clearForm();
    return;
  }

  
  const url = form.value.api;
  for (const [name, cfg] of Object.entries(url)) {
    const u = cfg !== null && typeof cfg === "object" ? cfg.url : cfg;
    if (u === undefined || u === null || /(^|\/)(undefined|null)(\/|\?|$)/.test(u)) {
      toast.add({ color: "red", title: `api.${name}.url is ${u}` });
      return;
    }
  }
  const { url: apiCreate, method: methodCreate } = resolveApiConfig(url.create);
  const { url: apiUpdate, method: methodUpdate } = resolveApiConfig(url.update);
  const { url: apiClone, method: methodClone } = resolveApiConfig(url.clone);
  const useClone = form.value.isClone === true && isNotEmpty(url.clone);
  loading.value = true;
  emit("onLoading", true);
  try {
    if (isUpdate.value) {
      emit("onSubmitted", state);
      if (isNotEmpty(form.value.isClone) && form.value.isClone) {
        const { data, error } = await useHttp(apiClone, {
          method: methodClone,
          data: stateToServer(state),
        });
        if (error.value) {
          throw error.value;
        }

        if (data.value) {
          handleSuccess(data.value);
        }
      } else {
        confirm.show({
          type: "update",
          message: isNotEmpty(form.value.confirmUpdate)
            ? form.value.confirmUpdate
            : t("do_you_want_to_update"),
          onConfirm: async () => {
            const { data, error } = await useHttp(
              isUpdate.value ? apiUpdate : apiCreate,
              {
                method: isUpdate.value ? methodUpdate : methodCreate,
                data: stateToServer(state),
              }
            );
            if (error.value) {
              throw error.value;
            }

            if (data.value) {
              handleSuccess(data.value);
            }
          },
        });
      }
    } else {
      emit("onSubmitted", state);
      const { data, error } = await useHttp(
        // isUpdate.value ? apiUpdate : apiCreate,
        useClone ? apiClone : apiCreate,
        {
          method: isUpdate.value ? methodUpdate : methodCreate,
          // method: useClone ? methodClone : methodCreate,
          data: stateToServer(state),
        }
      );
      if (error.value) {
        throw error.value;
      }

      if (data.value) {
        handleSuccess(data.value);
      }
    }
  } catch (err) {
    handleError(err);
  } finally {
    loading.value = false;
    emit("onLoading", false);
  }
}
async function onSubmitModal() {
  const apiCfg = form.value.api ?? {};
  for (const [name, cfg] of Object.entries(apiCfg)) {
    const u = cfg !== null && typeof cfg === "object" ? cfg.url : cfg;
    if (u === undefined || u === null || /(^|\/)(undefined|null)(\/|\?|$)/.test(u)) {
      toast.add({ color: "red", title: `api.${name}.url is ${u}` });
      return;
    }
  }

  // no endpoints at all → hand the payload to the parent
  if (isEmpty(apiCfg.create) && isEmpty(apiCfg.update) && isEmpty(apiCfg.clone)) {
    emit("onSubmitted", stateToServer(state));
    clearForm();
    return;
  }

  const create = resolveApiConfig(apiCfg.create);
  const update = resolveApiConfig(apiCfg.update);
  const clone = resolveApiConfig(apiCfg.clone);
  const cloning = form.value.isClone === true;
  // isUpdate is already false while cloning; clone falls back to create if no clone endpoint is set
  const target = isUpdate.value ? update : cloning && isNotEmpty(apiCfg.clone) ? clone : create;

  async function send() {
    console.log("Send---------------------")
    const payload = stateToServer(state);
    // never send the source row's id when cloning (override with form.cloneOmit)
    if (cloning) (form.value.cloneOmit ?? ["Id"]).forEach((k) => delete payload[k]);

    // console.log("[RFormBuilder] request", {            // remove once verified
    //   mode: isUpdate.value ? "update" : cloning ? "clone" : "create",
    //   url: target.url, method: target.method, payload,
    // });

    const { data, error } = await useHttp(target.url, { method: target.method, data: payload });
    if (error.value) throw error.value;
    else handleSuccess(data.value); // success = no error; an empty body is still a success
  }

  loading.value = true;
  emit("onLoading", true);
  try {
    emit("onSubmitted", state);
    if (isUpdate.value) {
      confirm.show({
        type: "update",
        message: isNotEmpty(form.value.confirmUpdate)
          ? form.value.confirmUpdate
          : t("do_you_want_to_update"),
        onConfirm: send,
      });
    } else {
      await send();
    }
  } catch (err) {
    handleError(err);
  } finally {
    loading.value = false;
    emit("onLoading", false);
  }
}
function _handleError(error) {
  // if (form.value.showErrorMassage) {
  // }
  toast.add({
    color: "red",
    title: `${error.Message}`,
  });
  emit("onError", error);
}
function handleError(error) {
  toast.add({
    color: "red",
    title: error?.Message ?? error?.data?.Message ?? error?.message ?? "Request failed",
    description: error?.Details?.Message ?? ''
  });
  emit("onError", error);
}
function handleSuccess(data) {
  if (form.value.showSuccessMessage) {
    toast.add({
      color: "green",
      title: "Successfully",
    });
  }
  clearForm();
  emit("onSuccess", data);
}

function onFormError(v) {
  const error = v.errors[0];
  findTabIndex(error.path);
}

function findTabIndex(name) {
  if (isEmpty(tabs.value)) return;
  tabs.value.items.forEach((v, i) => {
    const hasElements = v.inputs.some((input) => input.name === name);
    if (hasElements) {
      refTabs.value.jumpTo(i);
    }
  });
}

function _stateToServer(s) {
  const state = copyWith(s);

  flatInput.value.forEach((v) => {
    console.log(v.type)
    if (v.type == "time") {
      console.log(v.name, state[v.name])
      state[v.name] = ocdate(state[v.name]).format("HH:mm:ss"); // format HH:MM is wrong format because it is 24 hours (00:04) : 04 is never change H:mm:ss is sent to server with 17:33:00 is correct//Change by RTY
    }
  });

  let newState = {};
  for (const key in state) {
    if (state.hasOwnProperty(key)) {
      let val = state[key];

      /// type array
      if (Array.isArray(val)) {
        // newState[key] = val.map((v) => (typeof v == "object" ? v[key] : v));
        newState[key] = val.map((v) => (typeof v == "object" ? v[filterInput(key)?.pk ?? key] : v));
      }

      // type Date
      else if (isValidDate(val)) {
        val = new Date(val);
        newState[key] = ocdate(val).format("MM-dd-yyyy");
      }


      // stateToServer(): first line inside `else if (typeof val === "object" && !Array.isArray(val)) {`
      if (val === null) { newState[key] = null; continue; }   // cleared pickers must reach the server

      /// type obj
      else if (typeof val === "object" && !Array.isArray(val)) {
        const checkKey = filterInput(key);

        if (isNotEmpty(checkKey) && isNotEmpty(val))
          isNotEmpty(checkKey.pk)
            ? (newState[key] = val[checkKey.pk])
            : (newState[key] = val[key]);
      }

      /// default
      else {
        newState[key] = val;
      }
    }
  }
  return newState;
}
function stateToServer(s) {
  const state = copyWith(s);

  flatInput.value.forEach((v) => {
    console.log(v.type)
    if (v.type == "time") {
      console.log(v.name, state[v.name])
      state[v.name] = ocdate(state[v.name]).format("HH:mm:ss"); // format HH:MM is wrong format because it is 24 hours (00:04) : 04 is never change H:mm:ss is sent to server with 17:33:00 is correct//Change by RTY
    }
  });

  let newState = {};
  for (const key in state) {
    if (!Object.prototype.hasOwnProperty.call(state, key)) continue;
    const val = state[key];

    if (val === null) {                                   // cleared pickers must reach the server
      newState[key] = null;
    } else if (Array.isArray(val)) {
      newState[key] = val.map((v) =>
        v && typeof v === "object" ? v[filterInput(key)?.pk ?? key] : v
      );
    } else if (isValidDate(val)) {                        // Date
      newState[key] = ocdate(new Date(val)).format("MM-dd-yyyy");
    } else if (typeof val === "object") {                 // select object
      const checkKey = filterInput(key);
      if (isNotEmpty(checkKey) && isNotEmpty(val))
        newState[key] = isNotEmpty(checkKey.pk) ? val[checkKey.pk] : val[key];
    } else {
      newState[key] = val;
    }
  }
  return newState;
}
function filterInput(key) {
  let res;
  for (const i of inputs.value) {
    if (Array.isArray(i)) {
      const result = i.filter((v) => v.name === key);
      if (isNotEmpty(result)) {
        res = result[0];
        break;
      }
    } else {
      if (i.name === key) {
        res = i;
        break;
      }
    }
  }
  return res;
}

function isValidDate(value) {
  return typeof value === "object" && !isNaN(Date.parse(value));
}

function _resetForm() {
  Object.assign(state, initialVal);
  refForm.value.clearValidate();
  if (isNotEmpty(tabs.value))
    refTabs.value.jumpTo(isNotEmpty(tabs.defaultIndex) ? tabs.defaultIndex : 0);
}
// resetForm(): fix `tabs.defaultIndex` (tabs is a computed here) and re-baseline
function resetForm() {
  Object.assign(state, initialVal);
  refForm.value.clearValidate();
  if (isNotEmpty(tabs.value))
    refTabs.value.jumpTo(isNotEmpty(tabs.value.defaultIndex) ? tabs.value.defaultIndex : 0);
  quietly(() => Object.assign(state, initialVal));
  markPristine();
}
function clearForm() {
  for (const key in state) {
    if (state.hasOwnProperty(key)) {
      state[key] = "";
    }
  }
  dataUpdate.value = {};
  refForm.value.clearValidate();
  emit("onCancel", true);
  // clearForm(): add as the last line of the function body, after refForm.value.clearValidate()
  quietly(() => {
    for (const key in state) if (Object.hasOwn(state, key)) state[key] = "";
  });
  markPristine();
}

function conditionShowBtn(v) {
  return v === undefined || v === null || v === "" ? true : v;
}

mounted(() => { });
onUnmounted(() => {
  dataUpdate.value = {};
});

defineExpose({
  onsubmit: () => refForm.value.submit(),
  clearForm,
  resetForm,
  refInput: () => refInput.value,
  jumpTo: (v) => refTabs.value.jumpTo(v),
  disabledTab: (i, disabled) => refTabs.value.disabled(i, disabled),
  isDirty, changedFields: () => changedLabels.value,
  confirmLeave, requestCancel, discardChanges, markPristine,
});
</script>

<style lang="scss" scoped></style>




<!-- Notes
6. Gotchas
Clearing a picker sends nothing without the val === null patch above. The object branch of stateToServer drops nulls, so clearing a date on update leaves the old value on the server. Alternatively set clearable: false for those fields.
Don't set required on a range input without schema: z.any(). The builder would apply z.date() to state[name], which is undefined with rangeKeys, so submit is blocked forever. The picker's own required handling (see :required in the template) shows its message after the field is touched. It doesn't gate submit, so call refInput[name].validate() before submitting if you need that.
resetForm() won't reset rangeKeys in create mode. initialVal is built from input names only. In edit mode it works, because dataUpdate seeds those keys.
Pickers don't turn red on zod errors. They don't read the UFormField context. Nuxt UI's useFormField() could fix that inside the pickers, but I haven't verified it against your exact 4.x version.
Tag suggestions aren't teleported. They're position: absolute, so inside the scrolling drawer body a tags field near the bottom can get clipped.
Server time format. timePicker and timeInput send "HH:mm", while the existing time type sends "HH:mm:ss". Confirm the API accepts both. I defaulted to a 24-hour cycle to match your current time branch, which forces is24hr. 
-->