<template>
  <RTooltip arrow :text="tc('notification')" side="bottom">
    <button
      type="button"
      class="notif-bell"
      :aria-label="tc('notification')"
      :aria-expanded="isOpen"
      @click="isOpen = true"
    >
      <!-- <img :src="bellIcon" alt=""> -->
      <!-- <i class="ri-notification-line"></i> -->
      <NotifIcon />
      <span v-if="unreadCount > 0" class="notif-bell__dot" />
      <!-- <span class="notif-bell__unreadCount" v-if="unreadCount > 0">{{ unreadCount }}</span> -->
    </button>
  </RTooltip>

  <USlideover
    v-model:open="isOpen"
    side="right"
    :title="tc('notification')"
    :description="tc('notification')"
    :overlay="false"
    :modal="false"
    :dismissible="!confirming"
    :ui="{...slideoverUi}"
    class="nav-width-noti color-bg-content noti-shadow"
  >
    <template #content>
      <div class="notif-panel">
        <div class="notif-header">
          <div class="notif-header__top">
            <button
              type="button"
              class="notif-header__back"
              :aria-label="tc('close')"
              @click="isOpen = false"
            >
              <RIcon name="ri-arrow-left-wide-fill" />
            </button>

            <h2 class="notif-header__title">
              {{ tc('notification') }}
              <span v-if="unreadCount > 0" class="notif-header__badge">
                {{ formatCount(unreadCount) }}
              </span>
            </h2>

            <div class="notif-header__actions">
              <RBtns
                v-if="headerMenu.length"
                :three-dot-only="true"
                icon-three-dot="ri-more-2-fill"
                :data="headerMenu"
              />
              <button
                type="button"
                class="notif-header__close"
                :aria-label="tc('close')"
                @click="isOpen = false"
              >
                <RIcon name="ri-close-line" />
              </button>
            </div>
          </div>

          <template v-if="!ready">
            <div class="notif-header__skeletons">
              <USkeleton v-for="n in 4" :key="n" class="notif-skel--tab" />
            </div>
            <USkeleton class="notif-skel--search" />
          </template>

          <template v-else>
            <RTab
              :model-value="activeTab"
              :items="tabs"
              size="sm"
              @update:model-value="setTab"
            >
              <template #tab="{ tab }">
                <span>{{ tab.label }}</span>
                <span v-if="tab.count > 0" class="notif-tab__count">
                  {{ formatCount(tab.count) }}
                </span>
              </template>
            </RTab>

            <RInputSearch
              v-model.trim="searchQuery"
              class="notif-search"
              :placeholder="tc('search')"
              @clear="searchQuery = ''"
            />
          </template>
        </div>

        <div class="notif-body">
          <div ref="listRef" class="notif-list" @scroll.passive="onScroll">
            <!-- loading -->
            <template v-if="loadingActive">
              <div v-for="n in 10" :key="n" class="notif-card">
                <USkeleton class="notif-skel--icon" />
                <div class="notif-card__info">
                  <USkeleton class="notif-skel--title" />
                  <USkeleton class="notif-skel--line" />
                  <USkeleton class="notif-skel--line" />
                  <USkeleton class="notif-skel--half" />
                  <USkeleton class="notif-skel--date" />
                </div>
              </div>
            </template>

            <!-- announcements -->
            <template v-else-if="isAnnouncementTab">
              <article
                v-for="item in filteredAnnouncements"
                :key="item.Id"
                class="notif-card notif-card--link"
                tabindex="0"
                @click="openAnnouncement(item)"
                @keydown.enter.self="openAnnouncement(item)"
              >
                <RIcon name="ri-megaphone-line" class="notif-card__icon" />

                <div class="notif-card__info">
                  <h4 class="notif-card__title">
                    <span v-if="item.IsPinned" class="notif-chip">
                      {{ tc('pinned') }}
                    </span>
                    <span
                      v-if="isUrgent(item)"
                      class="notif-chip notif-chip--danger"
                    >
                      {{ item.Priority }}
                    </span>
                    {{ item.Title || item.Code }}
                  </h4>

                  <p
                    v-if="expandedIds?.has(item.Id)"
                    class="notif-card__text notif-card__text--full"
                  >
                    {{ announcementText(item) || tc('no_content') }}
                  </p>
                  <p v-else class="notif-card__text">
                    {{ item.Summary || textFromHtml(item.Content) }}
                  </p>

                  <time class="notif-card__date">
                    {{ formatDateDiff(announcementDate(item)) }}
                  </time>

                  <div class="notif-card__links">
                    <button type="button" class="notif-link">
                      {{ tc(expandedIds?.has(item.Id) ? 'collapse' : 'open') }}
                    </button>
                    <button
                      v-if="needsAcknowledge(item)"
                      type="button"
                      class="notif-link notif-link--accent"
                      :disabled="announcementActionIds?.has(item.Id)"
                      @click.stop="acknowledgeAnnouncement(item)"
                    >
                      {{ tc('acknowledge') }}
                    </button>
                    <span
                      v-else-if="item.RequiresAcknowledgement"
                      class="notif-chip notif-chip--done"
                    >
                      <RIcon name="ri-check-line" />
                      {{ tc('acknowledged') }}
                    </span>
                  </div>
                </div>

                <span
                  v-if="!isAnnouncementRead(item)"
                  class="notif-card__unread"
                />
              </article>

              <div v-if="announcementLoadingMore" class="notif-card">
                <USkeleton class="notif-skel--icon" />
                <div class="notif-card__info">
                  <USkeleton class="notif-skel--title" />
                  <USkeleton class="notif-skel--line" />
                  <USkeleton class="notif-skel--half" />
                </div>
              </div>
            </template>

            <!-- notifications -->
            <template v-else>
              <article
                v-for="card in cards"
                :key="card.item.Id"
                class="notif-card"
                :class="{ 'notif-card--link': card.linked }"
                tabindex="0"
                @click="handleItemClick(card.item)"
                @keydown.enter.self="handleItemClick(card.item)"
              >
                <RIcon
                  :name="card.linked ? 'ri-links-fill' : 'ri-message-3-line'"
                  class="notif-card__icon"
                />

                <div class="notif-card__info">
                  <h4 class="notif-card__title">{{ card.title }}</h4>
                  <p class="notif-card__text">{{ card.message }}</p>
                  <time class="notif-card__date">
                    {{ formatDateDiff(card.item.CreatedAt) }}
                  </time>
                </div>

                <span v-if="!card.item.IsRead" class="notif-card__unread">
                  <span class="sr-only">{{ tc('unread') }}</span>
                </span>

                <div class="notif-card__delete" @click.stop>
                  <!-- <RTooltip :text="tc('delete')" side="left">
                    <button
                      type="button"
                      :disabled="deletingIds?.has(card.item.Id)"
                      :aria-label="tc('delete')"
                      @click="confirmDelete(card.item)"
                    >
                      <RIcon name="ri-delete-bin-3-line" />
                    </button>
                  </RTooltip> -->
                  <RBtns :threeDotOnly="true" iconThreeDot='ri-more-2-fill' :data="getDropdownItems(card.item)"/>
                </div>
              </article>
            </template>

            <!-- empty -->
            <div v-if="isEmpty" class="notif-empty">
              <div class="notif-empty__icon">
                <RIcon name="ri-notification-3-fill" />
              </div>
              <p class="notif-empty__title">{{ emptyTitle }}</p>
              <p class="notif-empty__text">
                {{ tc('message_no_notification') }}
              </p>
            </div>
          </div>

          <Transition name="notif-top">
            <button
              v-if="showTop"
              type="button"
              class="notif-top"
              :aria-label="tc('scroll_to_top')"
              @click="scrollToTop"
            >
              <RIcon name="ri-arrow-up-line" />
            </button>
          </Transition>
        </div>
      </div>
    </template>
    <template #footer>
      
    </template>
  </USlideover>
