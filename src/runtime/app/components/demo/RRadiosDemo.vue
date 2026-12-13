<template>
  <div class="rrds-demo">
    <!-- 1. Basic: string items + v-model -->
    <section>
      <h3>1. String items + v-model</h3>
      <RRadios v-model="basic" :items="['Free', 'Pro', 'Team']" />
    </section>

    <!-- 2. Object items (default keys: label / value / description) -->
    <section>
      <h3>2. Object items with description</h3>
      <RRadios v-model="plan" :items="planItems" />
    </section>

    <!-- 3. Custom keys (replaces old option-attribute / value-attribute) -->
    <section>
      <h3>3. label-key / value-key / description-key</h3>
      <RRadios
        v-model="role"
        :items="roles"
        label-key="name"
        value-key="code"
        description-key="note"
      />
    </section>

    <!-- 4. Uncontrolled with default-value -->
    <section>
      <h3>4. default-value (no v-model)</h3>
      <RRadios :items="planItems" default-value="pro" />
    </section>

    <!-- 5. Variants -->
    <section>
      <h3>5. variant: list | card | table</h3>
      <div class="rrds-demo__stack">
        <RRadios v-model="plan" :items="planItems" variant="list" />
        <RRadios v-model="plan" :items="planItems" variant="card" />
        <RRadios v-model="plan" :items="planItems" variant="table" />
      </div>
    </section>

    <!-- 6. Orientation -->
    <section>
      <h3>6. orientation: vertical | horizontal</h3>
      <RRadios v-model="basic" :items="['Free', 'Pro', 'Team']" orientation="horizontal" />
      <RRadios v-model="basic" :items="['Free', 'Pro', 'Team']" orientation="vertical" />
    </section>

    <!-- 7. Indicator position -->
    <section>
      <h3>7. indicator: start | end | hidden</h3>
      <div class="rrds-demo__stack">
        <RRadios v-model="plan" :items="planItems" variant="card" indicator="start" />
        <RRadios v-model="plan" :items="planItems" variant="card" indicator="end" />
        <RRadios v-model="plan" :items="planItems" variant="card" indicator="hidden" />
      </div>
    </section>

    <!-- 8. Sizes -->
    <section>
      <h3>8. size: xs → xl</h3>
      <RRadios
        v-for="s in ['xs', 'sm', 'md', 'lg', 'xl']"
        :key="s"
        v-model="basic"
        :items="['Free', 'Pro', 'Team']"
        :size="s"
        orientation="horizontal"
      />
    </section>

    <!-- 9. Colors (maps to --rrds-accent) -->
    <section>
      <h3>9. color</h3>
      <RRadios
        v-for="c in colors"
        :key="c"
        :model-value="'Pro'"
        :items="['Free', 'Pro', 'Team']"
        :color="c"
        orientation="horizontal"
      />
      <!-- Per-instance accent override via token -->
      <RRadios
        :model-value="'Pro'"
        :items="['Free', 'Pro', 'Team']"
        orientation="horizontal"
        style="--rrds-accent: var(--r-c-purple)"
      />
    </section>

    <!-- 10. Disabled: whole group / single item -->
    <section>
      <h3>10. disabled</h3>
      <RRadios v-model="basic" :items="['Free', 'Pro', 'Team']" disabled />
      <RRadios v-model="basic" :items="itemsWithDisabled" />
    </section>

    <!-- 11. Legend: prop and slot -->
    <section>
      <h3>11. legend (prop / slot)</h3>
      <RRadios v-model="plan" :items="planItems" legend="Choose a plan" />
      <RRadios v-model="plan" :items="planItems">
        <template #legend>
          <span class="rrds-demo__legend">Choose a plan <small>(required)</small></span>
        </template>
      </RRadios>
    </section>

    <!-- 12. Slots: label + description (slot props: item, modelValue) -->
    <section>
      <h3>12. #label / #description slots</h3>
      <RRadios v-model="plan" :items="planItems" variant="card">
        <template #label="{ item, modelValue }">
          <span class="rrds-demo__label">
            <UIcon :name="item.icon" />
            {{ item.label }}
            <UBadge v-if="modelValue === item.value" size="sm" label="Selected" />
          </span>
        </template>
        <template #description="{ item }">
          <em>{{ item.description }} — {{ item.price }}</em>
        </template>
      </RRadios>
    </section>

    <!-- 13. Events -->
    <section>
      <h3>13. Events</h3>
      <RRadios
        v-model="basic"
        :items="['Free', 'Pro', 'Team']"
        @update:model-value="(v) => (log = `update:modelValue → ${v}`)"
        @change="(e) => (log += ` | change(${e.type})`)"
      />
      <code>{{ log }}</code>
    </section>

    <!-- 14. Form integration: name + required + validation -->
    <section>
      <h3>14. UForm + UFormField (name / required / validation)</h3>
      <UForm :state="form" :schema="schema" @submit="onSubmit">
        <UFormField name="plan" label="Plan" required>
          <RRadios v-model="form.plan" name="plan" :items="planItems" variant="card" required />
        </UFormField>
        <UButton type="submit" label="Save changes" class="mt-3" />
      </UForm>
    </section>

    <!-- 15. Keyboard loop -->
    <section>
      <h3>15. loop (arrow keys wrap around)</h3>
      <RRadios v-model="basic" :items="['Free', 'Pro', 'Team']" loop />
    </section>

    <!-- 16. ui prop: caller classes merge with rrds-* hooks -->
    <section>
      <h3>16. ui override</h3>
      <RRadios
        v-model="plan"
        :items="planItems"
        variant="card"
        :ui="{ item: 'shadow-sm', label: 'font-semibold', wrapper: 'ms-1' }"
      />
    </section>

    <!-- 17. Nullable / reset -->
    <section>
      <h3>17. Programmatic reset</h3>
      <RRadios v-model="basic" :items="['Free', 'Pro', 'Team']" />
      <UButton variant="link" label="Clear" @click="basic = undefined" />
    </section>

    <!-- 18. Dynamic items (e.g. API data) -->
    <section>
      <h3>18. Dynamic items</h3>
      <RRadios v-model="role" :items="roles" label-key="name" value-key="code" />
      <UButton variant="link" label="Add role" @click="addRole" />
    </section>
  </div>
