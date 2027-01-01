// composables/usePasskey.js
// WebAuthn client for the RTS Auth passkey endpoints (rtsauth_passkey.py).
// No dependencies: uses the native JSON helpers when the browser has them
// (parse*OptionsFromJSON / toJSON) and a small manual fallback otherwise.

const PREFIX = '/rtsauth'

// ---- base64url <-> ArrayBuffer (fallback path only) -------------------------
const toBuffer = (s) => {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, '='))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0)).buffer
}
const toBase64Url = (buf) => {
  let bin = ''
  new Uint8Array(buf).forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// ---- server JSON -> browser options -----------------------------------------
function parseCreationOptions(json) {
  if (PublicKeyCredential.parseCreationOptionsFromJSON) {
    return PublicKeyCredential.parseCreationOptionsFromJSON(json)
  }
  return {
    ...json,
    challenge: toBuffer(json.challenge),
    user: { ...json.user, id: toBuffer(json.user.id) },
    excludeCredentials: (json.excludeCredentials ?? []).map((c) => ({ ...c, id: toBuffer(c.id) })),
  }
}

function parseRequestOptions(json) {
  if (PublicKeyCredential.parseRequestOptionsFromJSON) {
    return PublicKeyCredential.parseRequestOptionsFromJSON(json)
  }
  return {
    ...json,
    challenge: toBuffer(json.challenge),
    allowCredentials: (json.allowCredentials ?? []).map((c) => ({ ...c, id: toBuffer(c.id) })),
  }
}

// ---- browser credential -> JSON the server expects ---------------------------
function credentialToJSON(cred) {
  if (typeof cred.toJSON === 'function') return cred.toJSON()
  const r = cred.response
  const response = { clientDataJSON: toBase64Url(r.clientDataJSON) }
  if (r.attestationObject) {
    response.attestationObject = toBase64Url(r.attestationObject)
    response.transports = r.getTransports?.() ?? []
  } else {
    response.authenticatorData = toBase64Url(r.authenticatorData)
    response.signature = toBase64Url(r.signature)
    if (r.userHandle) response.userHandle = toBase64Url(r.userHandle)
  }
  return {
    id: cred.id,
    rawId: toBase64Url(cred.rawId),
    type: cred.type,
    authenticatorAttachment: cred.authenticatorAttachment ?? undefined,
    clientExtensionResults: cred.getClientExtensionResults?.() ?? {},
    response,
  }
}

export function usePasskey() {
  const config = useRuntimeConfig()
  const auth = useAuthStore()
  const supported = ref(false) // false on the server -> no hydration mismatch
  let controller = null

  onMounted(() => {
    supported.value = typeof window !== 'undefined' && !!window.PublicKeyCredential && !!navigator.credentials
  })
  onBeforeUnmount(() => controller?.abort())

  // Single place that knows the base URL, cookies and bearer header.
  const request = (path, { method = 'POST', body, authed = false } = {}) =>
    $fetch(`${PREFIX}${path}`, {
      baseURL: config.public.apiBase || undefined,
      method,
      body,
      credentials: 'include',
      headers: authed && auth.token ? { Authorization: `Bearer ${auth.token}` } : undefined,
    })

  // A new ceremony cancels any ceremony still waiting on the browser prompt.
  const signal = () => {
    controller?.abort()
    controller = new AbortController()
    return controller.signal
  }

  /** User dismissed the prompt / timed out / no passkey available. Not a server error. */
  const isCancelled = (err) => err?.name === 'NotAllowedError' || err?.name === 'AbortError'

  /** Discoverable sign-in. Resolves with the same body as POST /rtsauth/oauth. */
  async function login(remember = false) {
    const { ChallengeId, Options } = await request('/passkey/login/options')
    const cred = await navigator.credentials.get({ publicKey: parseRequestOptions(Options), signal: signal() })
    if (!cred) throw new DOMException('No credential', 'NotAllowedError')
    return request('/passkey/login/verify', {
      body: { ChallengeId, Credential: credentialToJSON(cred), RememberMe: !!remember },
    })
  }

  /** Add a passkey to the signed-in account. */
  async function register(name) {
    const { ChallengeId, Options } = await request('/passkey/register/options', { authed: true })
    const cred = await navigator.credentials.create({ publicKey: parseCreationOptions(Options), signal: signal() })
    if (!cred) throw new DOMException('No credential', 'NotAllowedError')
    return request('/passkey/register/verify', {
      authed: true,
      body: { ChallengeId, Credential: credentialToJSON(cred), Name: name?.trim() || null },
    })
  }

  const list = () => request('/passkeys', { method: 'GET', authed: true })
  const remove = (id) => request(`/passkeys/${encodeURIComponent(id)}`, { method: 'DELETE', authed: true })

  return { supported, isCancelled, login, register, list, remove }
}