</template>

<script setup>
import linkConfig from '../assets/json/data_notification_link.json'

// api.* values are plain strings; query strings are added here
const { api } = helper()

const PAGE_SIZE = 20
const POLL_MS = 30_000
const LOAD_MORE_PX = 320
const SCROLL_TOP_PX = 400
const JUST_NOW_MINUTES = 5

const TYPE_KEYS = {
  WEBAPP: 'webApp',
  WEB: 'web',
  PUSH: 'push',
  EMAIL: 'email',
  COMMENT: 'comment',
  MENTION: 'mention',
  LIKE: 'like',
  FOLLOW: 'follow',
  SYSTEM: 'system',
}

const { t, te, locale } = useI18n()
const toast = useToast()
const route = useRoute()
const localePath = useLocalePath()
const menuStore = useMenuStore()
const unreadStore = useUnreadNotification()
const confirmStore = useConfirmStore()
const systemMode = useModeStore()
const pageStores = [
  useRTableDataStore(),
  useRChipDataStore(),
  useRSlideDataStore(),
]

const isOpen = defineModel({ type: Boolean, default: false })

const slideoverUi = computed(() => {
  const ui = {
    header: 'ui_header',
    body: 'ui_body',
    overlay: 'ui_overlay',
    // content: 'rty-notification border-0 ring-0 outline-none shadow-none w-full max-w-[340px] max-[590px]:max-w-full',
    content: 'rty-notification',
    base: 'ui_base',
    default: 'ui_default',
    container: 'ui_container',
    wrapper: 'ui_wrapper',
    overlay: 'ui_overlay',
    close: 'ui_close'
  }
  return ui
})
/*
  max-w-[340px]          Maximum width: 340px
  max-[590px]:max-w-full  When screen width <= 590px, maximum width: 100%
*/
// keep the panel open while a confirm dialog is used
const confirming = ref(false)

