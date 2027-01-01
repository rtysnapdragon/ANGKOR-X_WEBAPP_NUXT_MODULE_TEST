/**
 * `useSystemFileExplorer` - the only data layer for the multi-provider file explorer.
 *
 * Wraps every route of RAMAGALLERY_FASTAPI `endpoints/file_explorer.py`.
 * The backend contract is: Create / Update / Read / Assign / List = POST with a
 * PascalCase JSON payload, Delete = GET with `?Id=` / `?Ids=`, PascalCase
 * everywhere (query, payload, response).
 *
 *   POST /providers/list          provider status + storage figures
 *   POST /folders/list            {ParentId, Root, Search, Page, PageSize}
 *   POST /folders/read            {Id}
 *   POST /folders/create          {Name, ParentId, Description}
 *   POST /folders/update          {Id, Name, ParentId, Description}   (ParentId 0 -> root)
 *   POST /folders/assign          {Id, ParentId}                      (ParentId 0 -> root)
 *   GET  /folders/delete          ?Id= | ?Ids=1,2,3
 *   POST /files/list              {FolderId, Root, Provider, Search, IncludeDeleted, Page, PageSize}
 *   POST /files/upload            multipart: File, Provider, FolderId, MakePublic
 *   POST /files/read              {Id}
 *   POST /files/update            {Id, Name, FolderId, IsPublic}      (FolderId 0 -> root)
 *   POST /files/assign            {Id, FolderId}                      (FolderId 0 -> root)
 *   POST /files/restore           {Id}
 *   POST /files/download          {Id} -> bytes
 *   GET  /files/delete            ?Id= | ?Ids= [&Purge=true]
 *
 * Contract notes (the backend is the authority):
 *   - `useHttp` maps `data` to `params` on GET and to the JSON body on POST.
 *   - Errors: `detail: {Code, Message, ...}` -> banner text + `code`;
 *     422 `detail: [{loc, msg}]` -> per-field errors keyed by the PascalCase field.
 *     `Message` is already translated server-side (en / km / zh) from the
 *     request language, so show it as-is and branch on `code` when needed.
 *   - Every route is permission-gated (`system.file_explorer.<action>`); a 403
 *     comes back through the same `{Code, Message}` shape.
 *
 * Following `SYS_FLOW.md`: payloads are allow-listed here (never a spread of
 * form state), the client's size/type checks are UX only, and every mutation
 * resolves to `{ok, data, message, code, fieldErrors}` so the caller can map
 * server errors onto fields (or fall back to a banner) without re-parsing.
 */
import type { DriveQuota, DriveStorageUsage } from "~/types/cms"
import api from "../../../../../../RITHTHY_CMS_MANAGEMENT_NUXT/app/helpers/apis.js"

// ── URLs ─────────────────────────────────────────────────────────────────────
// Derived from the existing `api.fileExplorer.providers` entry (".../providers")
// so the API prefix stays defined in one place. If `~/helpers/apis` is updated
// to expose these routes directly, replace this block with those entries.
const EXPLORER_BASE = api.fileExplorer.providers.replace(/\/providers\/?$/, "")

const url = {
  providers: { list: `${EXPLORER_BASE}/providers/list` },
  folders: {
    list: `${EXPLORER_BASE}/folders/list`,
    read: `${EXPLORER_BASE}/folders/read`,
    create: `${EXPLORER_BASE}/folders/create`,
    update: `${EXPLORER_BASE}/folders/update`,
    assign: `${EXPLORER_BASE}/folders/assign`,
    remove: `${EXPLORER_BASE}/folders/delete`,
  },
  files: {
    list: `${EXPLORER_BASE}/files/list`,
    upload: `${EXPLORER_BASE}/files/upload`,
    read: `${EXPLORER_BASE}/files/read`,
    update: `${EXPLORER_BASE}/files/update`,
    assign: `${EXPLORER_BASE}/files/assign`,
    restore: `${EXPLORER_BASE}/files/restore`,
    download: `${EXPLORER_BASE}/files/download`,
    remove: `${EXPLORER_BASE}/files/delete`,
  },
} as const

// ── Types ────────────────────────────────────────────────────────────────────

/** One directory level of the folder tree (folders/list item). */
export interface ExplorerFolder {
  Id: number
  UserId: number
  ParentId: number | null
  Name: string
  Path: string
  Description: string | null
  CreatedAt: string
  UpdatedAt: string | null
}

