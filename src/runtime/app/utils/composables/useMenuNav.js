// app/composables/useMenuNav.js
// ONE menu model for AppSidebar, MobileDrawer and MobileBottomNav.
// Menu data and hrefs are language-free ("/file_system/explorer"); the route is "/km/…".
// Everything here COMPARES on the bare path; localePath() adds the prefix only when linking.
export function useMenuNav({ collapsed = ref(false) } = {}) {
  const route = useRoute()
  const router = useRouter()
  const { t, te, locales } = useI18n()
  const localePath = useLocalePath()
  const menuStore = useMenuStore()

  onMounted(() => {
    if (!menuStore.data?.length) menuStore.get()
  })

  // ── Paths ──
  const lower = (v) => String(v || '').toLowerCase()
  const stripLocale = (path) => {
    const segs = String(path || '').split('?')[0].split('/').filter(Boolean)
    if (locales.value.some((l) => (l.code ?? l) === segs[0])) segs.shift()
    return segs
  }
  const barePath = computed(() => `/${stripLocale(route.path).join('/')}`)
  const base = computed(() => lower(stripLocale(route.path)[0])) // "file_explorer_management"
  const known = computed(() => new Set((menuStore.data || []).map((g) => lower(g.title))))

  // Module-relative hrefs ("/file_system/explorer") get the current module prepended.
  const resolveHref = (item) => {
    const raw = typeof item === 'string' ? item : item?.href ?? item?.to ?? ''
    if (!raw || raw === '#') return ''
    const segs = stripLocale(raw)
    if (base.value && lower(segs[0]) !== base.value && !known.value.has(lower(segs[0]))) {
      segs.unshift(base.value)
    }
    return `/${segs.join('/')}`
  }

  // ── Nav model ──
  const humanize = (k) => String(k).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  const toNode = (i) => ({
    raw: i,
    key: i?.key ?? i?.id ?? i?.title ?? '',
    label: te(i.title) ? t(i.title) : humanize(i.title ?? ''),
    href: resolveHref(i),
  })

  const items = computed(() => {
    const mod = (menuStore.data || []).find((g) => lower(g.title) === base.value)
    if (!mod || mod.noMenu) return []
    return (mod.menu || [])
      .filter((i) => !i.isGroup)
      .map((i) => ({ ...toNode(i), icon: i.icon, children: (i.children ?? []).map(toNode) }))
      .filter((i) => i.children.length || i.href)
  })

  // Highlight moves on click, before the next page finishes loading.
  const pendingPath = ref(null)
  const pendingParent = ref(null)
  const stop = router.afterEach(() => (pendingPath.value = pendingParent.value = null))
  onBeforeUnmount(stop)

  const isMatch = (path, href) => !!href && (path === href || path.startsWith(`${href}/`))

  const sideMenu = computed(() => {
    const current = pendingPath.value ?? barePath.value
    const selected = pendingParent.value
    // longest matching href wins → exactly one best link (detail pages still highlight their list)
    const best = items.value
      .flatMap((i) => [i.href, ...i.children.map((c) => c.href)])
      .filter((h) => isMatch(current, h))
      .reduce((a, h) => (h.length > a.length ? h : a), '')

    return items.value.map((it) => {
      const children = it.children.map((c) => ({
        ...c,
        active: (!selected || selected === it.key) && !!best && c.href === best,
      }))
      const hit = !!best && it.href === best
      const active = selected
        ? selected === it.key
        : it.children.length
          ? hit || children.some((c) => c.active)
          : hit
      return { ...it, children, active }
    })
  })

  // ── Accordion: one parent open at a time ──
  const openKey = ref(null)
  const activeParentKey = computed(
    () => sideMenu.value.find((i) => i.children.length && i.active)?.key ?? null,
  )
  watch(
    [barePath, activeParentKey, collapsed],
    () => (openKey.value = collapsed.value ? null : activeParentKey.value ?? openKey.value),
    { immediate: true },
  )

  // ── Clicks ──
  const onLinkClick = (link) => {
    pendingParent.value = null
    pendingPath.value = link.href
  }

  // navigate=true  (sidebar): go to the first child AND toggle.
  // navigate=false (drawer) : only toggle, so the children stay visible to pick from.
  const onParentClick = (item, navigate = true) => {
    const target = navigate ? item.children[0]?.href : null
    if (target) {
      pendingParent.value = item.key
      pendingPath.value = target
      router.push(localePath(target))
    }
    if (!collapsed.value) openKey.value = openKey.value === item.key ? null : item.key
  }

  return { sideMenu, openKey, onParentClick, onLinkClick }
}