const activeTab = ref('all')
const notifications = ref([])
const announcements = ref([])
const typeRules = ref([])
const linkRules = ref([])
const metaLoaded = ref(false)

const ready = ref(false)
const notificationLoading = ref(false)
const announcementLoading = ref(false)
const announcementLoadingMore = ref(false)
const hasMoreAnnouncements = ref(false)
const markAllLoading = ref(false)
const deleteAllLoading = ref(false)
const markingReadIds = ref(new Set())
const deletingIds = ref(new Set())
const announcementActionIds = ref(new Set())
const expandedIds = ref(new Set())
const readIds = ref(new Set())
const acknowledgedIds = ref(new Set())
const now = ref(Date.now())
const searchQuery = ref('')
const listRef = ref(null)
const showTop = ref(false)

let notificationSeq = 0
let announcementSeq = 0
let pollTimer = null

// missing key -> readable text ("mark_all_read" -> "Mark all read")
const tc = (key) => {
  if (te(key)) return t(key)
  return String(key)
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (c) => c.toUpperCase())
}

const bellIcon = computed(() => {
  const mode = systemMode.isDark ? 'dark' : 'light'
  return `/img/imgNotification/${mode}_icon_notification.svg`
})

// ── Counts ──
const notificationUnreadCount = computed(() =>
  Math.max(0, Number(unreadStore.total) || 0),
)
const announcementUnreadCount = computed(() =>
  announcements.value.filter((i) => !isAnnouncementRead(i)).length,
)
const unreadCount = computed(
  () => notificationUnreadCount.value + announcementUnreadCount.value,
)
const formatCount = (n) => (n > 99 ? '99+' : String(n))

const tabs = computed(() => [
  { value: 'all', label: tc('all'), count: 0 },
  { value: 'read', label: tc('read'), count: 0 },
  {
    value: 'unread',
    label: tc('unread'),
    count: notificationUnreadCount.value,
  },
  {
    value: 'announcements',
    label: tc('announcements'),
    count: announcementUnreadCount.value,
  },
])

// ── Lists (search is client-side, over loaded items) ──
const isAnnouncementTab = computed(
  () => activeTab.value === 'announcements',
)

const matches = (...fields) => {
  const q = searchQuery.value.toLowerCase()
  return !q || fields.some((f) =>
    String(f ?? '').toLowerCase().includes(q),
  )
}

const inTab = (item) => {
  if (activeTab.value === 'read') return !!item.IsRead
  if (activeTab.value === 'unread') return !item.IsRead
  return true
}

const cards = computed(() =>
  notifications.value
    .filter(inTab)
    .map((item) => ({
      item,
      title: titleOf(item),
      message: messageOf(item),
      linked: !!resolveLink(item)
    }))
    .filter((card) => matches(card.title, card.message)),
)

const filteredAnnouncements = computed(() =>
  announcements.value.filter((i) => matches(i.Title, i.Code, i.Summary)),
)

const loadingActive = computed(() =>
  isAnnouncementTab.value
    ? announcementLoading.value
    : notificationLoading.value,
)

const isEmpty = computed(() => {
  if (loadingActive.value) return false
  const list = isAnnouncementTab.value ? filteredAnnouncements : cards
  return !list.value.length
})

const emptyTitle = computed(() => {
  if (searchQuery.value) return tc('noSearchResults')
  if (activeTab.value === 'unread') return tc('noUnreadNotifications')
  if (isAnnouncementTab.value) return tc('noAnnouncements')
  return tc('no_notifications')
})

// ── Header menu (RBtns) ──
const headerMenu = computed(() => {
  if (isAnnouncementTab.value) return []
  const menu = []
  if (notifications.value.length && !deleteAllLoading.value) {
    menu.push({
      type: 'delete',
      label: tc('delete_all'),
      icon: 'ri-delete-bin-3-line',
      click: confirmDeleteAll,
    })
  }
  if (notificationUnreadCount.value && !markAllLoading.value) {
    menu.push({
      type: 'eye',
      label: tc('mark_all_read'),
      icon: 'ri-eye-line',
      click: markAllAsRead,
    })
  }
  return menu
})

