// composables/useMediaApi.js
// Thin adapter between REditor and the real backend, built on the existing
//   useHttp('/endpoint', { method, data })
// Keep ALL response-shape assumptions in this file, so adjusting to your
// backend never touches REditor itself.

// First page index your list endpoint expects (0 or 1).
const PAGE_BASE = 1

const MEDIA_KIND = { IMAGE: 'image', VIDEO: 'video' }   // everything else → 'file'

// useHttp may hand back the API body ({ success, data, ... }) or a wrapper
// ({ data: body }). Accept both, and turn { success:false } into a thrown Error.
function unwrap(res) {
  const body = res?.success !== undefined ? res : (res?.data ?? res)
  if (body?.success === false) throw new Error(body.message || 'Request failed')
  return body
}

// The list payload isn't fully specified (`records` looks like a total count),
// so find the items array wherever it sits.
function findItems(body) {
  const candidates = [body?.data, body?.data?.data, body?.data?.items, body?.data?.content,
    body?.data?.rows, body?.items, body?.content, body?.rows, body]
  for (const c of candidates) if (Array.isArray(c)) return c
  for (const c of [body?.data, body]) {
    if (c && typeof c === 'object') {
      const arr = Object.values(c).find(Array.isArray)
      if (arr) return arr
    }
  }
  return []
}

/** Backend media object → shape REditor understands (initialFiles / insertFileUrl). */
export function mediaToFile(m) {
  return {
    id: m.id,                                   // becomes record.remoteId
    url: m.fileUrl,
    name: m.originalName || m.fileName,
    size: m.fileSize ?? 0,
    mime: m.mimeType ?? '',
    kind: MEDIA_KIND[String(m.mediaType).toUpperCase()] ?? 'file',
    thumbnailUrl: m.thumbnailUrl,
  }
}

export function useMediaApi() {
  const call = async (endpoint, options) => unwrap(await useHttp(endpoint, options))

  /** POST /api/v1/media/upload (multipart, field "file") → media object */
  async function upload(file) {
    const form = new FormData()
    form.append('file', file, file.name)
    // NOTE: if your useHttp JSON-encodes `data`, make it pass FormData through
    // untouched (and NOT set Content-Type; the browser adds the boundary).
    const body = await call('/api/v1/media/upload', { method: 'POST', data: form })
    if (!body.data?.fileUrl) throw new Error('Upload response is missing data.fileUrl')
    return body.data
  }

  /** POST /api/v1/media/list → { items, pages, total } */
  async function list({ page = 1, pageSize = 24, search = '', orderBy = 'createdAt', orderDir = 'desc', filters = {} } = {}) {
    const body = await call('/api/v1/media/list', {
      method: 'POST',
      data: {
        page: page - 1 + PAGE_BASE,
        pageSize,
        search,
        order_by: orderBy,
        order_dir: orderDir,
        sort: { field: orderBy, direction: orderDir },
        filters,
      },
    })
    const d = body.data && !Array.isArray(body.data) ? body.data : body
    return { items: findItems(body).map(mediaToFile), pages: d.pages ?? body.pages ?? 1, total: d.records ?? body.records ?? 0 }
  }

  /** POST /api/v1/articles → article object */
  async function createArticle(payload) {
    return (await call('/api/v1/articles', { method: 'POST', data: payload })).data
  }

  /**
   * REditor `upload-handler`: (file, onProgress, record) => Promise<{ url, id, name, size }>
   * useHttp exposes no upload progress, so progress is coarse (start / end).
   */
  async function uploadHandler(file, onProgress) {
    onProgress(10)
    const media = await upload(file)
    onProgress(95)
    return { url: media.fileUrl, id: media.id, name: media.originalName || file.name, size: media.fileSize ?? file.size }
  }

  return { upload, list, createArticle, uploadHandler }
}
