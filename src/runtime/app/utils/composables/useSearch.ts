// composables/useSearch.ts
import { useUIStore } from '~/stores/ui'
import { useInventoryStore } from '~/stores/inventory'


export function useSearch() {
    const ui = useUIStore()
    const inv = useInventoryStore()
    const input = ref('')
    const recent = useState<string[]>('recent-searches', () => [])


    const doSearch = (q?: string) => {
        const value = (q ?? input.value).trim()
        inv.setQuery(value)
        if (value) {
            recent.value = [value, ...recent.value.filter(v => v !== value)].slice(0, 8)
        }
        // ui.closeSearch()
    }


    const quickSet = (v: string) => { input.value = v; doSearch(v) }


    onMounted(() => { input.value = inv.query })


    return { input, recent, doSearch, quickSet }
}