</template>

<script setup>
import { reactive, ref } from "vue";
import { z } from "zod";

const colors = ["primary", "secondary", "success", "info", "warning", "error", "neutral"];

const basic = ref("Pro");
const plan = ref("pro");
const role = ref("editor");
const log = ref("");

const planItems = [
  { label: "Free", value: "free", description: "For personal use", price: "$0", icon: "i-lucide-sprout" },
  { label: "Pro", value: "pro", description: "For small teams", price: "$12", icon: "i-lucide-rocket" },
  { label: "Team", value: "team", description: "For organizations", price: "$49", icon: "i-lucide-building" },
];

const roles = ref([
  { code: "admin", name: "Admin", note: "Full access" },
  { code: "editor", name: "Editor", note: "Can edit content" },
]);

const itemsWithDisabled = [
  { label: "Free", value: "Free" },
  { label: "Pro", value: "Pro", disabled: true },
  { label: "Team", value: "Team" },
];

const form = reactive({ plan: undefined });
const schema = z.object({ plan: z.string({ message: "Select a plan" }) });
const onSubmit = () => console.log("submit", form.plan);

const addRole = () =>
  roles.value.push({ code: `r${roles.value.length}`, name: `Role ${roles.value.length}`, note: "Custom" });
</script>

<style lang="scss">
.rrds-demo {
  display: grid;
  gap: 28px;
  padding: 24px;
  max-width: 720px;

  section {
    display: grid;
    gap: 10px;

    h3 {
      color: var(--c-text);
      font-size: 14px;
      font-weight: 600;
    }
  }

  &__stack {
    display: grid;
    gap: 16px;
  }
  &__label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
}
</style>