/**
 * `useSystemFileExplorer` - the only data layer for the multi-provider file explorer.
 *
 * Wraps every URL from RAMAGALLERY_FASTAPI `endpoints/file_explorer.py`
 * (see `fileExplorer` in `~/helpers/apis`):
 *
 *   GET    /providers                        provider configuration status
 *   GET    /folders                          list folders (Root / ParentId / Search)
 *   POST   /folders                          create folder
 *   PATCH  /folders/{id}                     rename / move (ParentId=0 -> root)
 *   DELETE /folders/{id}                     delete folder
 *   GET    /files                            list files (paged, IncludeDeleted for the bin)
 *   POST   /files/upload                     multipart (Provider / FolderId / MakePublic)
 *   PATCH  /files/{id}                       rename / move (FolderId=0 -> root) / IsPublic
 *   DELETE /files/{id}?Purge=…               soft-delete; purge removes the provider object
 *   POST   /files/{id}/restore               restore a soft-deleted file
 *   GET    /files/{id}/download              stream bytes back from the provider
 *
 * Contract notes (the backend is the authority):
 *   - PascalCase JSON; reads travel as query params (`useHttp` maps `data` to
 *     `params` on GET), writes as JSON bodies; PATCH/DELETE embed any query in
 *     the URL because `useHttp` sends `data` as the body for non-GET.
 *   - 422 comes back as `detail: [{loc, msg}]` -> per-field errors;
 *     everything else as `detail: {Message}` -> banner text.
 *   - `list_files` defaults to page_size 50, so callers pass `pageSize`
 *     explicitly (200) or the list silently truncates.
 *
 * Following `SYS_FLOW.md`: payloads are allow-listed here (never a spread of
 * form state), the client's size/type checks are UX only, and every mutation
 * resolves to `{ok, data, message, fieldErrors}` so the caller can map server
 * errors onto fields (or fall back to a banner) without re-parsing responses.
 */
import type { DriveQuota, DriveStorageUsage } from "~/types/cms"
import api from "../../../../../../../RITHTHY_TRANSPORT_TRACKING_APP_NUXT/app/helpers/apis.js"

/** One directory level of the folder tree (GET /folders item). */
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

/** One stored file (GET /files item, upload result, PATCH result). */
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

/** GET /providers item. */
export interface ExplorerProviderStatus {
  Code: string
  Name: string
  IsConfigured: boolean
  MaxSizeBytes?: number | null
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

/** Uniform result of every write (mirrors `useUserManager`'s ActionResult). */
export interface ExplorerMutation<T = unknown> {
  ok: boolean
  data: T | null
  message: string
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
  /** Cap from GET /providers `MaxSizeBytes`; checked before the request (UX only). */
  maxBytes?: number | null
}

type QueryValue = string | number | boolean | null | undefined

/** Drop empty values so the query string stays minimal (booleans kept). */
function query(values: Record<string, QueryValue>) {
  const out: Record<string, string | number | boolean> = {}
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === null || value === "") continue
    out[key] = value as string | number | boolean
  }
  return out
}

/** Omit `undefined` keys so PATCH sends only what the caller intends to change. */
function body(values: Record<string, unknown>) {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) out[key] = value
  }
  return out
}

function folderUrl(id: number) {
  return api.fileExplorer.folder.replace("{folderId}", String(id))
}

function fileUrl(id: number) {
  return api.fileExplorer.file.replace("{fileId}", String(id))
}

function downloadUrl(id: number) {
  return api.fileExplorer.download.replace("{fileId}", String(id))
}

function restoreUrl(id: number) {
  return api.fileExplorer.restore.replace("{fileId}", String(id))
}

/**
 * Normalise whatever `useHttp` hands back into `{message, fieldErrors}`.
 *
 * Blob errors happen on binary routes (`responseType: "blob"`): the FastAPI
 * JSON error body arrives as a Blob, so it is read and parsed first.
 */
export async function parseExplorerError(
  error: unknown,
): Promise<{ message: string; fieldErrors: Record<string, string> }> {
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
      return { message: text, fieldErrors: {} }
    }
  }
  if (!raw || typeof raw !== "object") return { message: "", fieldErrors: {} }

  const payload = raw as Record<string, unknown>
  const fieldErrors: Record<string, string> = {}
  let message = ""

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
    const body = detail as Record<string, unknown>
    message = String(body.Message ?? body.message ?? "")
  } else if (typeof detail === "string") {
    message = detail
  }

  if (!message && !Object.keys(fieldErrors).length) {
    message = String(payload.Message ?? payload.message ?? "")
  }
  return { message, fieldErrors }
}