// ── Http: useHttp returns refs { data, error } ──
async function http(url, options = {}) {
  try {
    const { data, error } = await useHttp(url, options)
    if (error.value) return { ok: false, error: error.value }
    return { ok: true, data: data.value ?? null }
  } catch (error) {
    return { ok: false, error }
  }
}

const errorMessage = (error, key) =>
  error?.Message || error?.data?.Message || error?.message || tc(key)
const errorMessageDesc = (error, key) =>
  error?.Details?.Message || error?.data?.Details?.Message || error?.Details || tc(key)

const failToast = (res, key) =>
  toast.add({ color: 'error', title: errorMessage(res.error, key), description: errorMessageDesc(res.error, key) })

const successToast = (res, key) =>
  toast.add({ color: 'success', title: res.data?.Message ?? tc(key) })

function toList(payload) {
  const list = payload?.Data ?? payload?.data ?? payload
  return Array.isArray(list) ? list : []
}

function toAnnouncementList(payload) {
  const list =
    payload?.Items ?? payload?.Data?.Items ?? payload?.Data ?? payload
  return Array.isArray(list) ? list : []
}

// ── Text and dates ──
function textFromHtml(value) {
  if (!value) return ''
  let text = String(value)
  if (import.meta.client) {
    const doc = new DOMParser().parseFromString(text, 'text/html')
    text = doc.body.textContent || ''
  } else {
    text = text.replace(/<[^>]*>/g, ' ')
  }
  return text.replace(/\s+/g, ' ').trim()
}

const announcementText = (item) =>
  textFromHtml(item?.Content) || item?.Summary || ''

const announcementDate = (item) =>
  item.PublishedAt || item.PublishAt || item.CreatedAt

function formatDate(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const today = new Date(now.value)
  if (date.toDateString() !== today.toDateString()) {
    return date.toLocaleString(locale.value, {
      dateStyle: 'medium',
      timeStyle: 'medium',
    })
  }

  const minutes = (now.value - date.getTime()) / 60_000
  if (minutes <= JUST_NOW_MINUTES) return tc('just_now')

  const time = date.toLocaleTimeString(locale.value, {
    hour: '2-digit',
    minute: '2-digit',
  })
  return `${tc('today')} ${time}`
}

// ── Notification fields (see API response) ──
function typeLabel(item) {
  const rule = typeRules.value.find(
    (r) => Number(r.Id) === Number(item?.TypeId),
  )
  if (rule?.Name || rule?.NameEn) return rule.Name || rule.NameEn

  const type = item?.Type
  const code = String(
    item?.TypeCode ||
      type?.Code ||
      (typeof type === 'string' ? type : '') ||
      rule?.Code ||
      '',
  ).toUpperCase()

  if (TYPE_KEYS[code]) return tc(TYPE_KEYS[code])
  return code || tc('notification')
}

function titleOf(item) {
  const km = locale.value.startsWith('km')
  const title = km
    ? item.TitleKhmer || item.TitleEnglish
    : item.TitleEnglish || item.TitleKhmer
  return title || typeLabel(item)
}

const messageOf = (item) =>
  item.Message || item.Data?.Title || ruleFor(item)?.Title || ''

// ── Routing: local JSON + GET /notifications/links ──
const linkMap = computed(() => {
  const map = new Map()
  for (const rule of [...linkConfig, ...linkRules.value]) {
    const key = String(rule?.ReferenceType || '').toUpperCase()
    // later entries (backend) override the local file
    if (key && rule.Link) map.set(key, rule)
  }
  return map
})

const referenceTypeOf = (item) =>
  String(
    item?.SubjectType ||
      item?.Data?.ReferenceType ||
      item?.ReferenceType ||
      '',
  ).toUpperCase()

const ruleFor = (item) => linkMap.value.get(referenceTypeOf(item))

// every Link is relative to its module: /content + /novel_setup/novel
const rulePath = (rule) =>
  rule.LinkModule ? `/${rule.LinkModule}${rule.Link}` : rule.Link

// the menu store only holds modules the user can see
function moduleAllowed(name) {
  console.log("moduleAllowed name------ ", name)
  const modules = menuStore.getData ?? []
  if (!name || !modules.length) return true
  const target = String(name).toLowerCase()
  return modules.some((m) => String(m.title).toLowerCase() === target)
}

