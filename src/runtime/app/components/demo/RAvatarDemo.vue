<template>
  <div class="demo">
    <section v-for="group in groups" :key="group.title">
      <h3>{{ group.title }}</h3>
      <div class="row">
        <figure v-for="item in group.items" :key="item.label">
          <RAvatar v-bind="item.props" />
          <figcaption>{{ item.label }}</figcaption>
        </figure>
      </div>
    </section>

    <section>
      <h3>Slots</h3>
      <div class="row">
        <!-- default slot: overlay content -->
        <RAvatar :src="img" size="l">
          <span class="overlay">Edit</span>
        </RAvatar>

        <!-- chip slot: replaces the built-in chip -->
        <RAvatar :src="img" size="m">
          <template #chip>
            <RIcon name="i-lucide-camera" class="custom-chip" />
          </template>
        </RAvatar>

        <!-- chip slot on a group -->
        <RAvatar :src="list" :max-src="3">
          <template #chip>
            <RIcon name="i-lucide-star" class="custom-chip" />
          </template>
        </RAvatar>
      </div>
    </section>
  </div>
</template>

<script setup>
// Replace with real paths from your API
const img = "uploads/users/1.jpg";
const broken = "uploads/missing.jpg";
const list = Array.from(
  { length: 6 },
  (_, i) => `uploads/users/${i + 1}.jpg`,
);

// One entry per value of a single prop
const vary = (key, values, base = {}) =>
  values.map((v) => ({
    label: `${key}: ${v}`,
    props: { src: img, size: "m", ...base, [key]: v },
  }));

const make = (label, props = {}) => ({
  label,
  props: { src: img, size: "m", ...props },
});

const chipTypes = [
  "online", "offline", "away", "busy", "verified",
  "premium", "new", "warning", "locked",
  "success", "error", "info", "pending", "blocked",
  "muted", "pinned", "favorite", "admin", "bot",
  "live", "meeting", "vacation",
];

const groups = [
  {
    title: "Sizes",
    items: vary("size", [
      "ss", "3xs", "2xs", "xs", "s", "sm", "m",
      "md", "ml", "l", "xl", "2xl", "3xl", "4xl",
    ]),
  },
  { title: "Round", items: vary("round", ["s", "m", "l"]) },
  {
    title: "Border",
    items: vary("border", ["s", "m", "l", "none"]),
  },
  {
    title: "Border color",
    items: vary("borderColor", [
      "default", "content", "transparent", "nenoBlue",
      "green", "orange", "purple", "purpleBlack", "red",
      "orangeRed", "blue", "capture", "male", "female",
    ]),
  },
  {
    title: "Background",
    items: vary("background", ["content", "wrapper"]),
  },
  {
    title: "Chip: simple values",
    items: [
      make("chip: true", { chip: true }),
      make("chip: false", { chip: false }),
      make("chip: 5", { chip: 5 }),
      make("chip: 150 → 99+", { chip: 150 }),
      make("chip: 0 → hidden", { chip: 0 }),
      make('chip: "VIP"', { chip: "VIP" }),
      make("online: true", { online: true }),
      make("online: false", { online: false }),
    ],
  },
  {
    title: "Chip: types",
    items: chipTypes.map((type) =>
      make(type, { chip: { type, title: type } }),
    ),
  },
  {
    title: "Chip: object options",
    items: [
      make("count", { chip: { type: "count", text: 8 } }),
      make("new + text", {
        chip: { type: "new", text: "NEW" },
      }),
      make("custom icon", {
        chip: { type: "count", icon: "i-lucide-bell" },
      }),
      make("token color", {
        chip: { type: "verified", color: "purple" },
      }),
      make("CSS color", {
        chip: { type: "online", color: "#ec4899" },
      }),
    ],
  },
  {
    title: "Link",
    items: [
      make("path", { to: "/users/1" }),
      make("route object", {
        to: { path: "/users", query: { id: 1 } },
      }),
      make("link + chip", {
        to: "/users/1",
        chip: { type: "online" },
      }),
      make("one-item array", {
        src: [img],
        to: "/users/1",
      }),
    ],
  },
  {
    title: "Group",
    items: [
      make("all visible", { src: list.slice(0, 3) }),
      make("+N", { src: list, maxSrc: 3 }),
      make("+N link", {
        src: list,
        maxSrc: 3,
        to: "/members",
      }),
      make("+N chip", {
        src: list,
        maxSrc: 3,
        chip: { type: "locked" },
      }),
      make("last item chip", {
        src: list.slice(0, 3),
        chip: true,
      }),
    ],
  },
  {
    title: "Image behaviour",
    items: [
      make("preview on click"),
      make("no preview", { notUsePreviewImage: true }),
      make("raw URL", {
        src: "https://i.pravatar.cc/150",
        isUrl: false,
      }),
      make("male fallback", {
        src: broken,
        gender: "male",
      }),
      make("female fallback", { src: broken }),
      make("custom fallback", {
        src: broken,
        gender: "",
        errorType: "logo",
      }),
      make("extra class", { newClass: "my-avatar" }),
    ],
  },
];
</script>

<style lang="scss" scoped>
.demo {
  display: grid;
  gap: 24px;
  padding: 16px;
}

.row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 20px;
}

figure {
  display: grid;
  justify-items: center;
  gap: 6px;
  margin: 0;
}

figcaption {
  font-size: 12px;
}

.overlay {
  position: absolute;
  inset: auto 0 0;
  background: rgb(0 0 0 / 50%);
  color: #fff;
  font-size: 12px;
  text-align: center;
}

.custom-chip {
  position: absolute;
  right: 0;
  bottom: 0;
}
</style>