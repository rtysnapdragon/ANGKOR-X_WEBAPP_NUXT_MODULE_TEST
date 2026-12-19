<template>
  <div v-if="isGroup" class="group-avatar">
    <component
      :is="itemTo ? Link : 'div'"
      v-for="(item, index) in visibleSrc"
      :key="index"
      :to="itemTo"
      class="avatar"
      :class="[
        avatarClasses,
        {
          'border-none': src.length > 1,
          'has-chip': hasBadge && isChipItem(index),
        },
      ]"
    >
      <img
        :src="getSrc(item)"
        loading="lazy"
        @error="handleError"
        @click="handleImageClick($event, itemTo)"
      />
      <RPreviewFile
        v-if="src.length === 1 && !notUsePreviewImage && !itemTo"
        v-model="isPreviewImage"
        :pathUrl="getSrc(item)"
        :errorType="errorType"
        :isBGClose="true"
      />
      <slot v-if="hasBadge && isChipItem(index)" name="chip">
        <Chip />
      </slot>
    </component>

    <component
      :is="to ? Link : 'div'"
      v-if="extraCount > 0"
      :to="to"
      class="avatar show-plus"
      :class="[avatarClasses, { 'has-chip': hasBadge }]"
    >
      +{{ extraCount }}
      <slot v-if="hasBadge" name="chip">
        <Chip />
      </slot>
    </component>
  </div>

  <component
    :is="to ? Link : 'div'"
    v-else
    :to="to"
    class="avatar cursor-pointer"
    :class="[avatarClasses, { 'has-chip': hasBadge }]"
  >
    <img
      :src="getSrc(src)"
      loading="lazy"
      @error="handleError"
      @click="handleImageClick($event, to)"
    />
    <slot />
    <RPreviewFile
      v-if="isPreviewImage && !notUsePreviewImage && !isError"
      v-model="isPreviewImage"
      :pathUrl="getSrc(src)"
      :errorType="errorType"
      :isBGClose="true"
    />
    <slot name="chip">
      <Chip />
    </slot>
  </component>
</template>

<script setup>
import {
  computed, ref, watch, useSlots, resolveComponent, h,
} from "vue";
import { UseDefaultImageStore } from "../stores/defaultImage";

const ICONS = {
  busy: "i-lucide-minus",
  verified: "i-lucide-check",
  premium: "i-lucide-crown",
  warning: "i-lucide-triangle-alert",
  locked: "i-lucide-lock",
  success: "i-lucide-thumbs-up",
  error: "i-lucide-x",
  info: "i-lucide-info",
  pending: "i-lucide-clock",
  blocked: "i-lucide-ban",
  muted: "i-lucide-mic-off",
  pinned: "i-lucide-pin",
  favorite: "i-lucide-heart",
  admin: "i-lucide-shield",
  bot: "i-lucide-bot",
  live: "i-lucide-radio",
  meeting: "i-lucide-video",
  vacation: "i-lucide-plane",
};

const TOKENS = [
  "nenoBlue", "green", "orange", "purple", "purpleBlack", "red",
  "orangeRed", "blue", "capture", "male", "female",
];

const toColor = (c) => (TOKENS.includes(c) ? `var(--r-c-${c})` : c);
const toCount = (n) => (n > 99 ? "99+" : String(n));
const status = (on) => ({ type: on ? "online" : "offline" });

const toBadge = (chip, online) => {
  if (online !== undefined) return status(online);
  if (typeof chip === "boolean") return status(chip);
  if (typeof chip === "number") {
    return chip > 0 ? { type: "count", text: toCount(chip) } : null;
  }
  if (typeof chip === "string") {
    return chip ? { type: "count", text: chip } : null;
  }
  if (!chip) return null;

  const { type = "count", icon, color, title } = chip;
  const raw = chip.text;
  const text = typeof raw === "number" ? toCount(raw) : raw;
  if (type === "count" && !icon && (!text || raw <= 0)) return null;

  return {
    type,
    text,
    title,
    icon: icon || (text ? undefined : ICONS[type]),
    color: toColor(color),
  };
};

const props = defineProps({
  src: { type: [String, Array], required: true },
  to: { type: [String, Object], default: undefined },
  notUsePreviewImage: { type: Boolean, default: false },
  size: { type: String, default: "s" },
  round: { type: String, default: "l" },
  border: { type: String, default: "l" },
  borderColor: { type: String, default: "default" },
  background: { type: String, default: "content" },
  newClass: { type: String, default: "" },
  errorType: { type: String, default: "user" },
  isUrl: { type: Boolean, default: true },
  maxSrc: { type: Number, default: 5 },
  online: { type: Boolean, default: undefined },
  gender: { type: String, default: "female" },
  /**
   * Boolean: online/offline. Number|String: counter.
   * Object: { type, icon, color, text, title }
   * type: online | offline | away | busy | verified
   *       premium | new | warning | locked | count
   *       success | error | info | pending | blocked
   *       muted | pinned | favorite | admin | bot
   *       live | meeting | vacation
   */
  chip: {
    type: [Boolean, String, Number, Object],
    default: undefined,
  },
});

