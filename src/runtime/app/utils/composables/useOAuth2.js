/**
 * composables/useOAuth2.js
 *
 * Google Drive connection + file explorer logic, built on the backend API:
 *   GET  /api/v1/google_drive/status     -> connection state + the public OAuth client id / scope
 *   POST /api/v1/google_drive/connect    -> full-page redirect handshake (Action=connect)
 *   POST /api/v1/google_drive/authorize  -> finishes the embedded Google popup (Action=authorize)
 *   GET  /api/v1/google_drive/list       -> browse folders and files (live Drive)
 *   GET  /api/v1/google_drive/files      -> uploads recorded in the database
 *   POST /api/v1/google_drive/upload     -> store an asset
 *   POST /api/v1/google_drive/disconnect -> drop the stored tokens
 *
 * ── Connection flow (popup / "authorization code" model) ─────────────────────────────────────
 *   1. page mounts      → prepare(): load status + the Google script, build the code client
 *   2. user clicks      → connectWithGoogle(): requestCode() runs SYNCHRONOUSLY in the click, so
 *                         the browser never blocks the popup
 *   3. Google popup     → user picks an account and grants Drive access
 *   4. callback         → state + granted scopes are verified, then the one-shot code goes to the
 *                         backend (POST authorize) which exchanges it with the client secret
 *   5. backend stores the tokens against the SIGNED-IN user; the browser never sees them
 *   6. status/list are reloaded
 *
 * Backend requirements for this to be correct:
 *   - exchange the code with redirect_uri = "postmessage" (that is what popup codes require; the
 *     request body carries it as `RedirectUri`)
 *   - bind the stored tokens to the authenticated user of the request, never to a user id in the body
 *   - on /disconnect also revoke the grant at Google (https://oauth2.googleapis.com/revoke); otherwise
 *     re-connecting does not return a new refresh token
 *   - Authorized JavaScript origins in Google Cloud must contain every origin the app runs on
 *
 * Nuxt auto-imports this by file name, so pages just call `useOAuth2()`.
 * Call `reset()` on sign-out / user switch so one user's Drive state never reaches the next.
 * 
 * ## Error: FirebaseError

```
Messaging: A problem occurred while subscribing the user to FCM: Request is missing required authentication credential. Expected OAuth 2 access token, login cookie or other valid authentication credential. See https://developers.google.com/identity/sign-in/web/devconsole-project. (messaging/token-subscribe-failed).
```

**Environment**

- runtime: `node 22.22.3`
- my-bad: `0.2.11`


 * https://developers.google.com/identity/sign-in/web/sign-in
 */

import api from "../helpers/apis"
import { useHttp } from "./http"

// Form field names expected by POST /google_drive/upload.
const UPLOAD_FILE_FIELD = "file"
const UPLOAD_FOLDER_FIELD = "folder_id"
// 0 = no client-side limit (the backend decides). Set e.g. 100 * 1024 * 1024 to reject early.
const MAX_UPLOAD_BYTES = 0

const STATUS_TTL_MS = 15_000 // status is reused for this long unless a caller forces a reload
const CONNECT_TIMEOUT_MS = 5 * 60_000 // unlock the Connect button if Google never calls back
const GIS_LOAD_TIMEOUT_MS = 10_000
const GIS_SCRIPT = "https://accounts.google.com/gsi/client"
const DRIVE_SCOPE_PREFIX = "https://www.googleapis.com/auth/drive"
// Codes issued by the popup flow must be exchanged with this redirect_uri.
const POPUP_REDIRECT_URI = "postmessage"

// ── Module state ────────────────────────────────────────────────────────────────────────────
// Per Nuxt app (= per SSR request) so concurrent requests never share an in-flight promise.
const inflightStatus = new WeakMap()

// Browser-only singletons (the Google script and the popup client exist once per page).
let gisScript = null
let codeClient = null
let pendingState = null
let connectTimer = null
const popupHandlers = { onCode: null, onError: null }
const pendingFiles = new Map() // upload id -> File (files are not serialisable, so they stay out of useState)
let uploadSeq = 0
let draining = false

