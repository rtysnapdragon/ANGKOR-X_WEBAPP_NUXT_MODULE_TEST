// import { useLocalePath, useCookie } from "#imports";
// export default (path) => {
//   const cookie = useCookie("i18n_redirected").value;
//   return cookie != "en" ? `/${cookie}${path}` : path;
// };

import { useCookie } from "#imports";

export default function localePath(path) { //Note: This assumes en is your default language, as configured in nuxt.config.ts.
  const cookie = useCookie("i18n_redirected");
  const locale = cookie.value || "en";

  // Remove an existing language prefix.
  const cleanPath = String(path).replace(
    /^\/[a-z]{2}(?=\/|$)/,
    ""
  ) || "/";

  // Default language has no prefix.
  return locale === "en"
    ? cleanPath
    : `/${locale}${cleanPath}`;
}


