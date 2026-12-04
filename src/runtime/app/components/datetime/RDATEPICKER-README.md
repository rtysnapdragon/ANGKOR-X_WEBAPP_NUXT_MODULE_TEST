# RDateInputPicker · RCalendar

Nuxt 4 · Nuxt UI 4 · `<script setup>` (JS) · SCSS · en / km / zh

| File | Role |
|---|---|
| `RDateInputPicker.vue` | Single date (default) or range (`range`): typed `UInputDate` field + `RCalendar` popover |
| `RCalendar.vue` | Themed `UCalendar` wrapper, owns all calendar styling |
| `RDateInputPickerExamples.vue` | Live examples for every feature |

Depends on (auto-imported from `utils/`): `formatDateDiff`, `rdate`, `tBy`, `toKhmerNumber`, `toChineseNumber`. Components: `RPopover`, `RCalendar`.

## Language

There is no `lang` prop. Every text, the digit system and the `formatDateDiff` language all come from `tBy` (app language cookie), so they always agree.
`tBy` is read in cached computeds: if your app changes language without a reload, remount the picker (`:key="locale"`).
Note `tBy` falls back to **km** when the cookie is unset, while `formatDateDiff` alone would fall back to en; the components pass tBy's language to `formatDateDiff` explicitly to avoid a mismatch.

## Typing + picking

- Type into the `UInputDate` segments, or open the calendar with the button (or `Alt+↓`).
- Typed input commits on **blur or Enter**; calendar picks, shortcuts and clear commit immediately.
- An incomplete date is discarded on blur; emptying every segment clears the value.
- Segment order and digits follow `<UApp :locale>`. To keep them in sync with `tBy`, bind it in `app.vue`, e.g. `<UApp :locale="locales[tBy({ en: 'en', km: 'km', zh: 'zh_cn' })]">` with `import * as locales from '@nuxt/ui/locale'`.
- `UInputDate` must always receive a real date, so while empty it is fed today's date behind a placeholder overlay; it is never committed unless a segment is edited.

## Model

| Mode | Accepts | Emits |
|---|---|---|
| single | `CalendarDate`, `Date`, `'yyyy-MM-dd'` (date part of any ISO string), ms timestamp, `null` | `valueType`: `calendar` (default) · `iso` · `date` |
| range | `{ start, end }` of the same types | always `{ start, end }` (nulls when empty); partial picks stay internal |

Invalid input never throws; it is treated as empty. `Date` values use **local** date parts (no timezone shift).

## RDateInputPicker props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `range` | Boolean | `false` | Range mode |
| `label` `hint` `placeholder` | String \| `{en,km,zh}` | | Per-language text, resolved with `tBy` |
| `error` | String \| Boolean | | Wins over built-in validation. String = message |
| `required` `disabled` `readonly` | Boolean | `false` | |
| `clearable` | Boolean | `true` | |
| `closeOnSelect` | Boolean | `true` | |
| `id` `name` | String | | `name` renders hidden input(s): `name` or `name_start` + `name_end` (ISO) |
| `size` | `xs sm md lg xl` | `md` | |
| `displayFormat` | String \| `{en,km,zh}` | `dd MMM yyyy` (zh `yyyy年MM月dd日`) | Format of dates in the **popover footer and validation messages** (rdate key or date-fns pattern). The typed field itself follows `<UApp :locale>` |
| `numberOfMonths` | Number | 1 / 2 (range) | Forced to 1 below 640px |
| `weekStartsOn` | 0–6 | locale | |
| `minValue` `maxValue` | date-like | | Swapped (dev warning) if reversed |
| `minDays` `maxDays` | Number | | Range length, inclusive. Bad picks are rejected with a footer message |
| `disabledDates` | Array | `[]` | `[date \| { start?, end? }]`; open-ended ranges allowed |
| `disabledWeekdays` | Array | `[]` | `0` = Sunday … `6` = Saturday |
| `isDateDisabled` | `(CalendarDate) => boolean` | | |
| `isDateUnavailable` | `(CalendarDate) => boolean` | | Like disabled, but ranges cannot span it |
| `shortcuts` | Boolean \| Array | `true` | `[{ key?, label, value \| (today) => value }]`. Chips are disabled when out of bounds |
| `dayChip` | `(CalendarDate) => colour \| null` | | Dot under the day (Nuxt UI colour names) |
| `valueType` | `calendar iso date` | `calendar` | |
| `calendarProps` `calendarUi` | Object | | Forwarded to `RCalendar` |

## Events · v-model · slots · expose