// const Link = resolveComponent("NuxtLink");
const Link = resolveComponent("RLink");
const Icon = resolveComponent("RIcon");
const Tooltip = resolveComponent("RTooltip");
const slots = useSlots();
const defaultImg = UseDefaultImageStore();
const isPreviewImage = ref(false);
const isError = ref(false);

const isGroup = computed(
  () => Array.isArray(props.src) && props.src.length > 0,
);
const visibleSrc = computed(() =>
  isGroup.value ? props.src.slice(0, props.maxSrc) : [],
);
const extraCount = computed(() =>
  isGroup.value ? Math.max(0, props.src.length - props.maxSrc) : 0,
);
// A one-item array behaves like a single avatar
const itemTo = computed(() =>
  props.src.length === 1 ? props.to : undefined,
);

const badge = computed(() => toBadge(props.chip, props.online));
const hasBadge = computed(() => !!slots.chip || !!badge.value);

// Local component: one chip markup for all three slots
const _Chip = () => {
  const b = badge.value;
  if (!b) return null;
  return h(
    "span",
    {
      class: [
        "av-chip",
        `av-${b.type}`,
        { "av-icon": b.icon, "av-label": b.text },
      ],
      style: b.color && { "--chip-bg": b.color },
      title: b.title,
    },
    b.icon ? [h(Icon, { name: b.icon })] : b.text,
  );
};
const Chip = () => {
  const b = badge.value;
  if (!b) return null;

  const chip = h(
    "span",
    {
      class: [
        "av-chip",
        `av-${b.type}`,
        { "av-icon": b.icon, "av-label": b.text },
      ],
      style: b.color && { "--chip-bg": b.color },
      "aria-label": b.title, // replaces title
    },
    b.icon ? [h(Icon, { name: b.icon })] : b.text,
  );

  return h(
    Tooltip,
    { text: b.title, side: "top", arrow: true },
    { default: () => chip },
  );
};
const isChipItem = (index) =>
  extraCount.value === 0 && index === visibleSrc.value.length - 1;

const avatarClasses = computed(() => [
  `size-${props.size}`,
  `round-${props.round}`,
  `border-${props.border}`,
  `borderColor-${props.borderColor?.toLowerCase() ?? ""}`,
  `background-${props.background}`,
  props.newClass,
]);

const resolvedErrorType = computed(() => {
  const g = String(props.gender ?? "").toLowerCase();
  if (g === "male" || g === "m") return "male";
  if (g === "female" || g === "f") return "female";
  if (props.errorType && props.errorType !== "user") {
    return props.errorType;
  }
  return "female";
});

const getSrc = (src) => (props.isUrl ? getUrl(src, true) : src);

const handleError = (e) => {
  isError.value = true;
  defaultImg.get(e, resolvedErrorType.value);
};

// With a link, let the click reach it instead of previewing
const handleImageClick = (e, link) => {
  if (link) return;
  e.stopPropagation();
  e.preventDefault();
  if (props.notUsePreviewImage || isError.value) return;
  isPreviewImage.value = true;
};

watch(
  () => props.src,
  () => (isError.value = false),
);
</script>

<style lang="scss" scoped>
@use "sass:list";
@use "sass:string";

$sizes: (
  "ss": 18px, "3xs": 22px, "2xs": 26px, "xs": 30px,
  "s": 35px, "sm": 40px, "m": 50px, "md": 65px,
  "ml": 80px, "l": 100px, "xl": 130px, "2xl": 160px,
  "3xl": 190px, "4xl": 220px,
);

$borders: (
  "s": (1px, 2px),
  "m": (1.5px, 2.5px),
  "l": (2px, 3px),
);

$colors: (
  "nenoBlue", "green", "orange", "purple", "purpleBlack",
  "red", "orangeRed", "blue", "capture", "male", "female"
);

$types: (
  "online": #22c55e,
  "offline": #94a3b8,
  "away": #f59e0b,
  "busy": #ef4444,
  "verified": #3b82f6,
  "premium": #eab308,
  "new": #8b5cf6,
  "warning": #f97316,
  "locked": #475569,
  "count": #ef4444,
  "success": #16a34a,
  "error": #dc2626,
  "info": #0ea5e9,
  "pending": #d97706,
  "blocked": #991b1b,
  "muted": #64748b,
  "pinned": #0d9488,
  "favorite": #ec4899,
  "admin": #4f46e5,
  "bot": #0891b2,
  "live": #e11d48,
  "meeting": #7c3aed,
  "vacation": #0284c7,
);

