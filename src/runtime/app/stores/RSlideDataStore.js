import { defineStore, acceptHMRUpdate } from "#imports";
export const useRSlideDataStore = defineStore("RSlideDataStore", {
    state: () => ({
        data: {},
        selected:{},
    }),
    getters: {
        getData: (state) => state.data,
        getSelected: (state) => state.selected,
    },
    actions: {
        clearAllData(stateKey) {
            if (isNotEmpty(stateKey)) {
                this.data = { ...this.data, ...{ [stateKey]: {} } }
                this.selected = { ...this.selected, ...{ [stateKey]: {} } }
            } else {
                this.data = {}
                this.selected = {}
            }
        },
        clearData(stateKey) {
            if (isEmpty(stateKey)) return
            this.data = { ...this.data, ...{ [stateKey]: { ...this.data[stateKey], ...{ data: {} } } } }
            this.selected = { ...this.selected, ...{ [stateKey]: { ...this.selected[stateKey], ...{ data: {} } } } }
        },
        setData(data) {
            this.data = data
        },
        setSelected(data) {
            this.selected = data
        },
    },
});

if (import.meta.hot) {
    import.meta.hot.accept(acceptHMRUpdate(useRSlideDataStore, import.meta.hot));
}