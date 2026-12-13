import { defineStore, acceptHMRUpdate } from "#imports";
import { h, isVNode } from "vue";

// <RHeaderBreadCrumb> renders templates with <component :is> and only accepts
// functions, so defineComponent({...}) objects are wrapped in a functional
// component. Cached per component: a new wrapper on every update would remount it.
const renderCache = new WeakMap();
const toRender = (component) => {
  if (!component) return undefined;
  if (typeof component === "function") return component;
  if (typeof component !== "object") return undefined;
  if (isVNode(component)) return () => component;
  if (!renderCache.has(component)) renderCache.set(component, () => h(component));
  return renderCache.get(component);
};

const normalizeItems = (list) =>
  Array.isArray(list)
    ? list.filter(Boolean).map((i) => (typeof i === "string" ? { label: i } : i))
    : [];

const normalizeActions = (list) =>
  Array.isArray(list)
    ? list
        .filter((a) => a && typeof a === "object")
        .map((a) => (a.render === undefined ? a : { ...a, render: toRender(a.render) }))
    : [];

const normalizeLeftButton = (b) =>
  b && typeof b === "object" ? { ...b, render: toRender(b.render) } : undefined;

// Accepts a partial state-shaped payload and normalizes only the keys present.
const normalize = (d = {}) => {
  const out = { ...d };
  if ("items" in out) out.items = normalizeItems(out.items);
  if ("actions" in out) out.actions = normalizeActions(out.actions);
  if ("rightTemplate" in out) out.rightTemplate = toRender(out.rightTemplate);
  if ("leftTemplate" in out) out.leftTemplate = toRender(out.leftTemplate);
  if ("leftButton" in out) out.leftButton = normalizeLeftButton(out.leftButton);
  return out;
};

const createDefaultData = () => ({
  // Header
  title: undefined,
  description: undefined,
  icon: undefined,
  // Back (fnBack falls back to router.back() in <RHeaderBreadCrumb>)
  hasBack: false,
  backTooltip: undefined,
  fnBack: undefined,
  // Right side: buttons, or a full custom render (rightTemplate wins over actions)
  actions: [], // [{ key, label, icon, color, variant, size, to, onClick, disabled, loading, render }]
  rightTemplate: undefined,
  leftTemplate: undefined,
  // Left popover button: { icon, label, tooltip, color, variant, size, onClick, render }
  leftButton: undefined,
  // Trail: [{ label, to, icon, tooltipLabel, onClick, disabled, children }] (strings allowed)
  items: [],
  separatorIcon: "ri-arrow-right-s-line",
});

export const usePageBreadCrumb = defineStore("pageBreadCrumbStore", {
  state: () => ({
    data: createDefaultData(),
  }),
  actions: {
    // Replace the whole bar (unspecified keys go back to defaults).
    add(d) {
      this.data = { ...createDefaultData(), ...normalize(d) };
    },
    // Merge into the current bar.
    set(d) {
      Object.assign(this.data, normalize(d));
    },
    clear() {
      this.$reset();
    },
    setTitle(title, description, icon) {
      Object.assign(this.data, { title, description, icon });
    },
    setBreadcrumbs(items) {
      this.data.items = normalizeItems(items);
    },
    setBack(action, tooltip) {
      Object.assign(this.data, {
        hasBack: true,
        fnBack: typeof action === "function" ? action : undefined,
        backTooltip: tooltip,
      });
    },
    // Disables back AND clears right side + left button (kept for old pages).
    clearBack() {
      Object.assign(this.data, {
        hasBack: false,
        fnBack: undefined,
        backTooltip: undefined,
        actions: [],
        rightTemplate: undefined,
        leftTemplate: undefined,
        leftButton: undefined,
      });
    },
    setActions(actions) {
      this.data.actions = normalizeActions(actions);
    },
    setRightTemplate(component) {
      this.data.rightTemplate = toRender(component);
    },
    setLeftTemplate(component) {
      this.data.leftTemplate = toRender(component);
    },
    setLeftButton(config) {
      this.data.leftButton = normalizeLeftButton(config);
    },
  },
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(usePageBreadCrumb, import.meta.hot));
}