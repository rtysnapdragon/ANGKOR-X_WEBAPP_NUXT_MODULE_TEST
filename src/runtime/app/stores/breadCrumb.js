import { defineStore, acceptHMRUpdate } from "#imports";
export const useBreadCrumb = defineStore("breadCrumbStore", {
  state: () => ({
    data: {
      hasBack: false,
      toolTip: null,
      label: null,
      fnBack: () => {},
    },
  }),
  actions: {
    add(d) {
      this.data = d;
    },
  },
});

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useBreadCrumb, import.meta.hot));
}


// import { defineStore, acceptHMRUpdate } from "#imports";

// const createDefaultData = () => ({
//   hasBack: false,
//   toolTip: null,
//   label: null,
//   fnBack: () => {},
// });

// export const useBreadCrumb = defineStore("breadCrumbStore", {
//   state: () => ({
//     // true once a page owns the header; RBtnBack uses it to choose between the
//     // page-driven header and the route-derived fallback.
//     isCustom: false,
//     // id of the usePageHeader() instance that registered the header
//     // (null for legacy direct add() calls).
//     owner: null,
//     data: createDefaultData(),
//   }),
//   actions: {
//     add(d, owner = null) {
//       this.data = { ...createDefaultData(), ...d };
//       this.owner = owner;
//       this.isCustom = true;
//     },
//     // Only the registering owner may release, so a page that unmounts AFTER the
//     // next page already registered (in-out transitions) can't wipe its header.
//     release(owner) {
//       if (this.owner === owner) this.reset();
//     },
//     reset() {
//       this.data = createDefaultData();
//       this.owner = null;
//       this.isCustom = false;
//     },
//   },
// });

// if (import.meta.hot) {
//   import.meta.hot.accept(acceptHMRUpdate(useBreadCrumb, import.meta.hot));
// }