<!--
  pages/demo/form-builder-drawer.vue
  ─────────────────────────────────────────────────────────────────────────────
  RFormBuilderDrawer — every usage case in one page.
  One <RFormBuilderDrawer> instance is driven by the scenario you click; the
  right-hand log prints every event it emits.

  CHEAT SHEET (the same thing the scenarios below do, in template form)
  ─────────────────────────────────────────────────────────────────────────────
  1) Create, no API   → emits onSubmitted(serverPayload) and closes itself
     <RFormBuilderDrawer v-model:show="open" :inputs="inputs"
                         :form="{ width: 520 }" @onSubmitted="save" />

  2) Update           → pass the row in v-model:data (keys = input names)
     <RFormBuilderDrawer v-model:show="open" v-model:data="row" :inputs="inputs" />

  3) Clone            → same as update + :is-clone, footer button becomes "Clone"
     <RFormBuilderDrawer v-model:show="open" v-model:data="row" :is-clone="true"
                         :inputs="inputs" :form="{ api: { clone: 'api/x/create' } }" />

  4) API mode         → form.api.{create,update,clone}: 'url' | { url, method }
     :form="{ api: { create: 'api/x/create', update: { url: 'api/x/update', method: 'PUT' } },
              confirmUpdate: 'Save changes?', showSuccessMessage: true }"
     events: onSubmitted → onLoading(true) → onSuccess | onError → onLoading(false)

  5) Tabs             → :tabs="{ items: [{ label, inputs }], defaultIndex, onChange }"
  6) Unsaved guard    → :confirm-discard="true | false | { …options }"
                        (default true; needs the guard patch from the previous step)

  NOTES THAT BITE
  • RFormBuilder reads `inputs` ONCE (initial state + zod schema). Change the
    inputs → remount it. This page does that with :key.
  • RFormBuilder's onUnmounted wipes v-model:data, so we set `row` AFTER the old
    instance is gone (see openScenario).
  • Drawer width = form.width, snapped to 320 / 420 / 520 / 640 / 760 / 920.
    (`width` is not a declared drawer prop, so :width="…" does nothing.)
  • Row layouts: an array inside `inputs` renders as a 2-column grid; inside
    `tabs` it renders as a flex row.
-->
<template>
  <div class="fbd">
    <header class="fbd__head">
      <div>
        <h1>Form Builder Drawer</h1>
        <p>
          Every way to drive <code>RFormBuilderDrawer</code>. Pick a scenario, use the form,
          and watch the events it emits.
        </p>
      </div>
      <span v-if="open" class="fbd__state" :class="{ 'is-dirty': dirty }">
        {{ dirty ? "Unsaved changes" : "No changes" }}
      </span>
    </header>

    <div class="fbd__layout">
      <main class="fbd__groups">
        <section v-for="g in groups" :key="g.id" class="fbd__group">
          <h2>{{ g.title }}</h2>
          <p class="fbd__group-desc">{{ g.desc }}</p>

          <div class="fbd__cards">
            <button
              v-for="s in g.items"
              :key="s.id"
              type="button"
              class="fbd__card"
              @click="openScenario(s)"
            >
              <span class="fbd__card-title">{{ s.title }}</span>
              <span class="fbd__card-desc">{{ s.desc }}</span>
              <span class="fbd__tags">
                <span v-for="t in s.tags" :key="t" class="fbd__tag">{{ t }}</span>
                <span v-if="s.needs" class="fbd__tag is-needs">needs {{ s.needs }}</span>
              </span>
            </button>
          </div>
        </section>
      </main>

      <aside class="fbd__log" aria-label="Event log">
        <div class="fbd__log-head">
          <h2>Event log</h2>
          <button type="button" class="fbd__link" :disabled="!log.length" @click="log = []">
            Clear
          </button>
        </div>

        <p v-if="!log.length" class="fbd__log-empty">
          Nothing yet. Open a scenario, then save, cancel or reset.
        </p>

        <ul v-else class="fbd__log-list">
          <li v-for="e in log" :key="e.id">
            <details :open="false">
              <summary>
                <span class="fbd__chip" :class="tone(e.name)">{{ e.name }}</span>
                <time>{{ e.t }}</time>
              </summary>
              <pre v-if="e.body">{{ e.body }}</pre>
            </details>
          </li>
        </ul>
      </aside>
    </div>

    <!-- The one drawer. `:key` remounts it per open so inputs/schema/guard start clean. -->
    <RFormBuilderDrawer
       v-if="active"
        ref="drawerRef"
        v-model:show="open"
        v-model:data="row"
        v-bind="active.drawer"
        :inputs="active.inputsList"
        :tabs="active.tabsCfg"
      @onSubmitted="(v) => push('onSubmitted', v)"
      @onSuccess="(v) => push('onSuccess', v)"
      @onCancel="(v) => push('onCancel', v)"
      @onReset="(v) => push('onReset', v)"
      @onLoading="(v) => push('onLoading', v)"
      @onError="(v) => push('onError', v)"
      @onDirtyChange="onDirtyChange"
    />
  </div>
