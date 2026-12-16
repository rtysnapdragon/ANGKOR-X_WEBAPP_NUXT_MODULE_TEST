
const { api } = helper()
const EMPTY = new Set()

/** Non-RBAC permission configuration endpoints. */
export const PERMISSION_URLS = {
  meta: api.cms.meta,
  auditLogs: api.cms.auditLogs,
}

/** Flatten permission codes from metadata. */
export function permissionCodes(meta) {
  if (!meta?.Resources?.length) return []

  const codes = new Set()

  for (const resource of meta.Resources) {
    for (const code of Object.values(resource.Permissions ?? {})) {
      codes.add(code)
    }
  }

  return [...codes]
}

/** Remove empty query values. */
function tidy(params) {
  if (!params) return undefined

  const out = {}

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue
    out[key] = value
  }

  return Object.keys(out).length ? out : undefined
}

export function usePermissionConfig() {
  // ── RBAC state ──────────────────────────────────────
  const context = useState("rty-cms-context", () => null)
  const manifest = useState("rty-cms-manifest", () => null)
  const loading = useState("rty-cms-rbac-loading", () => false)
  const loaded = useState("rty-cms-rbac-loaded", () => false)

  /** All granted permission codes, including expanded wildcards. */
  const granted = computed(() => {
    const raw = context.value?.Permissions
    if (!raw?.length) return EMPTY

    const out = new Set()

    for (const code of raw) {
      out.add(code)

      if (code.endsWith("*")) {
        const prefix = code.slice(0, -1)

        for (const known of knownCodes.value) {
          if (known.startsWith(prefix)) out.add(known)
        }
      }
    }

    return out
  })

  /** Permission codes defined by the manifest. */
  const knownCodes = computed(() => {
    if (!manifest.value) return []

    const codes = new Set()

    for (const resource of manifest.value.Resources ?? []) {
      for (const code of Object.values(resource.Permissions ?? {})) {
        codes.add(code)
      }
    }

    return [...codes]
  })

  const resources = computed(() => manifest.value?.Resources ?? [])
  const actions = computed(() => manifest.value?.Actions ?? {})
  const roles = computed(() => manifest.value?.Roles ?? [])

  const manifestVersion = computed(
    () => context.value?.ManifestVersion ?? manifest.value?.ManifestVersion ?? "",
  )

  const manifestHash = computed(
    () => context.value?.ManifestHash ?? manifest.value?.ManifestHash ?? "",
  )

  const drifted = computed(
    () => context.value?.ManifestHash !== manifestHash.value && Boolean(context.value),
  )

  const isSuperuser = computed(() => Boolean(context.value?.IsSuperuser))
  const isAuthenticated = computed(() => Boolean(context.value?.Id))
  const roleCodes = computed(() => context.value?.Roles ?? [])

  const hasRole = (code) => roleCodes.value.includes(code)

  const isSystemRole = (code) =>
    roles.value.find((r) => r.Code === code)?.IsSystem ?? false

  function resourceByName(name) {
    return resources.value.find(
      (r) => r.Resource === name || r.Code === name,
    )
  }

  /** Check whether the user holds a permission. */
  function can(code) {
    if (!code) return false
    if (isSuperuser.value) return true

    return granted.value?.has(code)
  }

  function canAny(codes) {
    if (!codes?.length) return true
    return codes.some((code) => can(code))
  }

  function canAll(codes) {
    if (!codes?.length) return true
    return codes.every((code) => can(code))
  }

  function canAccess(resource) {
    if (!resource) return false
    if (isSuperuser.value) return true

    return Object.values(resource.Permissions ?? {}).some(
      (code) => granted.value?.has(code),
    )
  }

  function canAction(resource, action) {
    return can(resource?.Permissions?.[action])
  }

  function codeFor(module, resource, action) {
    return `${module}.${resource}.${action}`
  }

  function actionMeta(action) {
    return actions.value[action]
  }

  function allowedActions(resource) {
    if (!resource) return []

    return (resource.Actions ?? [])
      .map((action) => action.Code)
      .filter((code) => canAction(resource, code))
  }

  /** POST-only API request. */
  async function post(path, payload) {
    const data = tidy(payload)

    const res = await useHttp(
      path,
      data ? { method: "POST", data } : { method: "POST", data: {} },
    )

    return {
      data: res.data,
      error: res.error,
      failed: Boolean(res.error?.value),
    }
  }

  /** Load manifest and authenticated user context. */
  async function load(force = false) {
    if (loaded.value && !force) return context.value

    loading.value = true

    try {
      if (!manifest.value || force) {
        const { data = ref(null) } = await useHttp(api.rbac.manifest)

        if (data.value) {
          manifest.value = data.value
        }
      }

      const { data = ref(null), error = ref(null) } =
        await useHttp(api.rbac.me)

      if (error.value || !data.value) {
        context.value = null
        loaded.value = false
        return null
      }

      context.value = data.value

      if (context.value.ManifestVersion === manifest.value?.ManifestVersion) {
        if (context.value.Resources?.length) {
          manifest.value = {
            ...manifest.value,
            Resources: context.value.Resources,
          }
        }
      }

      loaded.value = true
      return context.value
    } finally {
      loading.value = false
    }
  }

  function reset() {
    context.value = null
    manifest.value = null
    loaded.value = false
    loading.value = false
  }

  return {
    // ── RBAC ──────────────────────────────────────────
    context,
    manifest,
    loading,
    loaded,
    granted,
    knownCodes,
    resources,
    actions,
    roles,
    roleCodes,
    manifestVersion,
    manifestHash,
    drifted,
    isSuperuser,
    isAuthenticated,
    can,
    canAny,
    canAll,
    canAccess,
    canAction,
    codeFor,
    actionMeta,
    allowedActions,
    hasRole,
    isSystemRole,
    resourceByName,
    load,
    reset,

    // ── Catalogue ─────────────────────────────────────
    urls: PERMISSION_URLS,

    meta: () => post(PERMISSION_URLS.meta),

    auditLogs: (params = {}) =>
      post(PERMISSION_URLS.auditLogs, params),

    catalogResources: async () => {
      const res = await post(PERMISSION_URLS.meta)

      return {
        data: ref(res.data.value?.Resources ?? []),
        error: res.error,
        failed: res.failed,
      }
    },

    codes: async () => {
      const res = await post(PERMISSION_URLS.meta)

      return {
        data: ref(permissionCodes(res.data.value)),
        error: res.error,
        failed: res.failed,
      }
    },
  }
}