/** One stored file (files/list item, upload / update / assign / restore result). */
export interface ExplorerFile {
  Id: number
  UserId: number
  FolderId: number | null
  /** Storage backend: `google` | `supabase` | `telegram`. */
  Provider: string
  /** The provider's own object id (Drive file id, Supabase path, tg message id). */
  FileId: string
  Name: string
  MimeType: string | null
  FileSize: number | null
  StoragePath: string | null
  /** Public link when the provider returned one; null for private objects. */
  Url: string | null
  IsPublic: boolean
  CreatedAt: string
  UpdatedAt: string | null
  DeletedAt: string | null
}

/** providers/list item. */
export interface ExplorerProviderStatus {
  Code: string
  Name: string
  IsConfigured: boolean
  Connected?: boolean
  MaxSizeBytes?: number | null
  TargetLabel?: string | null
  Detail?: string | null
  Quota?: DriveQuota
  Storage?: DriveStorageUsage
}

/** `PaginatedResponse` envelope used by both list routes. */
export interface ExplorerPage<T> {
  Items: T[]
  Total: number
  Page: number
  PageSize: number
  TotalPages: number
}

/** Result of a delete call: `Count` is how many records were affected. */
export interface ExplorerDeleteResult {
  Message: string
  Count: number
}

/** Uniform result of every write (mirrors `useUserManager`'s ActionResult). */
export interface ExplorerMutation<T = unknown> {
  ok: boolean
  data: T | null
  /** Server-translated message (banner text). */
  message: string
  /** Machine-readable backend code, e.g. `FolderNotFound`; empty when unknown. */
  code: string
  fieldErrors: Record<string, string>
}

export interface ListFoldersOptions {
  parentId?: number | null
  root?: boolean
  search?: string
  page?: number
  pageSize?: number
}

export interface ListFilesOptions {
  folderId?: number | null
  root?: boolean
  provider?: string
  search?: string
  includeDeleted?: boolean
  page?: number
  pageSize?: number
}

export interface UploadOptions {
  provider: string
  folderId?: number | null
  /** Public files get a provider `Url` the CMS can link to. Default true. */
  makePublic?: boolean
  /** Cap from providers/list `MaxSizeBytes`; checked before the request (UX only). */
  maxBytes?: number | null
}

export interface ListResult<T> {
  ok: boolean
  items: T[]
  total: number
  message: string
  code: string
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Drop `undefined` / `null` / "" so payloads and queries carry only intent (0 and false are kept). */
function compact(values: Record<string, unknown>) {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === null || value === "") continue
    out[key] = value
  }
  return out
}

/** `?Id=` for one record, `?Ids=1,2,3` for several. */
function idParams(ids: number[]) {
  return ids.length === 1 ? { Id: ids[0] } : { Ids: ids.join(",") }
}

/**
 * Normalise whatever `useHttp` hands back into `{message, code, fieldErrors}`.
 *
 * Blob errors happen on binary routes (`responseType: "blob"`): the FastAPI
 * JSON error body arrives as a Blob, so it is read and parsed first.
 */
export async function parseExplorerError(
  error: unknown,
): Promise<{ message: string; code: string; fieldErrors: Record<string, string> }> {
  let raw: unknown = error

  if (typeof Blob !== "undefined" && raw instanceof Blob) {
    try {
      raw = JSON.parse(await raw.text())
    } catch {
      raw = null
    }
  }
  if (typeof raw === "string") {
    const text = raw
    try {
      raw = JSON.parse(text)
    } catch {
      return { message: text, code: "", fieldErrors: {} }
    }
  }
  if (!raw || typeof raw !== "object") return { message: "", code: "", fieldErrors: {} }

  const payload = raw as Record<string, unknown>
  const fieldErrors: Record<string, string> = {}
  let message = ""
  let code = ""

  const detail: unknown = payload.detail ?? payload
  if (Array.isArray(detail)) {
    for (const issue of detail) {
      const record = (issue ?? {}) as Record<string, unknown>
      const loc: unknown = record.loc
      const parts: unknown[] = Array.isArray(loc) ? loc : []
      const field = String(parts[parts.length - 1] ?? "")
      const text = String(record.msg ?? "")
      if (field && text) fieldErrors[field] = text
    }
  } else if (detail && typeof detail === "object") {
    const info = detail as Record<string, unknown>
    message = String(info.Message ?? info.message ?? "")
    code = String(info.Code ?? info.code ?? "")
  } else if (typeof detail === "string") {
    message = detail
  }

  if (!message && !Object.keys(fieldErrors).length) {
    message = String(payload.Message ?? payload.message ?? "")
  }
  return { message, code, fieldErrors }
}