</template>

<script setup>
import { z } from "zod";

const confirm = useConfirmStore();

/* ───────────────────────────── page state ───────────────────────────── */
const drawerRef = ref();
const open = ref(false);
const row = ref({}); // v-model:data
const dirty = ref(false);
const active = ref(null);
const log = ref([]);
let seq = 0;
let openCount = 0;

const safe = (v) => {
  try {
    return JSON.stringify(v, (k, x) => (typeof x === "function" ? "[fn]" : x), 2);
  } catch {
    return String(v);
  }
};
function push(name, payload) {
  log.value.unshift({
    id: ++seq,
    t: new Date().toLocaleTimeString("en-GB"),
    name,
    body: payload === undefined ? "" : safe(payload),
  });
  log.value.length = Math.min(log.value.length, 60);
}
function onDirtyChange(v) {
  dirty.value = v;
  push("onDirtyChange", v);
}
const tone = (name) =>
  name === "onSuccess" ? "is-ok"
  : name === "onError" ? "is-err"
  : name === "onSubmitted" ? "is-accent"
  : name === "onDirtyChange" || name.startsWith("guard.") ? "is-warn"
  : "";

watch(open, (v) => {
  if (!v) dirty.value = false;
});

async function _openScenario(s) {
  active.value = {
    ...s,
    key: `${s.id}-${++openCount}`,
    inputsList: s.inputs(),
    tabsCfg: s.tabs?.(),
  };
  row.value = {};
  await nextTick(); // previous instance unmounts → its onUnmounted wipes `data`
  row.value = s.data ? s.data() : {}; // …so set the row AFTER that
  await nextTick();
  open.value = true;
  push("open", s.title);
  if (s.afterOpen) setTimeout(() => s.afterOpen(drawerRef.value), 500);
}

async function openScenario(s) {
  active.value = null                       // tear down any previous instance first
  await nextTick()                          // its onUnmounted writes {} into `row`
  row.value = s.data ? s.data() : {}        // …so set the real row after that
  dirty.value = false
  active.value = {
    ...s,
    inputsList: s.inputs(),
    tabsCfg: s.tabs?.(),
  }                                         // mount a fresh builder
  await nextTick()
  open.value = true
  push("open", s.title)
  if (s.afterOpen) setTimeout(() => s.afterOpen(drawerRef.value), 500)
}

// unmount after the slide-out finishes, never while it is animating
watch(open, (v) => {
  if (v) return
  dirty.value = false
  setTimeout(() => { if (!open.value) active.value = null }, 400)
})

/* ───────────────────────────── shared fixtures ───────────────────────────── */
const GENDER = {
  data: [
    { Id: 1, Name: "ប្រុស", EnglishName: "Male" },
    { Id: 2, Name: "ស្រី", EnglishName: "Female" },
    { Id: 3, Name: "ផ្សេងៗ", EnglishName: "Other" },
  ],
  keySearch: ["Name", "EnglishName"],
};
const DEPARTMENT_API = {
  url: "api/department/list", // ← your endpoint
  method: "Post",
  filter: { Status: [1] },
};