function resolveLink(item) {
  console.log("resolve link itme click ------ ", item)
  if (!import.meta.client) return null
  const rule = ruleFor(item)
  const explicit = item.Data?.ActionUrl || item.ActionUrl
  const raw = explicit || (rule && rulePath(rule))
  if (typeof raw !== 'string' || !raw) return null
  if (!explicit && !moduleAllowed(rule.LinkModule)) return null

  const id =
    item.SubjectId ??
    item.ReferenceId ??
    item.Data?.ReferenceId ??
    item.Data?.Id
  const safeId = encodeURIComponent(id ?? '')
  const filled = raw
    .replace(/\{(?:id|Id|ReferenceId|SubjectId)\}/g, safeId)
    .replace(/:(?:id|Id|ReferenceId|SubjectId)\b/g, safeId)

  let url
  try {
    url = new URL(filled, window.location.origin)
  } catch {
    return null
  }
  // never leave the app
  if (url.origin !== window.location.origin) return null

  // hooks for the target page: highlight target and flow
  const query = Object.fromEntries(url.searchParams)
  if (id != null) {
    query.ReferenceType = referenceTypeOf(item)
    query.ReferenceId = id
  }
  if (rule?.IsRequest) query.Mode = 'request'
  if (rule?.IsApprove) query.Mode = 'approve'

  const path = explicit ? url.pathname : localePath(url.pathname)
  return { path, query, hash: url.hash }
}

function handleItemClick(item) {
  if (!item.IsRead) markAsRead(item.Id)

  const link = resolveLink(item)
  if (!link) return
  isOpen.value = false
  // same as a sidebar click: no stale table / slide state
  pageStores.forEach((s) => s.clearAllData())
  return
  navigateTo(link)
}

// ── Sets (immutable updates keep the template reactive) ──
function addToSet(setRef, id) {
  setRef.value = new Set(setRef.value).add(id)
}

function removeFromSet(setRef, id) {
  const next = new Set(setRef.value)
  next.delete(id)
  setRef.value = next
}

// ── Announcement state ──
const isAnnouncementRead = (item) =>
  Boolean(
    item?.IsRead ||
      item?.HasRead ||
      item?.ReadAt ||
      item?.FirstViewedAt ||
      readIds.value?.has(item?.Id),
  )

const isAcknowledged = (item) =>
  Boolean(
    item?.IsAcknowledged ||
      item?.AcknowledgedAt ||
      acknowledgedIds.value?.has(item?.Id),
  )

const needsAcknowledge = (item) =>
  item.RequiresAcknowledgement && !isAcknowledged(item)

const isUrgent = (item) => ['HIGH', 'URGENT'].includes(item.Priority)

function askConfirm({ title, description, type, confirmText }) {
  confirming.value = true
  return new Promise((resolve) => {
    const done = (result) => {
      // wait for the closing click before re-enabling dismiss
      setTimeout(() => (confirming.value = false))
      resolve(result)
    }
    confirmStore.show({
      title,
      description,
      type,
      confirmText,
      cancelText: tc('cancel'),
      onConfirm: () => done(true),
      onCancel: () => done(false),
    })
  })
}

// ── Loading ──
const refreshCounts = () =>
  Promise.allSettled([
    unreadStore.getData(),
    // unreadStore.getByAppModes(),
  ])

async function loadMeta() {
  if (metaLoaded.value) return
  const [types, links] = await Promise.all([
    http(api.notification.types, { method: 'get' }),
    http(api.notification.links, { method: 'get' }),
  ])
  if (types.ok) typeRules.value = toList(types.data)
  if (links.ok) linkRules.value = toList(links.data)
  // retry on the next open if one failed
  metaLoaded.value = types.ok && links.ok
}

async function fetchNotifications({ silent = false } = {}) {
  const seq = ++notificationSeq
  if (!silent) notificationLoading.value = true

  const res = await http(api.notification.list, {
    method: 'post',
    data: { UnreadOnly: activeTab.value === 'unread' },
  })
  // a newer request owns the state
  if (seq !== notificationSeq) return

  notificationLoading.value = false
  ready.value = true
  if (res.ok) notifications.value = toList(res.data)
  else if (!silent) failToast(res, 'loadFailed')
}

async function fetchAnnouncements({
  append = false,
  silent = false,
} = {}) {
  const busy = announcementLoadingMore.value
  if (append && (busy || !hasMoreAnnouncements.value)) return

  const seq = ++announcementSeq
  if (append) announcementLoadingMore.value = true
  else if (!silent) announcementLoading.value = true

  // POST /announcements/visible?skip=&limit=
  const skip = append ? announcements.value.length : 0
  const base = api.notification.announcement.visible
  const res = await http(`${base}?skip=${skip}&limit=${PAGE_SIZE}`, {
    method: 'post',
  })
  if (seq !== announcementSeq) return

  announcementLoading.value = false
  announcementLoadingMore.value = false
  if (!res.ok) {
    if (!silent) failToast(res, 'loadFailed')
    return
  }

  const items = toAnnouncementList(res.data)
  if (append) {
    const known = new Set(announcements.value.map((i) => i.Id))
    const fresh = items.filter((i) => !known?.has(i.Id))
    announcements.value = [...announcements.value, ...fresh]
  } else {
    announcements.value = items
  }
  hasMoreAnnouncements.value = items.length >= PAGE_SIZE
}

