import type { HttpOptions, HeaderResult } from "../../../../../../../RITHTHY_TRANSPORT_TRACKING_APP_NUXT/app/models/http.js";
import { useCookie, useUserData } from "#imports";

export default function useOptions(
  url: string,
  options?: HttpOptions
): HeaderResult | undefined {
  const { str, config } = helper();
  const userCatch = useUserData().value;
  const locale = useCookie(str.langCode);
  const deviceId = getDeviceId();
  const lang = locale.value ?? "en";
  const dbCookie = useCookie(str.dbCode);
  const access_token = useCookie('rty_access_token').value || null;
  let authorization = "";

  // if (!options?.isGlobal && !userCatch) return;
  console.log("BasicKey--------------:", config.basicKey);
  // if (!options?.isGlobal) {
  //   const val: any = useUserData().value;
  //   console.log("Val=-------------> ", val)

  //   authorization = `${val.token_type} ${val.access_token}`;
  // } else {
  //   authorization = `basic ${config.basicKey}`;
  // }

  if (!options?.isGlobal) {
    const val: any = useUserData().value;

    authorization = val?.access_token
      ? `Bearer ${val.access_token}`
      : "";
  } else {
    authorization = `Bearer ${access_token}`
  }

  let newHeader;

  if (isNotEmpty(options?.headers)) {
    newHeader = options?.headers;

    delete options?.headers;
  }

  console.log("Option URL ----> ", { url: url, options: options })

  options = {
    ...{
      headers: {
        ...{
          Authorization: authorization,
          "Content-Type": "application/json",
          Accept: "application/json, text/javascript, */*; q=0.01",
          lang,
          rty_device_id: deviceId,
          rty_database: dbCookie.value,
          'Rty-Database': dbCookie.value || '',
        },
        ...newHeader,
      },
    },
    ...options,
  };

  console.log("Url full --------> ", { url: getUrl(url, options?.isWeb), options })
  return { url: getUrl(url, options?.isWeb), options };
}