// Fresh objects on every open (builder keeps references; `new Date()` must not go stale).
const profileInputs = () => [
  { type: "text", name: "Name", label: "Full name", required: true, placeholder: "e.g. Sophea Chan" },
  {
    type: "email", name: "Email", label: "Email", required: true,
    schema: z.string().min(1, "Email is required").email("Invalid email"),
  },
  { type: "phone", name: "Phone", label: "Phone", required: true },
  { type: "select", name: "Gender", label: "Gender", required: true, pk: "Id", options: GENDER },
  { type: "date", name: "BirthDate", label: "Birth date", required: true },
  { type: "textarea", name: "Notes", label: "Notes", rows: 3, autoResize: true },
];
const profileRow = () => ({
  Name: "Sophea Chan",
  Email: "sophea@example.com",
  Phone: "012345678",
  Gender: 2, // select: id only, RInputForm resolves the option
  BirthDate: "1998-04-12",
  Notes: "Prefers morning shifts.",
});

const rowInputs = () => [
  [
    { type: "text", name: "FirstName", label: "First name", required: true },
    { type: "text", name: "LastName", label: "Last name", required: true },
  ],
  { type: "email", name: "Email", label: "Email", required: true, schema: z.string().min(1, "Required").email("Invalid email") },
  [
    { type: "phone", name: "Phone", label: "Phone", required: true },
    { type: "select", name: "Gender", label: "Gender", pk: "Id", options: GENDER },
  ],
  [
    { type: "date", name: "BirthDate", label: "Birth date" },
    { type: "date", name: "JoinDate", label: "Join date", value: new Date() },
  ],
  { type: "textarea", name: "Address", label: "Address", rows: 2 },
];

const lock = (list) =>
  list.map((i) => (Array.isArray(i) ? lock(i) : { ...i, disabled: true, required: false }));

const base = (extra = {}, form = {}) => ({ form: { width: 520, ...form }, ...extra });