const refreshActive = (silent = false) =>
  isAnnouncementTab.value
    ? fetchAnnouncements({ silent })
    : fetchNotifications({ silent })

function setTab(tab) {
  if (tab === activeTab.value) return
  activeTab.value = tab
  searchQuery.value = ''
  scrollToTop()
  refreshActive()
}

// ── Scroll ──
function onScroll({ target }) {
  const { scrollTop, scrollHeight, clientHeight } = target
  showTop.value = scrollTop >= SCROLL_TOP_PX

  const bottom = scrollHeight - scrollTop - clientHeight
  if (isAnnouncementTab.value && bottom < LOAD_MORE_PX) {
    fetchAnnouncements({ append: true })
  }
}

function scrollToTop() {
  listRef.value?.scrollTo({ top: 0, behavior: 'smooth' })
}

// ── Notification actions ──
async function markAsRead(d) {
  if (markingReadIds.value?.has(d.Id)) return
  addToSet(markingReadIds, d?.Id)

  const res = await http(api.notification.markAsRead, {
    method: 'post',
    data: { NotifId: d.Id },
  })
  removeFromSet(markingReadIds, d.Id)
  if (!res.ok) return failToast(res, 'markAsReadFailed')

  const ReadAt = new Date().toISOString()
  notifications.value = notifications.value.map((i) =>
    i.Id === d.Id ? { ...i, IsRead: 1, ReadAt } : i,
  )
  refreshCounts()
}

async function markAllAsRead() {
  if (markAllLoading.value) return
  const confirmed = await askConfirm({
    title: tc('mark_all_read'),
    description: tc('markAllReadConfirm'),
    type: 'warning',
    confirmText: tc('mark_all_read'),
  })
  if (!confirmed) return

  markAllLoading.value = true
  const res = await http(api.notification.markAllAsRead, {
    method: 'post',
  })
  markAllLoading.value = false
  if (!res.ok) return failToast(res, 'markAllReadFailed')

  notifications.value = notifications.value.map((i) => ({
    ...i,
    IsRead: 1,
  }))
  successToast(res, 'all_marked_as_read')
  refreshCounts()
}

const getDropdownItems = (notification) => [
  {
    type: 'eye',
    label: notification?.IsRead == 1
      ? t('mark_as_unread')
      : t('mark_as_read'),
    icon: notification?.IsRead == 1
      ? 'i-heroicons-eye-slash'
      : 'i-heroicons-eye',
    color: 'eye',
    click: () => markAsRead(notification)
  },
  {
    type: 'delete',
    color: 'delete',
    label: t('delete'),
    icon: 'i-heroicons-trash',
    click: () => confirmDelete(notification)
  }
]

async function confirmDelete(item) {
  const confirmed = await askConfirm({
    title: tc('delete_notification'),
    description: titleOf(item),
    type: 'delete',
    confirmText: tc('delete'),
  })
  if (!confirmed) return

  const { Id } = item
  addToSet(deletingIds, Id)
  // GET /notification/delete?Id=
  const url = `${api.notification.delete}?Id=${encodeURIComponent(Id)}`
  const res = await http(url, { method: 'get' })
  removeFromSet(deletingIds, Id)
  if (!res.ok) return failToast(res, 'deleteFailed')

  notifications.value = notifications.value.filter((i) => i.Id !== Id)
  successToast(res, 'deleted')
  refreshCounts()
}

async function confirmDeleteAll() {
  const confirmed = await askConfirm({
    title: tc('delete_all_notifications'),
    description: tc(
      'are_you_sure_you_want_to_delete_all_notifications',
    ),
    type: 'delete',
    confirmText: tc('delete_all'),
  })
  if (!confirmed) return

  deleteAllLoading.value = true
  const res = await http(api.notification.deleteAll, { method: 'get' })
  deleteAllLoading.value = false
  if (!res.ok) return failToast(res, 'deleteAllFailed')

  notifications.value = []
  showTop.value = false
  successToast(res, 'allDeleted')
  refreshCounts()
}

// ── Announcement actions ──
async function postAnnouncement(url, item, failKey) {
  if (announcementActionIds.value?.has(item.Id)) return false
  addToSet(announcementActionIds, item.Id)

  const res = await http(url, {
    method: 'post',
    data: { Id: item.Id },
  })
  removeFromSet(announcementActionIds, item.Id)
  if (!res.ok) failToast(res, failKey)
  return res.ok
}

function patchAnnouncement(id, patch) {
  addToSet(readIds, id)
  announcements.value = announcements.value.map((i) =>
    i.Id === id ? { ...i, ...patch, IsRead: 1 } : i,
  )
}

