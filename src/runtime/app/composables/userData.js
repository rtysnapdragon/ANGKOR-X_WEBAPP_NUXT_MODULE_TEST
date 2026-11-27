// app/composables/userData.js
import { ref } from "vue";

const SECRET = "rtuserdata"; // shipped in the bundle: obfuscation, not protection
const KEY = "rty_user_data";
const ACCESS_KEY = "rty_access_token";

const base = () => ({ path: "/", sameSite: "lax", secure: !import.meta.dev });

export const useUserData = (val) => {
  try {
    if (isNotEmpty(val) && typeof val === "object") {
      const persistent = val.remember !== false;
      // undefined => session cookie (RememberMe=false)
      const lifetime = persistent ? val.refresh_lifetime : undefined;

      // Holds the refresh token, so it must live as long as the refresh JWT.
      // Each rotation re-writes it, so the window slides with activity.
      useCookie(KEY, { ...base(), maxAge: lifetime }).value =
        encryptAES(JSON.stringify(val), SECRET);

      // Disappears when the access token does; consumers see "absent" => refresh.
      useCookie(ACCESS_KEY, { ...base(), maxAge: val.expires_in }).value =
        val.access_token;

      return ref(val);
    }

    const data = useCookie(KEY).value;
    if (!isNotEmpty(data)) return ref(null);
    return ref(JSON.parse(decryptAES(data, SECRET)));
  } catch (e) {
    return ref(null);
  }
};

export const clearUserData = () => {
  for (const name of [KEY, ACCESS_KEY, "rty_refresh_token"]) {
    useCookie(name, { path: "/" }).value = null; // null deletes the cookie
  }
};


// // app/composables/userData.js
// import { ref } from "vue";
// const secretKey = "rtuserdata";
// const key = "rty_user_data";

// export const useUserData = (val) => {
//   try {
//     if (isNotEmpty(val) && typeof val == "object") {
//       const data = encryptAES(JSON.stringify(val), secretKey);

//       useCookie(key, {
//         // maxAge: val.expires_in,
//       }).value = data;
//       useCookie('rty_access_token').value = val.access_token
//       useCookie('rty_refresh_token').value = val.refresh_token;
//       return ref(val);
//     } else {
//       const data = useCookie(key).value;

//       if (isNotEmpty(data)) {
//         return ref(JSON.parse(decryptAES(data, secretKey)));
//       } else {
//         throw "Error";
//       }
//     }
//   } catch (e) {
//     return ref(null);
//   }
// };