/* ───────────────────────────── scenarios ───────────────────────────── */
const groups = [
  {
    id: "modes",
    title: "Create, update and clone",
    desc: "The drawer decides its mode from v-model:data and :is-clone. Title and footer button follow.",
    items: [
      {
        id: "create",
        title: "Create (no API)",
        desc: "Without form.api the drawer emits onSubmitted with the server-ready payload and closes itself.",
        tags: ["create", "onSubmitted", "title · description · icon"],
        inputs: profileInputs,
        drawer: base({
          icon: "ri-user-add-line",
          title: "New employee",
          description: "Fill in the basics. Required fields are marked.",
        }, { width: 420 }),
      },
      {
        id: "update",
        title: "Update (prefilled)",
        desc: "Pass the row in v-model:data. Dates and times are converted, selects resolve their option from the id.",
        tags: ["update", "v-model:data"],
        inputs: profileInputs,
        data: profileRow,
        drawer: base({ icon: "ri-edit-line" }, { width: 420 }),
      },
      {
        id: "clone",
        title: "Clone (API)",
        desc: "isClone turns update into create-from-row: footer says Clone and it posts to api.clone.",
        tags: ["clone", "api.clone", "is-clone"],
        inputs: profileInputs,
        data: profileRow,
        drawer: base(
          { isClone: true, icon: "ri-file-copy-line" },
          { width: 420, api: { clone: "api/demo/employee/create" } } // ← your endpoint
        ),
      },
      {
        id: "api-create",
        title: "Create via API",
        desc: "onSubmitted fires first, then onLoading(true), request, then onSuccess (drawer closes) or onError (toast).",
        tags: ["api.create", "onLoading", "onSuccess", "onError"],
        inputs: profileInputs,
        drawer: base({}, {
          width: 420,
          showSuccessMessage: true,
          api: { create: "api/demo/employee/create" }, // ← your endpoint
        }),
      },
      {
        id: "api-update",
        title: "Update via API (with confirm)",
        desc: "Updates ask for confirmation first. Text comes from form.confirmUpdate, default is the translated do_you_want_to_update.",
        tags: ["api.update", "method: PUT", "confirmUpdate"],
        inputs: profileInputs,
        data: profileRow,
        drawer: base({}, {
          width: 420,
          confirmUpdate: "Save changes to this employee?",
          showSuccessMessage: true,
          api: {
            create: "api/demo/employee/create",
            update: { url: "api/demo/employee/update", method: "PUT" }, // ← your endpoint
          },
        }),
      },
    ],
  },

  {
    id: "layouts",
    title: "Layouts",
    desc: "Rows, tabs, width and footer variations.",
    items: [
      {
        id: "rows",
        title: "Row layout",
        desc: "An array inside inputs renders as a two-column row.",
        tags: ["[ a, b ]", "grid-cols-2"],
        inputs: rowInputs,
        drawer: base({ icon: "ri-layout-column-line" }, { width: 520 }),
      },
      {
        id: "wide",
        title: "Wide drawer",
        desc: "form.width snaps to the nearest class: 320, 420, 520, 640, 760 or 920.",
        tags: ["form.width: 760"],
        inputs: rowInputs,
        drawer: base({}, { width: 760 }),
      },
      {
        id: "tabs",
        title: "Tabs",
        desc: "Save with empty fields: the drawer jumps to the first tab that has an error (flat inputs only).",
        tags: ["tabs.items", "defaultIndex", "onChange", "jump on error"],
        inputs: () => [],
        tabs: () => ({
          defaultIndex: 0,
          onChange: (i) => push("tabs.onChange", i),
          items: [
            {
              label: "General",
              inputs: [
                { type: "text", name: "Name", label: "Name" },
                [
                  { type: "select", name: "Gender", label: "Gender", pk: "Id", options: GENDER },
                  { type: "date", name: "BirthDate", label: "Birth date" },
                ],
              ],
            },
            {
              label: "Contact",
              inputs: [
                [
                  { type: "phone", name: "Phone", label: "Phone" },
                  { type: "email", name: "Email", label: "Email" },
                ],
                { type: "textarea", name: "Address", label: "Address", rows: 3 },
              ],
            },
            {
              label: "Settings",
              inputs: [
                { type: "text", name: "EmployeeCode", label: "Employee code", required: true },
                {
                  type: "groupCheckbox", name: "Days", label: "Working days", columns: 4,
                  options: [
                    { value: "mon", label: "Mon" }, { value: "tue", label: "Tue" },
                    { value: "wed", label: "Wed" }, { value: "thu", label: "Thu" },
                    { value: "fri", label: "Fri" }, { value: "sat", label: "Sat" },
                  ],
                  value: ["mon", "tue", "wed", "thu", "fri"],
                },
              ],
            },
          ],
        }),
        drawer: base({ icon: "ri-folders-line" }, { width: 520 }),
      },
      {
        id: "tabs-control",
        title: "Tabs, controlled from outside",
        desc: "After opening, the page calls the exposed jumpTo(1) and disabledTab(2, true) on the drawer ref.",
        tags: ["ref.jumpTo", "ref.disabledTab"],
        inputs: () => [],
        tabs: () => ({
          items: [
            { label: "Profile", inputs: [{ type: "text", name: "Name", label: "Name" }] },
            { label: "Billing", inputs: [{ type: "text", name: "Company", label: "Company" }] },
            { label: "Locked", inputs: [{ type: "text", name: "Secret", label: "Secret" }] },
          ],
        }),
        afterOpen: (d) => {
          try {
            d.jumpTo(1);
            d.disabledTab(2, true);
            push("ref.jumpTo / disabledTab", "jumpTo(1), disabledTab(2, true)");
          } catch (e) {
            push("ref error", String(e));
          }
        },
        drawer: base({}, { width: 420 }),
      },
      {
        id: "footer",
        title: "Footer: Save only",
        desc: "showReset and showCancel hide their buttons (all three default to visible). showSubmit hides Save.",
        tags: ["showReset: false", "showCancel: false"],
        inputs: profileInputs,
        drawer: base({}, { width: 420, showReset: false, showCancel: false }),
      },
      {
        id: "readonly",
        title: "Read-only view",
        desc: "disabledUpdate disables Cancel and Save, inputs are disabled, and showSubmit hides Save. Close with X.",
        tags: ["disabledUpdate", "disabled inputs", "showSubmit: false"],
        inputs: () => lock(profileInputs()),
        data: profileRow,
        drawer: base(
          { disabledUpdate: true, title: "Employee details", icon: "ri-eye-line", confirmDiscard: false },
          { width: 420, showSubmit: false, showReset: false }
        ),
      },
    ],
  },

  {
    id: "inputs",
    title: "Input types",
    desc: "Everything RInputForm can render.",
    items: [
      {
        id: "in-text",
        title: "Text family",
        desc: "text, number, phone, email and website go through RInput. The title derives the slug through onInput(v, state).",
        tags: ["text", "number", "phone", "email", "website", "textarea", "onInput"],
        inputs: () => [
          {
            type: "text", name: "Title", label: "Title", required: true, leadingIcon: "ri-heading",
            onInput: (v, state) => {
              state.Slug = generateSlug(v);
            //   state.Slug = String(v ?? "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
            },
          },
          { type: "text", name: "Slug", label: "Slug (derived)", disabled: true },
          {
            type: "number", name: "Price", label: "Price", required: true, min: 0, placeholder: "0",
            slotLeading: "$", trailingIcon: "ri-money-dollar-circle-line",
          },
          [
            { type: "phone", name: "Phone", label: "Phone", required: true },
            { type: "email", name: "Email", label: "Email" },
          ],
          { type: "website", name: "Website", label: "Website", required: true, placeholder: "example.com" },
          { type: "textarea", name: "Bio", label: "Bio", rows: 2, maxRows: 6, autoResize: true },
        ],
        drawer: base({}, { width: 520 }),
      },
      {
        id: "in-choice",
        title: "Choice inputs",
        desc: "select (local and API), radio, groupCheckbox, checkbox and color.",
        tags: ["select", "radio", "groupCheckbox", "checkbox", "color"],
        inputs: () => [
          {
            type: "select", name: "Gender", label: "Select · local data", required: true, pk: "Id", options: GENDER,
            selected: (v, state) => push("select.selected", v),
          },
          {
            type: "select", name: "DepartmentId", label: "Select · API (needs your endpoint)", pk: "Id",
            api: DEPARTMENT_API, title: "EnglishName",
          },
          {
            type: "radio", name: "Plan", label: "Plan", value: "free",
            options: [
              { value: "free", label: "Free" },
              { value: "pro", label: "Pro" },
              { value: "team", label: "Team" },
            ],
          },
          {
            type: "groupCheckbox", name: "Channels", label: "Notify me by", columns: 3, value: ["email"],
            options: [
              { value: "email", label: "Email" },
              { value: "sms", label: "SMS" },
              { value: "push", label: "Push" },
            ],
          },
          {
            type: "checkbox", name: "IsActive", label: "",
            slotLabel: "Account is active",
            slotDescription: "Inactive users cannot sign in.",
          },
          { type: "color", name: "Brand", label: "Brand color", value: "#ff8c42" }, // RInputColor
        ],
        drawer: base({}, { width: 520 }),
      },
      {
        id: "in-datetime",
        title: "Date and time (existing)",
        desc: "date and time go through RDatePicker. time is sent to the server as HH:mm:ss, dates as MM-dd-yyyy.",
        tags: ["date", "time", "value"],
        needs: "value-type on the existing branches",
        inputs: () => [
          { type: "date", name: "StartDate", label: "Date", required: true, value: new Date() },
          { type: "time", name: "OpenAt", label: "Time (24h)", value: "08:30:00" },
          [
            { type: "time", name: "From", label: "From", value: "09:00:00" },
            { type: "time", name: "To", label: "To", value: "17:30:00" },
          ],
        ],
        drawer: base({}, { width: 420 }),
      },
      {
        id: "in-new",
        title: "New inputs",
        desc: "Typed date, date range, time drum, time range, tags and a tab-style value picker. Ranges write two flat keys through rangeKeys.",
        tags: ["dateInput", "range + rangeKeys", "timePicker", "timeInput", "tags", "tabs"],
        needs: "the RInputForm snippet",
        inputs: () => [
          { type: "dateInput", name: "JoinDate", label: "Join date", required: true, maxValue: new Date() },
          {
            type: "dateInput", range: true, name: "Period", label: "Contract period",
            rangeKeys: { start: "FromDate", end: "ToDate" },
            required: true, schema: z.any(), // picker validates itself; builder must not see a missing state[name]
          },
          { type: "timePicker", name: "LunchAt", label: "Lunch at", minuteStep: 5, value: "12:00" },
          {
            type: "timeInput", range: true, name: "Shift", label: "Shift",
            rangeKeys: { start: "StartTime", end: "EndTime" },
            allowOvernight: true, required: true, schema: z.any(),
          },
          {
            type: "tags", name: "Skills", label: "Skills", required: true,
            options: [
              { value: "vue", label: "Vue" },
              { value: "nuxt", label: "Nuxt" },
              { value: "ts", label: "TypeScript" },
            ],
            schema: z.array(z.any()).min(1, "Add at least one skill"),
          },
          {
            type: "tabs", name: "Status", label: "Status", value: "active",
            items: [
              { value: "active", label: "Active" },
              { value: "paused", label: "Paused" },
              { value: "closed", label: "Closed" },
            ],
          },
        ],
        drawer: base({}, { width: 520 }),
      },
    ],
  },

  {
    id: "validation",
    title: "Validation",
    desc: "required builds a default zod rule per type. schema replaces it.",
    items: [
      {
        id: "validation",
        title: "Built-in and custom rules",
        desc: "Press Save on an empty form. The checkbox needs z.literal(true), because the default z.boolean() accepts false.",
        tags: ["required", "schema: z.…", "defaultSchema(type)"],
        inputs: () => [
          {
            type: "text", name: "Username", label: "Username", required: true,
            schema: z.string().trim().min(4, "Min 4 characters").regex(/^[a-z0-9_]+$/, "Lowercase letters, digits and _ only"),
          },
          { type: "email", name: "Email", label: "Email (built-in rule)", required: true },
          { type: "phone", name: "Phone", label: "Phone (built-in Khmer format)", required: true },
          { type: "number", name: "Quantity", label: "Quantity (built-in: > 0)", required: true, min: 0 },
          {
            type: "number", name: "Discount", label: "Discount % (custom 0–100)", required: true,
            schema: z.any().refine((v) => v !== "" && v != null && v >= 0 && v <= 100, { message: "Enter 0–100" }),
          },
          {
            type: "checkbox", name: "Terms", label: "", slotLabel: "I accept the terms", required: true,
            schema: z.literal(true, { errorMap: () => ({ message: "You must accept the terms" }) }),
          },
        ],
        drawer: base({}, { width: 420 }),
      },
    ],
  },

  {
    id: "guard",
    title: "Unsaved-changes guard",
    desc: "Closing with X, overlay, Esc or Cancel asks only when something changed. Edit a field, then close.",
    items: [
      {
        id: "guard-default",
        title: "Default (on)",
        desc: "Edit a field, then close. The dialog lists the changed fields. Esc means keep editing.",
        tags: ["confirmDiscard: true", "RConfirm · discard", "onDirtyChange"],
        needs: "the guard patch",
        inputs: profileInputs,
        data: profileRow,
        drawer: base({}, { width: 420 }),
      },
      {
        id: "guard-create",
        title: "On a new record",
        desc: "Type anything in a blank form, then close. Untouched forms close with no prompt.",
        tags: ["create", "dirty only"],
        needs: "the guard patch",
        inputs: profileInputs,
        drawer: base({}, { width: 420 }),
      },
      {
        id: "guard-off",
        title: "Turned off",
        desc: "This form never asks, even when dirty.",
        tags: [":confirm-discard=\"false\""],
        needs: "the guard patch",
        inputs: profileInputs,
        data: profileRow,
        drawer: base({ confirmDiscard: false }, { width: 420 }),
      },
      {
        id: "guard-tuned",
        title: "Tuned default dialog",
        desc: "Custom text, labels and hooks, with a longer settle window for slow selects.",
        tags: ["title · message · labelBtn · labelCancel", "onDiscard / onKeep", "settleMs"],
        needs: "the guard patch",
        inputs: profileInputs,
        data: profileRow,
        drawer: base({
          confirmDiscard: {
            title: "Leave without saving?",
            message: "Your edits to this employee will be lost.",
            labelBtn: "Leave",
            labelCancel: "Stay",
            settleMs: 3000,
            onDiscard: ({ labels }) => push("guard.onDiscard", labels),
            onKeep: ({ labels }) => push("guard.onKeep", labels),
          },
        }, { width: 420 }),
      },
      {
        id: "guard-hide-changes",
        title: "Without the changed-fields list",
        desc: "showChanges: false keeps the dialog short. A fixed type switches the tone, here a delete-style dialog.",
        tags: ["showChanges: false", "type: 'delete'"],
        needs: "the guard patch",
        inputs: profileInputs,
        data: profileRow,
        drawer: base({
          confirmDiscard: {
            type: "delete",
            title: "Discard this draft?",
            message: "This cannot be undone.",
            labelBtn: "Discard",
            showChanges: false,
          },
        }, { width: 420 }),
      },
      {
        id: "guard-custom",
        title: "Bring your own dialog",
        desc: "dialog(ctx) replaces the built-in one. Resolve true to discard, false to keep editing.",
        tags: ["dialog: async (ctx) => boolean", "ctx.labels", "ctx.changes"],
        needs: "the guard patch",
        inputs: profileInputs,
        data: profileRow,
        drawer: base({
          confirmDiscard: {
            dialog: ({ labels }) =>
              new Promise((resolve) => {
                // any modal works here; this one reuses the confirm store with another tone
                confirm.show({
                  type: "warning",
                  title: "Throw away this draft?",
                  message: `You touched: <b>${labels.join(", ")}</b>`,
                  labelBtn: "Throw away",
                  labelCancel: "Back to form",
                  onConfirm: () => resolve(true),
                  onCancel: () => resolve(false),
                });
              }),
          },
        }, { width: 420 }),
      },
    ],
  },
];
</script>