async function markAnnouncementRead(item) {
  if (isAnnouncementRead(item)) return
  const url = api.notification.announcement.read
  const ok = await postAnnouncement(url, item, 'markAsReadFailed')
  if (ok) patchAnnouncement(item.Id, {})
}

async function acknowledgeAnnouncement(item) {
  if (isAcknowledged(item)) return
  const url = api.notification.announcement.acknowledge
  const ok = await postAnnouncement(url, item, 'acknowledgeFailed')
  if (!ok) return

  addToSet(acknowledgedIds, item.Id)
  patchAnnouncement(item.Id, {
    IsAcknowledged: 1,
    AcknowledgedAt: new Date().toISOString(),
  })
}

function openAnnouncement(item) {
  if (expandedIds.value?.has(item.Id)) {
    removeFromSet(expandedIds, item.Id)
  } else {
    addToSet(expandedIds, item.Id)
  }
  markAnnouncementRead(item)
}

// ── Lifecycle ──
// app.vue also refreshes counts on FCM / tab return
function poll() {
  if (document.hidden) return
  now.value = Date.now()
  refreshCounts()

  // keep loaded pages while the user is reading them
  const paged = announcements.value.length > PAGE_SIZE
  if (!isOpen.value || !paged) fetchAnnouncements({ silent: true })

  if (isOpen.value && !isAnnouncementTab.value) {
    fetchNotifications({ silent: true })
  }
}

onMounted(() => {
  loadMeta()
  refreshCounts()
  fetchAnnouncements({ silent: true })
  pollTimer = window.setInterval(poll, POLL_MS)
})

onBeforeUnmount(() => {
  window.clearInterval(pollTimer)
  // ignore late responses
  notificationSeq++
  announcementSeq++
})

watch(isOpen, (open) => {
  if (!open) return
  confirming.value = false
  now.value = Date.now()
  showTop.value = false
  loadMeta()
  refreshCounts()
  refreshActive()
})

// a push arrived while the panel is open
watch(notificationUnreadCount, (next, previous) => {
  if (!isOpen.value || isAnnouncementTab.value) return
  if (next > previous) fetchNotifications({ silent: true })
})

watch(
  () => route.fullPath,
  () => {
    isOpen.value = false
  },
)
</script>