.avatar {
  position: relative;
  overflow: hidden;
  user-select: none;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 50% !important;
  }

  @each $name, $px in $sizes {
    &.size-#{$name} {
      width: $px !important;
      height: $px !important;
      min-width: $px !important;
      min-height: $px !important;
    }
  }

  &.round-s {
    border-radius: 10px !important;

    img {
      border-radius: 9px !important;
    }
  }

  &.round-m {
    border-radius: 20px;
  }

  &.round-l {
    border-radius: 50%;
  }

  @each $name, $pair in $borders {
    &.border-#{$name} {
      border: list.nth($pair, 1) solid var(--color-w-b-4);

      img {
        padding: list.nth($pair, 2);
      }
    }
  }

  @each $name, $px in $sizes {
    @if $px >= 100px {
      &.size-#{$name}.round-l :deep(.av-chip) {
        top: 14.6%;
        right: 14.6%;
        translate: 50% -50%;
        scale: 1.5;
      }
    }
  }

  &.borderColor-default {
    border-color: var(--color-w-b-4) !important;
  }

  // Class names are lowercased in script
  @each $name in $colors {
    &.borderColor-#{string.to-lower-case($name)} {
      border-color: var(--r-c-#{$name}) !important;
    }
  }

  &.borderColor-content {
    border-color: var(--bg-content) !important;
  }

  &.borderColor-transparent {
    border-color: transparent !important;
  }

  &.background-content {
    background-color: var(--bg-content) !important;
  }

  &.background-wrapper {
    background-color: var(--bg-wrapper) !important;
  }

  &.border-none {
    border: unset !important;
  }

  &.has-chip {
    overflow: visible;
  }

  &.fade-enter-active {
    animation: s_wrapper 0.3s ease-in-out;
    opacity: 1;
  }

  &.fade-leave-active {
    animation: h_wrapper 0.3s ease-in-out;
    opacity: 0;
  }
}

a.avatar {
  color: inherit;
  text-decoration: none;

  &:not(.show-plus) {
    display: block;
  }

  &:focus-visible {
    outline: 2px solid var(--r-c-blue);
    outline-offset: 2px;
  }
}

.group-avatar {
  display: flex;
  align-items: center;

  > :not(:first-child) {
    margin-left: -15px;
  }
}

.show-plus {
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--bg-content);
  color: var(--text-primary);
  font-size: 14px;
  font-weight: bold;
  text-align: center;
}

a.avatar.show-plus {
  color: var(--text-primary);
}

:deep(.av-chip) {
  position: absolute;
  top: 2px;
  right: -5px;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 12px;
  height: 12px;
  border: 2px solid var(--bg-surface, #fff);
  border-radius: 50%;
  background: var(--chip-bg, var(--type-bg, #94a3b8));
  color: #fff;
  font-size: 10px;
  font-weight: 600;
  line-height: 1;

  @each $name, $color in $types {
    &.av-#{$name} {
      --type-bg: #{$color};
    }
  }

  &.av-icon {
    width: 16px;
    height: 16px;
  }

  &.av-label {
    width: auto;
    height: auto;
    min-width: 16px;
    min-height: 16px;
    padding: 0 4px;
    border-radius: 10px;
  }

  &.av-new,
  &.av-live {
    animation: av-pulse 1.6s ease-out infinite;
  }
}

@keyframes av-pulse {
  from {
    box-shadow: 0 0 0 0 var(--chip-bg, var(--type-bg));
  }

  to {
    box-shadow: 0 0 0 5px transparent;
  }
}

@media (prefers-reduced-motion: reduce) {
  :deep(.av-chip.av-new), :deep(.av-chip.av-live) {
    animation: none;
  }
}

@keyframes s_wrapper {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes h_wrapper {
  from {
    opacity: 1;
  }

  to {
    opacity: 0;
  }
}
</style>



<!-- 
Single, link, preview
<RAvatar :src="img" />
<RAvatar :src="img" to="/users/1" />
<RAvatar :src="img" not-use-preview-image />

Group: only +N links
<RAvatar :src="list" :max-src="3" to="/members" />

Chips
<RAvatar :src="img" :online="user.online" />
<RAvatar :src="img" :chip="unread" />
<RAvatar :src="img" :chip="{ type: 'verified' }" />

<RAvatar :src="img" :chip="{ type: 'admin', title: 'Admin' }" />
<RAvatar :src="img" :chip="{ type: 'live', text: 'LIVE' }" />

Custom chip
<RAvatar :src="img">
  <template #chip>
    <RIcon name="i-lucide-camera" />
  </template>
</RAvatar>

-->