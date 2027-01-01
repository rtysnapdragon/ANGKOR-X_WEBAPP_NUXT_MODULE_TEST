import { useDashboardStore } from '~/stores/dashboard'

export const useLiveData = () => {
  const store = useDashboardStore()
  let realtimeInterval: ReturnType<typeof setInterval> | null = null

  const start = () => {
    store.startPolling(30000)  // full stats every 30s
    realtimeInterval = setInterval(() => store.fetchRealtime(), 5000) // realtime every 5s
  }

  const stop = () => {
    store.stopPolling()
    if (realtimeInterval) clearInterval(realtimeInterval)
  }

  return { start, stop }
}