<style lang="scss">
$primary: var(--color-primary, #ff8c42);
$danger: #e1341e;
$surface: var(--bg-surface, #ffffff);
$card: var(--bg-surface-secondary, rgba(133, 129, 127, 0.08));
$hover: var(--c-hover, rgba(133, 129, 127, 0.14));
$text: var(--c-text, #1a1510);
$muted: var(--color-sub-text, #8a7f72);
$ease: 0.25s ease-in-out;
$mobile: 768px;

%reset-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}
.noti-shadow {
  box-shadow: 0px 0px 30px #00000015;
}

.dark {
  .noti-shadow {
    box-shadow: 0px 0px 30px #00000027;
  }
}
/* ── bell ── */
.notif-bell {
  @extend %reset-btn;
  position: relative;
  width: 26px;
  height: 26px;

  img { height: 18px; }

  &__dot {
    position: absolute;
    top: 2px;
    right: 2px;
    width: 10px !important;
    height: 10px !important;
    border: 2px solid $surface;
    border-radius: 50%;
    background: $danger;
    animation: pop $ease;
  }

  &__unreadCount{
    position: absolute;
    top: 2px;
    right: 2px;
    animation: pop $ease;
    font-size: 10px;
    color: $danger
  }
}

@keyframes pop {
  from { transform: scale(0); }
  to { transform: scale(1); }
}

/* ── header ── */
.notif-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  border: none;
}

.rty-notification {
  border: none !important;
  border-width: 0 !important;
  outline: none !important;
  // box-shadow: none !important;
  background-color: var(--bg-content) !important;
  box-shadow: -4px 0 12px rgba(0, 0, 0, 0.02);
  // box-shadow:
  // -4px 0 4px rgb(0 0 0 / 0.06),
  // -10px 0 10px rgb(0 0 0 / 0.05),
  // -8px 2px 8px rgb(0 0 0 / 0.06);
}

.nav-width-noti {
  max-width: 395px !important;

  @media (max-width: 540px) {
    max-width: 100% !important;
  }
}

.notif-header {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  padding: 25px 25px 0;

  &__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 32px;
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    color: $text;
    font-size: 16px;
    font-weight: 500;
    user-select: none;
  }

  &__badge {
    padding: 0 6px;
    border-radius: 6px;
    background: $danger;
    color: #fff;
    font-size: 10px;
    line-height: 16px;
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__back,
  &__close {
    @extend %reset-btn;
    color: $text;
    font-size: 17px;
  }

  &__back { display: none; }

  &__skeletons {
    display: flex;
    gap: 6px;
  }
}

.notif-tab__count {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: $primary;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  line-height: 18px;
  text-align: center;
}

.notif-search {
  width: 100%;

  :deep(input) {
    height: 45px;
    border-radius: 14px;
    background: $card;
    font-size: 13px;
  }
}

/* ── list ── */
.notif-body {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.notif-list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 16px;
  min-height: 0;
  padding: 16px 25px 40px 25px;
  overflow-y: auto;
}

.notif-card {
  position: relative;
  display: flex;
  flex-shrink: 0;
  gap: 12px;
  padding: 20px;
  border-radius: 16px;
  background: $card;
  transition: background-color $ease;

  &[tabindex] { cursor: pointer; }
  &--link:hover { background: $hover; }

  &:focus-visible {
    outline: 2px solid $primary;
    outline-offset: -2px;
  }

  &__icon {
    flex-shrink: 0;
    color: $primary;
    font-size: 17px;
  }

  &__info {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    padding-right: 12px;
  }

  &__title {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin: 0;
    color: $text;
    font-size: 13px;
    font-weight: 500;
  }

  &__text {
    margin: 0;
    color: $muted;
    font-size: 12px;
    line-height: 1.55;
    overflow-wrap: anywhere;

    &--full { color: $text; }
  }

  &__date {
    padding-right: 20px;
    color: $muted;
    font-size: 11px;
  }

  &__unread {
    position: absolute;
    top: 20px;
    right: 20px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: $danger;
  }

  &__delete {
    position: absolute;
    right: 20px;
    bottom: 16px;
    opacity: 0;
    transition: opacity $ease;

    button {
      @extend %reset-btn;
      width: 20px;
      height: 20px;
      color: $danger;
      font-size: 14px;

      &:disabled { opacity: 0.4; }
    }
  }

  &:hover &__delete,
  &:focus-within &__delete { opacity: 1; }

  &__links {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }
}

.notif-link {
  @extend %reset-btn;
  color: $muted;
  font-size: 11px;
  font-weight: 600;

  &--accent { color: $primary; }
  &:disabled { opacity: 0.5; }
}

.notif-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border-radius: 999px;
  background: rgba(139, 92, 246, 0.14);
  color: #8b5cf6;
  font-size: 9px;
  font-weight: 800;
  text-transform: uppercase;

  &--danger {
    background: rgba(239, 68, 68, 0.14);
    color: #ef4444;
  }

  &--done {
    background: rgba(16, 185, 129, 0.14);
    color: #10b981;
  }
}

/* ── empty ── */
.notif-empty {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding-bottom: 70px;
  text-align: center;
  animation: fade $ease;

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 60px;
    height: 60px;
    margin-bottom: 8px;
    border-radius: 24px;
    background: $card;
    color: $primary;
    font-size: 22px;
  }

  &__title,
  &__text { margin: 0; }

  &__title {
    color: $text;
    font-size: 14px;
    font-weight: 500;
  }

  &__text {
    color: $muted;
    font-size: 13px;
  }
}

@keyframes fade {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* ── scroll to top ── */
.notif-top {
  @extend %reset-btn;
  position: absolute;
  bottom: 6px;
  left: calc(50% - 15px);
  width: 30px;
  height: 30px;
  border-radius: 12px;
  background: $surface;
  color: $primary;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);
}

.notif-top-enter-active,
.notif-top-leave-active {
  transition: opacity $ease, transform $ease;
}

.notif-top-enter-from,
.notif-top-leave-to {
  opacity: 0;
  transform: translateY(12px);
}

/* ── skeletons ── */
.notif-skel {
  &--tab { width: 58px; height: 32px; border-radius: 10px; }
  &--search { width: 100%; height: 45px; border-radius: 14px; }
  &--icon { width: 14px; height: 14px; border-radius: 50%; }
  &--title { width: 100px; height: 12px; }
  &--line { width: 100%; height: 9px; }
  &--half { width: 50%; height: 9px; }
  &--date { width: 60px; height: 6px; }
}

/* ── mobile: back arrow, centred title ── */
@media (max-width: $mobile) {
  .notif-header {
    &__top {
      display: grid;
      grid-template-columns: 32px 1fr 32px;
    }

    &__back { display: inline-flex; }
    &__title { justify-content: center; }
    &__close { display: none; }
  }

  .notif-card__delete { opacity: 1; }
}

@media (max-width: 540px) {
  .notif-header { padding: 20px 20px 0; }
  .notif-list { padding-left: 20px; }
}
</style>