/** Mime sniffing used for thumbnails and category icons. */
export function isImageMime(mime: string | null | undefined): boolean {
  return (mime ?? "").toLowerCase().startsWith("image/")
}

/**
 * `useHttp` wrapper whose refs are always defined (`Resp` marks them optional),
 * so call sites can read `data.value` / `error.value` without null-guarding.
 */
async function call(url: string, options: Parameters<typeof useHttp>[1]) {
  const result = await useHttp(url, options)
  return { data: result.data ?? ref(null), error: result.error ?? ref(null) }
}

export function useSystemFileExplorer() {
  const { t } = useI18n()

  // Shared across every caller (all callers run inside components).
  const providers = useState<ExplorerProviderStatus[]>("explorer:providers", () => [])
  const providersLoaded = useState<boolean>("explorer:providersLoaded", () => false)
  /** Object URLs for private images, keyed `Id:UpdatedAt` (fresh after re-upload). */
  const thumbs = useState<Record<string, string>>("explorer:thumbs", () => ({}))
  const inFlight = new Set<string>()

  function fail<T>(message: string, fieldErrors: Record<string, string> = {}): ExplorerMutation<T> {
    return { ok: false, data: null, message, fieldErrors }
  }

  async function mutate<T>(
    url: string,
    options: Parameters<typeof useHttp>[1],
  ): Promise<ExplorerMutation<T>> {
    const { data, error } = await call(url, options)
    if (error.value) {
      const parsed = await parseExplorerError(error.value)
      return fail(parsed.message, parsed.fieldErrors)
    }
    return { ok: true, data: (data.value as T) ?? null, message: "", fieldErrors: {} }
  }

  // ── Providers ────────────────────────────────────────────────────────────

  /** GET /providers (cached for the session; `force` refreshes after changes). */
  async function loadProviders(force = false): Promise<ExplorerProviderStatus[]> {
    if (providersLoaded.value && !force) return providers.value
    const { data, error } = await call(api.fileExplorer.providers, { method: "GET" })
    if (!error.value && Array.isArray(data.value)) {
      providers.value = data.value as ExplorerProviderStatus[]
      providersLoaded.value = true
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

  async function listFolders(
    options: ListFoldersOptions = {},
  ): Promise<{ ok: boolean; items: ExplorerFolder[]; total: number; message: string }> {
    const { data, error } = await call(api.fileExplorer.folders.list, {
      method: "GET",
      data: query({
        ParentId: options.parentId ?? undefined,
        Root: options.root || undefined,
        Search: options.search?.trim() || undefined,
        page: options.page ?? 1,
        page_size: options.pageSize ?? 500,
      }),
    })
    if (error.value) {
      const parsed = await parseExplorerError(error.value)
      return { ok: false, items: [], total: 0, message: parsed.message }
    }
    const page = (data.value ?? null) as ExplorerPage<ExplorerFolder> | null
    return { ok: true, items: page?.Items ?? [], total: page?.Total ?? 0, message: "" }
  }

  /** POST /folders - allow-listed payload only (Name / ParentId / Description). */
  function createFolder(input: {
    Name: string
    ParentId?: number | null
    Description?: string
  }): Promise<ExplorerMutation<{ Id: number; Message: string }>> {
    console.log("Name -------------> ", input.Name)
    console.log("ParentId -------------> ", input.ParentId)
    console.log("Description -------------> ", input.Description)
    return mutate(api.fileExplorer.folders.list, {
      method: "POST",
      data: body({
        Name: input.Name.trim(),
        ParentId: input.ParentId ?? undefined,
        Description: input.Description?.trim() || undefined,
      }),
    })
  }

  /** PATCH /folders/{id} - `ParentId: 0` moves to root, omitted keeps current. */
  function updateFolder(
    id: number,
    input: { Name?: string; ParentId?: number; Description?: string },
  ): Promise<ExplorerMutation<ExplorerFolder>> {
    return mutate<ExplorerFolder>(folderUrl(id), {
      method: "PATCH",
      data: body({
        Name: input.Name?.trim() || undefined,
        ParentId: input.ParentId,
        Description: input.Description?.trim() || undefined,
      }),
    })
  }

  function deleteFolder(id: number): Promise<ExplorerMutation<{ Message: string }>> {
    return mutate(folderUrl(id), { method: "DELETE" })
  }

  // ── Files ────────────────────────────────────────────────────────────────

  async function listFiles(
    options: ListFilesOptions = {},
  ): Promise<{ ok: boolean; items: ExplorerFile[]; total: number; message: string }> {
    const { data, error } = await call(api.fileExplorer.files, {
      method: "GET",
      data: query({
        FolderId: options.folderId ?? undefined,
        Root: options.root || undefined,
        Provider: options.provider || undefined,
        Search: options.search?.trim() || undefined,
        IncludeDeleted: options.includeDeleted || undefined,
        page: options.page ?? 1,
        page_size: options.pageSize ?? 200,
      }),
    })
    if (error.value) {
      const parsed = await parseExplorerError(error.value)
      return { ok: false, items: [], total: 0, message: parsed.message }
    }
    const page = (data.value ?? null) as ExplorerPage<ExplorerFile> | null
    return { ok: true, items: page?.Items ?? [], total: page?.Total ?? 0, message: "" }
  }

  /**
   * POST /files/upload (multipart). Field names are the backend's aliases:
   * `file`, `Provider`, `FolderId`, `MakePublic`.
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
    form.append("file", file)
    form.append("Provider", options.provider)
    form.append("MakePublic", options.makePublic === false ? "false" : "true")
    if (options.folderId != null) form.append("FolderId", String(options.folderId))

    return mutate<ExplorerFile>(api.fileExplorer.upload, {
      method: "POST",
      body: form,
      trackUpload: false,
    })
  }

  /** PATCH /files/{id} - `FolderId: 0` moves to root, omitted keeps current. */
  function updateFile(
    id: number,
    input: { Name?: string; FolderId?: number; IsPublic?: boolean },
  ): Promise<ExplorerMutation<ExplorerFile>> {
    return mutate<ExplorerFile>(fileUrl(id), {
      method: "PATCH",
      data: body({
        Name: input.Name?.trim() || undefined,
        FolderId: input.FolderId,
        IsPublic: input.IsPublic,
      }),
    })
  }

  /** DELETE /files/{id} - soft by default; `purge` also drops the provider object. */
  function deleteFile(id: number, options: { purge?: boolean } = {}): Promise<ExplorerMutation<{ Message: string }>> {
    const purge = options.purge ? "true" : "false"
    return mutate(`${fileUrl(id)}?Purge=${purge}`, { method: "DELETE" })
  }

  function restoreFile(id: number): Promise<ExplorerMutation<ExplorerFile>> {
    return mutate<ExplorerFile>(restoreUrl(id), { method: "POST" })
  }

  // ── Binary: download + thumbnails ────────────────────────────────────────

  /**
   * GET /files/{id}/download as a Blob, then trigger a browser save.
   * Errors arrive as a Blob too, so `parseExplorerError` reads them back.
   */
  async function downloadFile(file: ExplorerFile): Promise<ExplorerMutation<null>> {
    const { data, error } = await call(downloadUrl(file.Id), {
      method: "GET",
      responseType: "blob",
    })
    if (error.value || !(data.value instanceof Blob)) {
      const parsed = await parseExplorerError(error.value)
      return fail(parsed.message || t("rtyCms.explorer.downloadFailed"))
    }

    const href = URL.createObjectURL(data.value)
    const anchor = document.createElement("a")
    anchor.href = href
    anchor.download = file.Name || "download"
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(href)
    return { ok: true, data: null, message: "", fieldErrors: {} }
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
    console.log("thumbs.value =========> ",thumbs.value)
    console.log("thumbKey(file) =========> ",thumbKey(file))
    console.log("thumbSrc =========> ",thumbs.value[thumbKey(file)])
    return thumbs.value[thumbKey(file)]
  }

  /** Kick off the authenticated fetch once per image (deduplicated). */
  function ensureThumb(file: ExplorerFile): void {
    if (file.Url || !isImageMime(file.MimeType)) return
    const key = thumbKey(file)
    if (thumbs.value[key] || inFlight.has(key)) return
    inFlight.add(key)
    call(downloadUrl(file.FileId || file.Id), { method: "GET", responseType: "blob" })
      .then(({ data }) => {
        if (data.value instanceof Blob) {
          thumbs.value = { ...thumbs.value, [key]: URL.createObjectURL(data.value) }
        }
      })
      .finally(() => inFlight.delete(key))
  }

  /** Full-size preview source for MediaViewer (public link, else fresh blob). */
  async function resolveFileSrc(file: ExplorerFile): Promise<string | null> {
    if (file.Url) return file.Url
    const key = thumbKey(file)
    if (thumbs.value[key]) return thumbs.value[key]
    const { data } = await call(downloadUrl(file.FileId || file.Id), { method: "GET", responseType: "blob" })
    if (!(data.value instanceof Blob)) return null
    const href = URL.createObjectURL(data.value)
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
    // providers
    loadProviders,
    configuredProviders,
    maxBytesFor,
    // folders
    listFolders,
    createFolder,
    updateFolder,
    deleteFolder,
    // files
    listFiles,
    uploadFile,
    updateFile,
    deleteFile,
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
