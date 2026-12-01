import { defineStore, acceptHMRUpdate, helper } from "#imports";
const { api } = helper();

export const useUnreadNotification = defineStore("UnreadNotificationStore", {
  state: () => ({
    total: 0,
    count: 0,
    db: null,
    storeName: "notifications",
    dbName: "ocs-notification-database",
    error: null,
  }),
  getters: {
    data: (state) => state.total,
  },
  actions: {
    async getData() {
      const toast = useToast(); // Ensure `useToast` is called within the action's scope
      try {
        const { data, error } = await useHttp(api.notification.getUnreadCount, {
          method: "post",
        });

        if (error.value) {
          throw error.value;
        }
        this.total = data.value;
      } catch (e) {
        this.error = e;
        if (isNotEmpty(e.Message)) {
          toast.add({
            color: "red",
            title: `${e.Message}`,
          });
        }
      }
    },
    addTotal() {
      this.total++;
    },
    updateTotal(value) {
      this.total = value;
    },
    getNewMessage() {
      this.count++;
    },
  },
});

// Enable Hot Module Replacement (HMR)
if (import.meta.hot) {
  import.meta.hot.accept(
    acceptHMRUpdate(useUnreadNotification, import.meta.hot)
  );
}
