export const mtStore = defineStore('MTStore', {
    state: () => ({
        isPOS: extractDataFromAccessToken()['o:t'] === 'POS',
        isLayoutPOS: null
    }),
    // getters: {
    //     isLayoutMT: (state) => state.layoutMT,
    // },
    actions: {
        async get() {
            const route = useRoute();
            this.isLayoutPOS = route.path.includes('/pos');
        },
    },
});

if (import.meta.hot) {
    import.meta.hot.accept(acceptHMRUpdate(mtStore, import.meta.hot));
}

// Automatically execute the `get()` function when the store is used.
export function usePOS() {
    const store = mtStore();

    onMounted(() => {
        store.get();
    })
    return store;
}