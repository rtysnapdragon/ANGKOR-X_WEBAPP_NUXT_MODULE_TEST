import { ref } from "vue";
import axios from "axios";
import { useOnline, useUserData,getDeviceId} from '#imports'

export const useAuth = async (args = {}) => {
  useToast().add({ title:"Start useAuth!"})
  const route = useRoute();
  const nuxtApp = useNuxtApp()                       // must be sync, before any await
  const REFRESH_DEAD = ['INVALID_REFRESH_TOKEN', 'SESSION_ENDED']
  const { remember, isNew, ...credentials } = args
  const isActionLogin = isNotEmpty(credentials.username) || isNotEmpty(credentials.password)

  const { str, config } = helper();
  const userCatch = useUserData();              // declared before use
  const refreshToken = userCatch.value?.refresh_token

  // if (!isActionLogin && !isNew && !refreshToken) {
  //   // navigateTo(localePath(`/login?next=${to.fullPath}`))
  //   localePath(`/login?next=${encodeURIComponent(route.fullPath)}`)
  //   return { data: ref(null), error: ref({ Code: 'INVALID_REFRESH_TOKEN' }) }
  // }

  // if (isActionLogin || args.isNew) return authRequest(args, nuxtApp)

  // const isNew = args?.isNew ?? false;
  // const remember = args?.remember ?? true;
  const isOnline = useOnline();
  const locale = useCookie(str.langCode).value;
  const deviceId = getDeviceId();
  const dbCode = useCookie(str.dbCode).value;
  // const isActionLogin =
  //   isNotEmpty(args?.username) || isNotEmpty(args?.password);

  try {
    // if (!isOnline.value) {
    //   throw {
    //     response: {
    //       data: {
    //         Message: "No internet connection",
    //         StatusCode: 1001,
    //       },
    //     },
    //   };
    // }

    const toPascalCase = (obj = {}) =>
      Object.fromEntries(
        Object.entries(obj).map(([key, value]) => [
          key.replace(/(^\w|[_-]\w)/g, (match) =>
            match.replace(/[_-]/g, '').toUpperCase()
          ),
          value,
        ])
      )

    const sentAt = Date.now()
    const response = await axios({
      url: getUrl(isNew ? "rtsauth/register" : "rtsauth/oauth"),
      headers: {
        Authorization: `basic ${config.basicKey}`,
        "Content-Type": "application/json",
        rty_device_id: deviceId,
        rty_lang:locale,
        rty_database:dbCode
      },
      method: "post",
      // data: {
      //   ...toPascalCase(args),
      //   Username: args.username ?? "username",
      //   Password: args?.password ?? "password",
      //   RememberMe: args?.remember ?? true,
      //   RefreshToken: isActionLogin ? null : userCatch.value?.refresh_token || useCookie('rty_refresh_token').value,
      // },
      data: isActionLogin || isNew              // was: isLogin || isNew
        ? { ...toPascalCase(credentials), RememberMe: remember ?? false } // if true mean refresh token is so long time
        : { RefreshToken: refreshToken, RememberMe: userCatch.value?.remember },
    });

    let result = response.data;
    
    result = {
      token_type: result.token_type,
      access_token: result.access_token,
      refresh_token: result.refresh_token,
      expires_in: result.expires_in,
      expires: result.expires,
      refresh_lifetime: result.refresh_lifetime,
    };
    result.remember = remember ?? true            // so refresh can resend it

    result.expires_at = sentAt + result.expires_in * 1000
    // iframe: rty_expire: new Date(result.expires_at).toISOString(), and ideally max_age: result.expires_in

    result.created_at = new Date(sentAt)

    // result.created_at = new Date().toISOString();
    // result.created_at = new Date();

    useUserData(result);
    useAuthorizeIframe({
      action: "set_authorize_cookie",
      token: result.access_token,
      // extra: { rty_lang: locale ?? "en", rty_database: dbCode || "", rty_device_id: deviceId },
      data: {
        cookie: {
          rty_lang: locale ?? "en",
          rty_database: dbCode || "",
          rty_device_id: deviceId,
          rty_access_token: result.access_token,
          rty_expire: result.expires,
        },
        sameSite: config.sameSite,
      },
    }).catch(() => false)   // `await` it instead when a redirect follows;
// useAuthorizeIframe({
//   token: result.access_token,
//   extra: { rty_lang: locale ?? "en", rty_database: dbCode || "", rty_device_id: deviceId },
// }).catch(() => false)   // `await` it instead when a redirect follows
    if (isNew && !result?.access_token) return { data: ref({ registered: true }), error: ref(null) }
    return { data: ref(result), error: ref(null) };
  } catch (e) {
    const data = e?.response?.data;
    if (data) {
      // if (data.error == "invalid_grant" && !isActionLogin && !isNew) {
      if (!isActionLogin && !isNew && REFRESH_DEAD.includes(data?.Code)){
        useCookie("rty_user_data").value = null;
        navigateTo(localePath("/login"));
      }
      return { error: ref(data), data: ref(null) };
    } else {
      return { error: ref(e), data: ref(null) };
    }
  }
};