// ── Helpers ─────────────────────────────────────────────────────────────────────────────────
/** Load Google Identity Services once per page, on demand. Rejects if blocked / offline. */
function loadGoogleIdentityServices() {
  if (typeof window === "undefined") return Promise.reject(new Error("Browser only"))
  if (window.google?.accounts?.oauth2) return Promise.resolve()

  if (!gisScript) {
    gisScript = new Promise((resolve, reject) => {
      const script = document.createElement("script")
      const fail = (message) => {
        gisScript = null // let the next attempt reload it
        script.remove()
        reject(new Error(message))
      }
      const timer = setTimeout(() => fail("Google Identity Services timed out"), GIS_LOAD_TIMEOUT_MS)

      script.src = GIS_SCRIPT
      script.async = true
      script.defer = true
      script.onload = () => {
        clearTimeout(timer)
        // an ad-blocker can stub the script out: it "loads" but exposes nothing
        if (window.google?.accounts?.oauth2) resolve()
        else fail("Google Identity Services is unavailable")
      }
      script.onerror = () => {
        clearTimeout(timer)
        fail("Google Identity Services failed to load")
      }
      document.head.appendChild(script)
    })
  }
  return gisScript
}

/** Unguessable value that ties the popup response to the attempt that started it. */
function randomState() {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")
}

const scopesOf = (value) => String(value ?? "").split(/\s+/).filter(Boolean)

/**
 * Google rewrites `email` / `profile` to full userinfo URIs in its response, so only the Drive
 * scopes can be compared literally. The user may untick Drive on the consent screen
 * (granular consent) — that must not be reported as "connected".
 */
function grantedDriveAccess(granted, requested) {
  const required = scopesOf(requested).filter((scope) => scope.startsWith(DRIVE_SCOPE_PREFIX))
  const given = new Set(scopesOf(granted))
  return required.every((scope) => given.has(scope))
}

/** Only ever navigate to Google's own consent screen. */
function isGoogleAuthUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === "https:" && /(^|\.)google\.com$/.test(url.hostname)
  } catch {
    return false
  }
}

const unwrap = (error) => error?.value ?? error
const errorText = (error, fallback = "") => {
  const e = unwrap(error)
  return e?.detail?.Message || e?.data?.detail?.Message || e?.error || e?.message || fallback
}
const errorStatus = (error) => {
  const e = unwrap(error)
  return e?.statusCode ?? e?.status ?? e?.response?.status ?? null
}