- `v-model`, `v-model:open`
- `change(value)` only when the value really changed · `clear` · `validate({ valid, message })`
- Slots: `#leading` (icon), `#day="{ day }"`, `#footer="{ value, close }"`
- Expose: `open() close() clear() focus() validate() valid`

## Validation

Built-in (localised) messages: required, before min, after max, blocked date, end before start, min/max days, incomplete range.
They appear **after the popover has closed once** (or after `validate()` / clear) so users are not shouted at while picking.
For schema validation (Zod etc.) feed the result back through `error`; see example 6.

## Behaviour notes

- Range: the parent only receives complete ranges; a start-only pick lives in a draft that resets each time the popover opens.
- Clicking the selected day in single mode just closes the popover.
- Selection outside min/max, or on a blocked date, is flagged by validation if it was set programmatically (the value is never silently altered).
- Responsive: one month and a scrollable popover on phones; logical CSS properties, so RTL works.
- Accessibility: `role="group"` labelled by the label, `aria-describedby` for hint/error, labelled calendar and clear buttons, `Alt+↓` opens the calendar.

## RCalendar

Props: `range numberOfMonths minValue maxValue weekStartsOn fixedWeeks weekNumbers monthControls yearControls maximumDays preventDeselect allowNonContiguousRanges disabled readonly size color lang dayChip isDateDisabled isDateUnavailable isMonthDisabled isYearDisabled isMonthUnavailable isYearUnavailable ui`.
Events: `update:modelValue`, `select` (once per pick), `update:month`.
Slots: `#day`, `#week-day`, `#heading`.

Removed vs the old file: debug styling (red border, yellow header), the DOM-query navigation hack, `variant`, `isDayChip` (use `dayChip`), and the `month-cell` / `year-cell` / `prev-year` / `next-year` slots, which `UCalendar` does not expose.

Weekday names follow the Nuxt UI locale (`<UApp :locale>`); the month heading and day numerals follow `tBy`.

---

# RTimeInputPicker

Typed `UInputTime` field + drum-scroll popover (`RPopover use="nuxtui"`). Same tokens, structure and look as `RDateInputPicker`; text via `tBy`, display via `formatDateDiff` (km/zh day periods and digits). Examples: `RTimeInputPickerExamples.vue`.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `range` | Boolean | `false` | `{ start, end }` |
| `label` `hint` `placeholder` | String \| `{en,km,zh}` | | |
| `error` | String \| Boolean | | Wins over built-in validation |
| `required` `disabled` `readonly` `clearable` | Boolean | `false` / `true` for clearable | |
| `autoOpen` | Boolean | `false` | Open the drums when a segment gets focus (was `true`) |
| `name` | String | | Hidden input(s) `name` or `name_start` / `name_end`, as `HH:mm` |
| `size` | `xs sm md lg xl` | `md` | |
| `hourCycle` | `12 \| 24` | `12` | |
| `granularity` | `hour \| minute` | `minute` | |
| `minuteStep` | `1 2 5 10 15 20 30` | `1` | Drum only; typing stays free |
| `minValue` `maxValue` | Time \| `'HH:mm'` \| Date | | Drum items outside are disabled; swapped (dev warning) if reversed |
| `minDuration` `maxDuration` | Number (minutes) | | Range length |
| `allowOvernight` | Boolean | `false` | Range: end earlier than start = next day |
| `isTimeDisabled` | `(Time) => boolean` | | Blocks drum items / flags typed values |
| `shortcuts` | Boolean \| Array | `true` | Single: *Now*. Range: none built in. Custom: `[{ key?, label, value \| () => value }]` |
| `valueType` | `time \| string` | `time` | `string` = `'HH:mm'` |
| `separatorIcon` `ui` | | | Forwarded to `UInputTime` |

Model: `Time`, `'HH:mm'` (also `'HH:mm:ss'`), `Date` or `null`; range `{ start, end }`. Invalid input is treated as empty.
Events: `v-model`, `v-model:open`, `change`, `clear`, `validate({ valid, message })`, `focus`, `blur`. Slots: `#leading`, `#footer="{ value, close }"`. Expose: `open() close() clear() focus() validate() valid`.

Behaviour: typed input commits on blur / Enter (same rules as the date picker). The popover edits a **draft**: *Done* commits, *Cancel* / Escape / outside click discard. Range uses Start / End tabs (*Next* moves to End). Range validation: end must be after start (unless `allowOvernight`), plus `minDuration` / `maxDuration`.

Removed vs the old file: `labelKm` (use `{en,km,zh}`), `color`, `loading`, `leadingIcon`, `trailingIcon`, the manual `mousedown` outside listener and `$attrs` double-binding, the duplicated single/range templates, and the always-visible summary chip.
