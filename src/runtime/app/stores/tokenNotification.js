import { useI18n } from "vue-i18n";
const { api } = helper();
const { locale } = useI18n();
export const useTokenNotification = defineStore("TokenNotification", {
  state: () => ({
    total: 0,
  }),
  getters: {
    data: (state) => state.total,
  },
  actions: {
    async create() {
      try {
        let dataSend = {
          Language: locale.value,
          Token: fbToken.value,
          UserId: dataUser.getData.UserId,
          DeviceId: deviceId,
          AppMode: "",
        };
        const { data, error } = await useHttp(api.notification.createToken, {
          method: "POST",
          data: dataSend,
        });
        if (error.value) throw error.value;
      } catch (e) {
        toast.add({
          color: "red",
          title: `${e.Message}`,
        });
      }
    },
  },
});

if (import.meta.hot) {
  import.meta.hot.accept(
    acceptHMRUpdate(useTokenNotification, import.meta.hot)
  );
}