<style lang="scss" scoped>
.fbd {
  min-height: 100dvh;
  padding: 40px 28px 72px;
  background: var(--bg-content);
  color: var(--c-text);

  &__head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
    max-width: 1180px;
    margin: 0 auto 32px;

    h1 {
      margin: 0 0 6px;
      font-family: var(--font-600, inherit);
      font-size: 1.75rem;
      font-weight: 700;
      line-height: 1.2;
    }
    p {
      max-width: 62ch;
      margin: 0;
      font-size: 0.9375rem;
      line-height: 1.55;
      color: var(--color-w-b-2);
    }
    code {
      padding: 1px 6px;
      font-size: 0.875em;
      background: var(--bg-tertiary);
      border: 1px solid var(--border-input);
      border-radius: 6px;
    }
  }

  &__state {
    flex: none;
    padding: 5px 12px;
    font-size: 0.8125rem;
    color: var(--c-muted);
    background: var(--bg-tertiary);
    border: 1px solid var(--border-input);
    border-radius: 999px;

    &.is-dirty {
      color: var(--r-c-warning);
      background: var(--r-c-warning-bg);
      border-color: color-mix(in srgb, var(--r-c-warning) 30%, transparent);
    }
  }

  &__layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 360px;
    gap: 32px;
    align-items: start;
    max-width: 1180px;
    margin: 0 auto;

    @media (max-width: 1000px) {
      grid-template-columns: 1fr;
    }
  }

  // ── scenario groups ───────────────────────────────
  &__groups { display: flex; flex-direction: column; gap: 36px; }

  &__group h2 {
    margin: 0 0 4px;
    font-family: var(--font-600, inherit);
    font-size: 1.125rem;
    font-weight: 700;
  }
  &__group-desc {
    margin: 0 0 14px;
    font-size: 0.875rem;
    color: var(--color-w-b-2);
  }

  &__cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 12px;
  }

  &__card {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 16px;
    text-align: left;
    color: inherit;
    background: var(--bg-wrapper);
    border: 1px solid var(--border-card);
    border-radius: 14px;
    cursor: pointer;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;

    &:hover {
      border-color: color-mix(in srgb, var(--c-accent) 55%, transparent);
      box-shadow: 0 6px 20px -12px color-mix(in srgb, var(--c-accent) 60%, transparent);
    }
    &:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
  }
  &__card-title {
    font-family: var(--font-600, inherit);
    font-size: 0.9375rem;
    font-weight: 700;
  }
  &__card-desc {
    font-size: 0.8125rem;
    line-height: 1.5;
    color: var(--color-w-b-2);
  }

  &__tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: auto; padding-top: 4px; }
  &__tag {
    padding: 2px 9px;
    font-size: 0.75rem;
    line-height: 1.5;
    color: var(--color-w-b-2);
    background: var(--bg-tertiary);
    border: 1px solid var(--border-input);
    border-radius: 999px;

    &.is-needs {
      color: var(--r-c-warning);
      background: var(--r-c-warning-bg);
      border-color: color-mix(in srgb, var(--r-c-warning) 28%, transparent);
    }
  }

  // ── event log ─────────────────────────────────────
  &__log {
    position: sticky;
    top: 24px;
    max-height: calc(100dvh - 48px);
    overflow: auto;
    padding: 16px;
    background: var(--bg-wrapper);
    border: 1px solid var(--border-card);
    border-radius: 16px;

    @media (max-width: 1000px) { position: static; max-height: none; }
  }
  &__log-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;

    h2 { margin: 0; font-family: var(--font-600, inherit); font-size: 1rem; font-weight: 700; }
  }
  &__link {
    padding: 2px 4px;
    font-size: 0.8125rem;
    color: var(--c-accent);
    background: none;
    border: 0;
    cursor: pointer;

    &:disabled { color: var(--c-muted); cursor: default; }
  }
  &__log-empty { margin: 0; font-size: 0.8125rem; color: var(--c-muted); }

  &__log-list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0;
    padding: 0;
    list-style: none;

    summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 4px;
      border-radius: 8px;
      cursor: pointer;
      list-style: none;

      &::-webkit-details-marker { display: none; }
      &:hover { background: var(--bg-hover); }
    }
    time { font-size: 0.75rem; font-variant-numeric: tabular-nums; color: var(--c-muted); }
    pre {
      max-height: 220px;
      margin: 4px 0 8px;
      padding: 10px;
      overflow: auto;
      font-size: 0.75rem;
      line-height: 1.5;
      color: var(--color-w-b-1);
      background: var(--bg-tertiary);
      border: 1px solid var(--border-input);
      border-radius: 10px;
    }
  }

  &__chip {
    padding: 1px 9px;
    font-size: 0.75rem;
    color: var(--color-w-b-1);
    background: var(--bg-tertiary);
    border: 1px solid var(--border-input);
    border-radius: 999px;

    &.is-ok     { color: var(--r-c-success); background: var(--r-c-success-bg); border-color: transparent; }
    &.is-err    { color: var(--r-c-danger);  background: var(--r-c-danger-bg);  border-color: transparent; }
    &.is-warn   { color: var(--r-c-warning); background: var(--r-c-warning-bg); border-color: transparent; }
    &.is-accent {
      color: var(--c-accent);
      background: color-mix(in srgb, var(--c-accent) 12%, transparent);
      border-color: transparent;
    }
  }
}
</style>