// ═════════════════════════════════════════════════════════════════════════════════════════════
export default function useOAuth2() {
  const toast = useToast()
  const route = useRoute()
  const router = useRouter()
  const { t } = useI18n()
  const { confirmDestructive } = useConfirm()
  const nuxtApp = useNuxtApp()

  // Calls made from Google's callback / queue loops run outside any Vue setup, so re-enter the Nuxt context.
  const http = (url, options) => nuxtApp.runWithContext(() => useHttp(url, options))

  // useState keys make this state shared: every component calling useOAuth2()
  // (the explorer page, the CloudStatus icon, ...) sees the same values.
  const status = useState("drive:status", () => /** @type {import('~/types/cms').DriveConnectionStatus | null} */ (null))
  const statusError = useState("drive:statusError", () => false)
  const statusLoadedAt = useState("drive:statusLoadedAt", () => 0)
  const folders = useState("drive:folders", () => /** @type {import('~/types/cms').DriveFolderRef[]} */ ([]))
  const files = useState("drive:files", () => /** @type {import('~/types/cms').DriveFileUploadResult[]} */ ([]))
  const storedFiles = useState("drive:storedFiles", () => /** @type {import('~/types/cms').DriveStoredFile[]} */ ([]))
  const folderId = useState("drive:folderId", () => "")
  const trail = useState("drive:trail", () => /** @type {{ id: string, name: string }[]} */ ([])) // folders below the root
  const loading = useState("drive:loading", () => true)
  const loadingFiles = useState("drive:loadingFiles", () => false)
  const connecting = useState("drive:connecting", () => false)
  const uploading = useState("drive:uploading", () => false)
  const uploadQueue = useState("drive:uploadQueue", () => /** @type {{ id: number, name: string, size: number, folderId: string, status: string, error: string }[]} */ ([]))
  // request counters: a slower, older response must never overwrite a newer one
  const listSeq = useState("drive:listSeq", () => 0)
  const storedSeq = useState("drive:storedSeq", () => 0)

  // ── Derived state ─────────────────────────────────────────────────────────────────────────
  const isEnabled = computed(() => !!status.value?.DriveEnabled)
  const isConnected = computed(() => !!status.value?.Connected)
  /** Connected, but the grant is stale / lacks Drive access → the page should offer "Reconnect". */
  const needsReconnect = computed(() => isConnected.value && !!status.value?.NeedsRefresh)
  /** Safe to call list / upload. */
  const isReady = computed(() => isConnected.value && !needsReconnect.value)

  const rootCrumb = () => ({ id: status.value?.RootFolderId || "", name: t("rtyCms.drive.root", "My Drive") })
  const breadcrumbs = computed(() => [rootCrumb(), ...trail.value])
  const canGoUp = computed(() => trail.value.length > 0)

  // ═══════════════════════════════════════════════════════════════════════════════════════════
  // Status
  // ═══════════════════════════════════════════════════════════════════════════════════════════
  /** GET /status. Concurrent callers share one request; a fresh result is reused for STATUS_TTL_MS. */
  function load({ force = false } = {}) {
    if (!force && status.value && Date.now() - statusLoadedAt.value < STATUS_TTL_MS) {
      loading.value = false
      return Promise.resolve(status.value)
    }

    const existing = inflightStatus.get(nuxtApp)
    if (existing) return existing

    const request = (async () => {
      loading.value = true
      try {
        const resp = await http(api.oauth2.status)
        if (resp.error.value) {
          statusError.value = true // lets the page tell "could not check" apart from "not connected"
          console.error("OAuth2 status error:", resp.error.value)
          return status.value
        }
        statusError.value = false
        status.value = resp.data.value
        statusLoadedAt.value = Date.now()
        if (resp.data.value?.RootFolderId && !folderId.value) {
          folderId.value = resp.data.value.RootFolderId
        }
        return status.value
      } finally {
        loading.value = false
        inflightStatus.delete(nuxtApp)
      }
    })

    inflightStatus.set(nuxtApp, request)
    return request
  }

  /** Drive rejected the grant (revoked / expired / missing scope): stop retrying and ask to reconnect. */
  function handleDriveError(error, fallbackKey, fallback) {
    const message = errorText(error)
    // 401 belongs to the app's own auth layer, so only 403 / invalid_grant mean "Drive grant is bad"
    if (errorStatus(error) === 403 || /invalid_grant|needs.?refresh|insufficient/i.test(message)) {
      if (status.value) status.value = { ...status.value, NeedsRefresh: true }
      toast.add({ color: "warning", title: t("rtyCms.drive.reconnectRequired", "Reconnect Google Drive to continue") })
      return "reconnect"
    }
    console.error("OAuth2 request error:", unwrap(error))
    toast.add({ color: "error", title: message || t(fallbackKey, fallback) })
    return "error"
  }

  // ═══════════════════════════════════════════════════════════════════════════════════════════
  // File explorer
  // ═══════════════════════════════════════════════════════════════════════════════════════════
  /** GET /list — live Drive folders + files of the open folder. */
  async function loadFiles() {
    // A stale grant (e.g. an old sign-in token without Drive access) cannot be used to list Drive;
    // the page shows the Connect button instead of erroring.
    if (!status.value?.Connected || status.value?.NeedsRefresh) return

    const seq = ++listSeq.value
    loadingFiles.value = true
    try {
      const resp = await http(api.oauth2.list, { params: { folderId: folderId.value } })
      if (seq !== listSeq.value) return // a newer navigation superseded this response
      if (resp.error.value) {
        // the folder was deleted / is no longer shared → fall back to the root once
        if (errorStatus(resp.error) === 404 && trail.value.length) {
          await goRoot()
          return
        }
        handleDriveError(resp.error, "rtyCms.drive.loadFailed", "Could not load Google Drive")
        return
      }
      folders.value = resp.data.value?.Folders ?? []
      files.value = resp.data.value?.Files ?? []
    } finally {
      if (seq === listSeq.value) loadingFiles.value = false
    }
  }

  /**
   * GET /files — uploads this system recorded in the database (folder-scoped).
   * Unlike /list this answers from the DB, so it survives when Drive is down.
   */
  async function loadStoredFiles() {
    if (!status.value?.Connected) return
    const seq = ++storedSeq.value
    const { data } = await http(api.oauth2.files, { params: { folderId: folderId.value } })
    if (seq !== storedSeq.value) return
    storedFiles.value = data.value?.Items ?? []
  }

  /** Reload the open folder (live listing + recorded uploads) in parallel. */
  const refresh = () => Promise.all([loadFiles(), loadStoredFiles()])

  /** Open a folder. Accepts a folder object ({ Id, Name }) or just its id. */
  function enterFolder(target) {
    const id = typeof target === "string" ? target : (target?.Id ?? target?.id)
    if (!id || id === folderId.value) return Promise.resolve()

    const known = typeof target === "object" ? target : folders.value.find((f) => (f.Id ?? f.id) === id)
    const name = known?.Name ?? known?.name ?? id

    // Re-entering a folder that is already in the trail just cuts the trail back to it (no duplicates).
    const at = trail.value.findIndex((crumb) => crumb.id === id)
    trail.value = at === -1 ? [...trail.value, { id, name }] : trail.value.slice(0, at + 1)
    folderId.value = id
    return refresh()
  }

  /** Jump to a breadcrumb (0 = root). */
  function goToCrumb(index) {
    const target = breadcrumbs.value[index]
    if (!target) return Promise.resolve()
    trail.value = trail.value.slice(0, index)
    folderId.value = target.id
    return refresh()
  }

  const goUp = () => goToCrumb(breadcrumbs.value.length - 2)
  const goRoot = () => goToCrumb(0)

  // ═══════════════════════════════════════════════════════════════════════════════════════════
  // Connect — embedded Google popup (authorization-code model)
  // ═══════════════════════════════════════════════════════════════════════════════════════════
  function armConnectTimeout() {
    clearTimeout(connectTimer)
    connectTimer = setTimeout(() => (connecting.value = false), CONNECT_TIMEOUT_MS)
  }

  function finishConnecting() {
    clearTimeout(connectTimer)
    connectTimer = null
    connecting.value = false
  }

  /** The popup client is single-use (its `state` is). Drop it and quietly build the next one. */
  function recycleCodeClient() {
    codeClient = null
    pendingState = null
    if (import.meta.client) void prepare()
  }

  /** Google → us: the authorization code (or a refusal). */
  async function onCodeResponse(response) {
    try {
      if (response?.error) {
        toast.add({
          color: "error",
          title:
            response.error === "access_denied"
              ? t("rtyCms.drive.accessDenied", "Google access was denied")
              : t("rtyCms.drive.connectFailed"),
        })
        return
      }
      if (!response?.code) {
        toast.add({ color: "error", title: t("rtyCms.drive.connectFailed") })
        return
      }
      // The response must belong to the attempt we started (CSRF / replay protection)
      if (!pendingState || response.state !== pendingState) {
        toast.add({ color: "error", title: t("rtyCms.drive.connectFailed") })
        return
      }
      // Granular consent: the user may have unticked Drive. Do not pretend it worked.
      if (response.scope && !grantedDriveAccess(response.scope, status.value?.Scope)) {
        toast.add({ color: "warning", title: t("rtyCms.drive.permissionMissing", "Please allow access to Google Drive to continue") })
        return
      }

      const { error } = await http(api.oauth2.authorize, {
        method: "POST",
        data: {
          Code: response.code,
          RedirectUri: POPUP_REDIRECT_URI,
          Action: "authorize",
        },
        headers: { "X-Requested-With": "XMLHttpRequest" },
      })
      if (isNotEmpty(error.value)) {
        toast.add({ color: "error", title: errorText(error, t("rtyCms.drive.connectFailed")) })
        return
      }

      await load({ force: true })
      if (!status.value?.Connected) {
        // the backend accepted the code but did not store a usable grant
        toast.add({ color: "error", title: t("rtyCms.drive.connectFailed") })
        return
      }

      toast.add({ color: "success", title: t("rtyCms.drive.connected") })
      await refresh()
    } catch {
      toast.add({ color: "error", title: t("rtyCms.drive.connectFailed") })
    } finally {
      finishConnecting()
      recycleCodeClient()
    }
  }

  function onPopupError(err) {
    finishConnecting()
    recycleCodeClient()
    // The user backing out of the popup is not an error worth reporting.
    if (err?.type === "popup_closed") return
    // The browser blocked the popup → fall back to the full-page redirect handshake.
    if (err?.type === "popup_failed_to_open") {
      void connect()
      return
    }
    toast.add({ color: "error", title: t("rtyCms.drive.connectFailed") })
  }

  function ensureCodeClient() {
    if (codeClient) return codeClient
    const clientId = status.value?.ClientId
    const scope = status.value?.Scope
    if (!clientId || !scope || !window.google?.accounts?.oauth2) return null

    pendingState = randomState()
    codeClient = window.google.accounts.oauth2.initCodeClient({
      client_id: clientId,
      scope,
      ux_mode: "popup",
      state: pendingState,
      select_account: true, // never silently attach whichever Google account happens to be signed in
      callback: (response) => popupHandlers.onCode?.(response),
      error_callback: (err) => popupHandlers.onError?.(err),
    })
    return codeClient
  }

  /**
   * Load the status and the Google script, and build the popup client, BEFORE the user clicks.
   * Call it when the Connect button mounts (or on hover / when a menu opens). Safe to call repeatedly.
   */
  async function prepare() {
    if (!import.meta.client) return null
    try {
      if (!status.value) await load()
      if (!status.value?.DriveEnabled || !status.value?.ClientId || !status.value?.Scope) return null
      await loadGoogleIdentityServices()
      popupHandlers.onCode = onCodeResponse
      popupHandlers.onError = onPopupError
      return ensureCodeClient()
    } catch {
      return null // retried on click
    }
  }

  /** Embedded Google widget: open the popup, hand the code to the backend. */
  async function connectWithGoogle() {
    if (connecting.value) return
    connecting.value = true
    armConnectTimeout()

    try {
      // Fast path: the client is ready, so requestCode() runs synchronously inside the user's click.
      let client = codeClient
      if (!client) client = await prepare() // slow path — a strict browser may still block the popup

      if (!client) {
        toast.add({ color: "error", title: t("rtyCms.drive.connectFailed") })
        finishConnecting()
        return
      }
      popupHandlers.onCode = onCodeResponse
      popupHandlers.onError = onPopupError
      client.requestCode()
    } catch {
      toast.add({ color: "error", title: t("rtyCms.drive.connectFailed") })
      finishConnecting()
    }
  }

  /**
   * Full-page redirect handshake: navigates to Google and is sent back through GET /callback on the
   * backend. Also the automatic fallback when the browser blocks the popup.
   */
  async function connect() {
    if (connecting.value) return
    connecting.value = true
    try {
      const { data, error } = await http(api.oauth2.connect, {
        method: "POST",
        data: { Action: "connect" },
      })
      const url = data.value?.AuthorizationUrl
      if (isNotEmpty(error.value) || !url || !isGoogleAuthUrl(url)) {
        toast.add({ color: "error", title: t("rtyCms.drive.connectFailed") })
        return
      }
      await navigateTo(url, { external: true })
    } finally {
      connecting.value = false
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════════════════════
  // Disconnect / reset
  // ═══════════════════════════════════════════════════════════════════════════════════════════
  /** Forget everything about the explorer (not the connection status). */
  function clearExplorer() {
    folders.value = []
    files.value = []
    storedFiles.value = []
    folderId.value = ""
    trail.value = []
    uploadQueue.value = []
    pendingFiles.clear()
  }

  /** Drop all Drive state. Call on sign-out and when a different user signs in. */
  function reset() {
    clearExplorer()
    status.value = null
    statusError.value = false
    statusLoadedAt.value = 0
    loading.value = false
    loadingFiles.value = false
    connecting.value = false
    uploading.value = false
    inflightStatus.delete(nuxtApp)
    codeClient = null
    pendingState = null
    clearTimeout(connectTimer)
  }

  /** POST /disconnect */
  async function disconnect() {
    const ok = await confirmDestructive({
      title: t("rtyCms.drive.disconnect"),
      description: t("rtyCms.drive.disconnectBody"),
    })
    if (!ok) return

    const { error } = await http(api.oauth2.disconnect, { method: "POST" })
    if (isNotEmpty(error.value)) {
      toast.add({ color: "error", title: t("rtyCms.drive.disconnectFailed") })
      return
    }
    clearExplorer()
    await load({ force: true })
    toast.add({ color: "success", title: t("rtyCms.drive.disconnected", "Google Drive disconnected") })
    void prepare() // so "Connect" works instantly again
  }

  // ═══════════════════════════════════════════════════════════════════════════════════════════
  // Upload (queue, one file at a time)
  // ═══════════════════════════════════════════════════════════════════════════════════════════
  async function drainUploads() {
    if (draining) return
    draining = true
    uploading.value = true
    let uploaded = 0
    let failed = 0

    try {
      let entry
      while ((entry = uploadQueue.value.find((item) => item.status === "queued"))) {
        const file = pendingFiles.get(entry.id)
        entry.status = "uploading"

        if (!file) {
          entry.status = "error"
          entry.error = t("rtyCms.drive.uploadFailed")
          failed++
          continue
        }

        const form = new FormData()
        form.append(UPLOAD_FILE_FIELD, file)
        if (entry.folderId) form.append(UPLOAD_FOLDER_FIELD, entry.folderId)

        const { error } = await http(api.oauth2.upload, { method: "POST", body: form })
        pendingFiles.delete(entry.id)

        if (isNotEmpty(error.value)) {
          entry.status = "error"
          entry.error = errorText(error, t("rtyCms.drive.uploadFailed"))
          failed++
          toast.add({ color: "error", title: entry.error, description: entry.name })

          // A rejected grant fails every remaining file too: stop and ask to reconnect.
          if (errorStatus(error) === 403 || /invalid_grant|needs.?refresh/i.test(entry.error)) {
            if (status.value) status.value = { ...status.value, NeedsRefresh: true }
            for (const rest of uploadQueue.value) {
              if (rest.status === "queued") {
                rest.status = "error"
                rest.error = t("rtyCms.drive.reconnectRequired", "Reconnect Google Drive to continue")
                pendingFiles.delete(rest.id)
              }
            }
            break
          }
        } else {
          entry.status = "done"
          uploaded++
        }
      }
    } finally {
      draining = false
      uploading.value = false
    }

    if (uploaded) {
      toast.add({ color: "success", title: t("rtyCms.drive.uploaded") })
      await refresh()
    }
    return { uploaded, failed }
  }

  /**
   * Upload into the folder currently open. Accepts a File, an array of Files or a FileList
   * (drag-and-drop, multi-select). Files are queued and sent one at a time.
   */
  function upload(input) {
    if (!status.value?.Connected || status.value?.NeedsRefresh) return Promise.resolve()

    const list = input && typeof input !== "string" && input.length !== undefined ? Array.from(input) : [input]
    const target = folderId.value // fixed now, so navigating away mid-upload cannot redirect the files

    for (const file of list.filter(Boolean)) {
      const id = ++uploadSeq
      const tooLarge = MAX_UPLOAD_BYTES > 0 && file.size > MAX_UPLOAD_BYTES
      uploadQueue.value.push({
        id,
        name: file.name,
        size: file.size,
        folderId: target,
        status: tooLarge ? "error" : "queued",
        error: tooLarge ? t("rtyCms.drive.fileTooLarge", "File is too large") : "",
      })
      if (!tooLarge) pendingFiles.set(id, file)
    }
    return drainUploads()
  }

  /** Stop files that have not started yet. */
  function cancelQueued() {
    for (const item of uploadQueue.value) {
      if (item.status === "queued") {
        item.status = "cancelled"
        pendingFiles.delete(item.id)
      }
    }
  }

  /** Remove finished / failed rows from the queue list. */
  function clearFinishedUploads() {
    uploadQueue.value = uploadQueue.value.filter((item) => ["queued", "uploading"].includes(item.status))
  }

  // ═══════════════════════════════════════════════════════════════════════════════════════════
  // Page entry
  // ═══════════════════════════════════════════════════════════════════════════════════════════
  /** Handle the return from /callback (redirect flow), then load status and files. */
  async function init() {
    // Only strip our own params; keep any other query (?q=, ?view=, …) the page uses.
    const { error, code, state, ...rest } = route.query
    const returnedFromGoogle = !!(code || state)

    if (error) {
      toast.add({
        color: "error",
        title:
          String(error) === "access_denied"
            ? t("rtyCms.drive.accessDenied", "Google access was denied")
            : t("rtyCms.drive.connectFailed"),
      })
    }
    if (error || code || state) {
      await router.replace({ query: rest, hash: route.hash })
    }

    await load({ force: true })
    if (returnedFromGoogle && !error && status.value?.Connected) {
      toast.add({ color: "success", title: t("rtyCms.drive.connected") })
    }

    await refresh()
    void prepare() // have the popup ready before the first click
    return status.value
  }

  return {
    // state
    status,
    statusError,
    folders,
    files,
    storedFiles,
    folderId,
    breadcrumbs,
    loading,
    loadingFiles,
    connecting,
    uploading,
    uploadQueue,
    // derived
    isEnabled,
    isConnected,
    needsReconnect,
    isReady,
    canGoUp,
    // lifecycle
    init,
    load,
    prepare,
    reset,
    // explorer
    refresh,
    loadFiles,
    loadStoredFiles,
    enterFolder,
    goToCrumb,
    goUp,
    goRoot,
    // connection
    connect,
    connectWithGoogle,
    disconnect,
    // upload
    upload,
    cancelQueued,
    clearFinishedUploads,
  }
}