/** Mime sniffing used for thumbnails and category icons. */
export function isImageMime(mime: string | null | undefined): boolean {
  return (mime ?? "").toLowerCase().startsWith("image/")
}

/**
 * `useHttp` wrapper whose refs are always defined (`Resp` marks them optional),
 * so call sites can read `data.value` / `error.value` without null-guarding.
 */
async function call(requestUrl: string, options: Parameters<typeof useHttp>[1]) {
  const result = await useHttp(requestUrl, options)
  return { data: result.data ?? ref(null), error: result.error ?? ref(null) }
}

/** Thumbnail fetches already running; module-level so every caller shares the dedupe (client only). */
const inFlight = new Set<string>()

// ── Composable ───────────────────────────────────────────────────────────────

export function useSystemFileExplorer() {
  const { t } = useI18n()

  // Shared across every caller (all callers run inside components).
  const providers = useState<ExplorerProviderStatus[]>("explorer:providers", () => [])
  const providersLoaded = useState<boolean>("explorer:providersLoaded", () => false)
  const providersLoading = useState<boolean>("explorer:providersLoading", () => false)
  /** Object URLs for private images, keyed `FileId:UpdatedAt` (fresh after re-upload). */
  const thumbs = useState<Record<string, string>>("explorer:thumbs", () => ({}))

  function fail<T>(
    message: string,
    fieldErrors: Record<string, string> = {},
    code = "",
  ): ExplorerMutation<T> {
    return { ok: false, data: null, message, code, fieldErrors }
  }

  async function mutate<T>(
    requestUrl: string,
    options: Parameters<typeof useHttp>[1],
  ): Promise<ExplorerMutation<T>> {
    const { data, error } = await call(requestUrl, options)
    if (error.value) {
      const parsed = await parseExplorerError(error.value)
      return fail(parsed.message, parsed.fieldErrors, parsed.code)
    }
    return { ok: true, data: (data.value as T) ?? null, message: "", code: "", fieldErrors: {} }
  }

  async function list<T>(
    requestUrl: string,
    payload: Record<string, unknown>,
  ): Promise<ListResult<T>> {
    const { data, error } = await call(requestUrl, { method: "POST", data: compact(payload) })
    if (error.value) {
      const parsed = await parseExplorerError(error.value)
      return { ok: false, items: [], total: 0, message: parsed.message, code: parsed.code }
    }
    const page = (data.value ?? null) as ExplorerPage<T> | null
    return { ok: true, items: page?.Items ?? [], total: page?.Total ?? 0, message: "", code: "" }
  }

  // ── Providers ────────────────────────────────────────────────────────────

  /** POST /providers/list (cached for the session; `force` refreshes after changes). */
  async function loadProviders(force = false): Promise<ExplorerProviderStatus[]> {
    if (providersLoaded.value && !force) return providers.value
    providersLoading.value = true
    try {
      const { data, error } = await call(url.providers.list, { method: "POST", data: {} })
      if (!error.value && Array.isArray(data.value)) {
        providers.value = data.value as ExplorerProviderStatus[]
        providersLoaded.value = true
      }
    } finally {
      providersLoading.value = false
    }
    return providers.value
  }

  function configuredProviders(): ExplorerProviderStatus[] {
    return providers.value.filter((provider) => provider.IsConfigured)
  }

  /** Size cap for one provider, falling back to "no explicit cap". */
  function maxBytesFor(code: string): number | null {
    const provider = providers.value.find((item) => item.Code === code)
    return provider?.MaxSizeBytes ?? null
  }

  // ── Folders ──────────────────────────────────────────────────────────────

  /** POST /folders/list - one tree level (`root` or `parentId`); omit both for all. */
  function listFolders(options: ListFoldersOptions = {}): Promise<ListResult<ExplorerFolder>> {
    return list<ExplorerFolder>(url.folders.list, {
      ParentId: options.parentId ?? undefined,
      Root: options.root || undefined,
      Search: options.search?.trim() || undefined,
      Page: options.page ?? 1,
      PageSize: options.pageSize ?? 500, // backend max
    })
  }

  /** POST /folders/read */
  function readFolder(id: number): Promise<ExplorerMutation<ExplorerFolder>> {
    return mutate<ExplorerFolder>(url.folders.read, { method: "POST", data: { Id: id } })
  }

  /** POST /folders/create - allow-listed payload only (Name / ParentId / Description). */
  function createFolder(input: {
    Name: string
    ParentId?: number | null
    Description?: string
  }): Promise<ExplorerMutation<{ Id: number; Message: string }>> {
    return mutate(url.folders.create, {
      method: "POST",
      data: compact({
        Name: input.Name.trim(),
        ParentId: input.ParentId ?? undefined,
        Description: input.Description?.trim() || undefined,
      }),
    })
  }

  /** POST /folders/update - `ParentId: 0` moves to root, omitted keeps current. */
  function updateFolder(
    id: number,
    input: { Name?: string; ParentId?: number; Description?: string },
  ): Promise<ExplorerMutation<ExplorerFolder>> {
    return mutate<ExplorerFolder>(url.folders.update, {
      method: "POST",
      data: compact({
        Id: id,
        Name: input.Name?.trim() || undefined,
        ParentId: input.ParentId,
        Description: input.Description?.trim() || undefined,
      }),
    })
  }

  /** POST /folders/assign - move under `parentId` (`0` = root level). */
  function assignFolder(id: number, parentId: number): Promise<ExplorerMutation<ExplorerFolder>> {
    return mutate<ExplorerFolder>(url.folders.assign, {
      method: "POST",
      data: { Id: id, ParentId: parentId },
    })
  }

  /** GET /folders/delete - files inside survive and fall back to the root level. */
  function deleteFolders(ids: number[]): Promise<ExplorerMutation<ExplorerDeleteResult>> {
    return mutate<ExplorerDeleteResult>(url.folders.remove, {
      method: "GET",
      data: idParams(ids),
    })
  }

  function deleteFolder(id: number): Promise<ExplorerMutation<ExplorerDeleteResult>> {
    return deleteFolders([id])
  }

  // ── Files ────────────────────────────────────────────────────────────────

  /** POST /files/list - `includeDeleted` lists the recycle bin too. */
  function listFiles(options: ListFilesOptions = {}): Promise<ListResult<ExplorerFile>> {
    return list<ExplorerFile>(url.files.list, {
      FolderId: options.folderId ?? undefined,
      Root: options.root || undefined,
      Provider: options.provider || undefined,
      Search: options.search?.trim() || undefined,
      IncludeDeleted: options.includeDeleted || undefined,
      Page: options.page ?? 1,
      PageSize: options.pageSize ?? 200, // backend max
    })
  }

  /** POST /files/read */
  function readFile(id: number): Promise<ExplorerMutation<ExplorerFile>> {
    return mutate<ExplorerFile>(url.files.read, { method: "POST", data: { Id: id } })
  }

  /**
   * POST /files/upload (multipart). Field names are the backend's aliases:
   * `File`, `Provider`, `FolderId`, `MakePublic`.
   */
  async function uploadFile(
    file: File,
    options: UploadOptions,
  ): Promise<ExplorerMutation<ExplorerFile>> {
    const maxBytes = options.maxBytes ?? maxBytesFor(options.provider)
    if (maxBytes && file.size > maxBytes) {
      return fail(t("rtyCms.explorer.tooLarge", { n: formatBytes(maxBytes) }))
    }

    const form = new FormData()
    form.append("File", file)
    form.append("Provider", options.provider)
    form.append("MakePublic", options.makePublic === false ? "false" : "true")
    if (options.folderId != null) form.append("FolderId", String(options.folderId))

    return mutate<ExplorerFile>(url.files.upload, {
      method: "POST",
      body: form,
      trackUpload: false,
    })
  }

  /** POST /files/update - `FolderId: 0` moves to root, omitted keeps current. */
  function updateFile(
    id: number,
    input: { Name?: string; FolderId?: number; IsPublic?: boolean },
  ): Promise<ExplorerMutation<ExplorerFile>> {
    return mutate<ExplorerFile>(url.files.update, {
      method: "POST",
      data: compact({
        Id: id,
        Name: input.Name?.trim() || undefined,
        FolderId: input.FolderId,
        IsPublic: input.IsPublic,
      }),
    })
  }

  /** POST /files/assign - move into `folderId` (`0` = root level). */
  function assignFile(id: number, folderId: number): Promise<ExplorerMutation<ExplorerFile>> {
    return mutate<ExplorerFile>(url.files.assign, {
      method: "POST",
      data: { Id: id, FolderId: folderId },
    })
  }

  /** GET /files/delete - soft by default; `purge` also drops the provider object. */
  function deleteFiles(
    ids: number[],
    options: { purge?: boolean } = {},
  ): Promise<ExplorerMutation<ExplorerDeleteResult>> {
    return mutate<ExplorerDeleteResult>(url.files.remove, {
      method: "GET",
      data: compact({ ...idParams(ids), Purge: options.purge || undefined }),
    })
  }

  function deleteFile(
    id: number,
    options: { purge?: boolean } = {},
  ): Promise<ExplorerMutation<ExplorerDeleteResult>> {
    return deleteFiles([id], options)
  }

  /** POST /files/restore */
  function restoreFile(id: number): Promise<ExplorerMutation<ExplorerFile>> {
    return mutate<ExplorerFile>(url.files.restore, { method: "POST", data: { Id: id } })
  }

  // ── Binary: download + thumbnails ────────────────────────────────────────

  /**
   * POST /files/download as a Blob. Errors arrive as a Blob too, so
   * `parseExplorerError` reads them back into `{message, code}`.
   */
  async function fetchBlob(
    file: ExplorerFile,
  ): Promise<{ blob: Blob | null; message: string; code: string }> {
    const { data, error } = await call(url.files.download, {
      method: "POST",
      data: { Id: file.Id },
      responseType: "blob",
    })
    if (error.value || !(data.value instanceof Blob)) {
      const parsed = await parseExplorerError(error.value)
      return { blob: null, message: parsed.message, code: parsed.code }
    }
    return { blob: data.value, message: "", code: "" }
  }

  /** Download as a Blob, then trigger a browser save. */
  async function downloadFile(file: ExplorerFile): Promise<ExplorerMutation<null>> {
    const { blob, message, code } = await fetchBlob(file)
    if (!blob) return fail(message || t("rtyCms.explorer.downloadFailed"), {}, code)

    const href = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = href
    anchor.download = file.Name || "download"
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    // Revoking synchronously can cancel the save in Safari; give the browser a tick.
    setTimeout(() => URL.revokeObjectURL(href), 1000)
    return { ok: true, data: null, message: "", code: "", fieldErrors: {} }
  }

  function thumbKey(file: ExplorerFile): string {
    return `${file.FileId || file.Id}:${file.UpdatedAt ?? ""}`
  }

  /**
   * Best thumbnail source: the provider's public `Url`, else a cached object
   * URL fetched through the authenticated download route. Undefined until the
   * fetch resolves - callers render an icon meanwhile and re-evaluate because
   * `thumbs` is reactive.
   */
  function thumbSrc(file: ExplorerFile): string | undefined {
    if (file.Url) return file.Url
    if (!isImageMime(file.MimeType)) return undefined
    return thumbs.value[thumbKey(file)]
  }

  /** Kick off the authenticated fetch once per image (deduplicated, client only). */
  function ensureThumb(file: ExplorerFile): void {
    if (!import.meta.client) return
    if (file.Url || !isImageMime(file.MimeType)) return
    const key = thumbKey(file)
    if (thumbs.value[key] || inFlight.has(key)) return

    inFlight.add(key)
    fetchBlob(file)
      .then(({ blob }) => {
        if (blob) thumbs.value = { ...thumbs.value, [key]: URL.createObjectURL(blob) }
      })
      .catch(() => {})
      .finally(() => inFlight.delete(key))
  }

  /** Full-size preview source for MediaViewer (public link, else fresh blob). */
  async function resolveFileSrc(file: ExplorerFile): Promise<string | null> {
    if (file.Url) return file.Url
    const key = thumbKey(file)
    if (thumbs.value[key]) return thumbs.value[key]
    const { blob } = await fetchBlob(file)
    if (!blob) return null
    const href = URL.createObjectURL(blob)
    thumbs.value = { ...thumbs.value, [key]: href }
    return href
  }

  function clearThumbs(): void {
    for (const href of Object.values(thumbs.value)) URL.revokeObjectURL(href)
    thumbs.value = {}
  }

  return {
    // state
    providers,
    providersLoaded,
    providersLoading,
    // providers
    loadProviders,
    configuredProviders,
    maxBytesFor,
    // folders
    listFolders,
    readFolder,
    createFolder,
    updateFolder,
    assignFolder,
    deleteFolder,
    deleteFolders,
    // files
    listFiles,
    readFile,
    uploadFile,
    updateFile,
    assignFile,
    deleteFile,
    deleteFiles,
    restoreFile,
    // binary
    downloadFile,
    thumbSrc,
    ensureThumb,
    resolveFileSrc,
    clearThumbs,
  }
}

/** Human size used by the provider caps and the upload pre-check. */
export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes) return ""
  const units = ["B", "KB", "MB", "GB"]
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`
}