import { useUserData,useToast} from "#imports";
import { useAuth } from './auth';

export const useRefreshToken = performRefreshToken;
let isRefreshing = false;

async function performRefreshToken(force) {
  // wait for other refresh
  if (isRefreshing) {
    await new Promise((r) => setTimeout(r, 1000));
    return useRefreshToken();
  }

  // Check expired
  try {
    const userData = useUserData();
    // not data
    if (!userData.value) return;
    if (!force) {
      let dif;
      try {
        dif = rdate().diff(userData.value?.created_at).seconds;
      } catch {
        dif = Infinity;   // missing/corrupt created_at => age unknown => treat as expired
      }
      // dif = rdate().diff(userData.value?.created_at).seconds;
      const expires_in = userData.value?.expires_in
      const difSeconds = Math.round(dif + 300);
      const margin = Math.min(300, expires_in * 0.1)   // 6 s at 60 s lifetime    // never exceeds the token lifetime
      const isExpired = dif + margin >= expires_in      // refresh at ~54 s

      // const isExpired = !Number.isFinite(dif) || dif + margin >= expires_in
      // const isExpired = difSeconds >= userData.value?.expires_in;
      if (!isExpired) return; // Need to check with expires_in & expires_in flow between backend and frontend especially at backend
    }

    isRefreshing = true;
    await useAuth();
  } finally {
    isRefreshing = false;
  }
}

/*
2. The margin versus ACCESS_TOKEN_EXPIRE_MINUTES. The 300 only works if expires_in is comfortably above 300.

ACCESS_TOKEN_EXPIRE_MINUTES	expires_in	Behaviour
60	3600	refreshes at 3300 s elapsed (fine)
15	900	refreshes at 600 s
6	360	refreshes at 60 s
≤ 5	≤ 300	always true, so every call refreshes

dif         = 3289   // seconds since created_at
difSeconds  = 3589   // dif + 300
expires_in  = 3600
isExpired   = 3589 >= 3600  → false
 */

// let refreshPromise = null;

// export const useRefreshToken = async (force = false) => {
//   // Reuse an existing refresh operation
//   if (refreshPromise) {
//     return await refreshPromise;
//   }

//   const userData = useUserData().value;

//   if (!userData?.refresh_token) {
//     return false;
//   }

//   // Refresh 5 minutes before expiration
//   if (!force) {
//     const expiresAt = userData.expires
//       ? new Date(userData.expires).getTime()
//       : new Date(userData.created_at).getTime() +
//         Number(userData.expires_in) * 1000;

//     if (!Number.isFinite(expiresAt)) {
//       return false;
//     }

//     const remainingMs = expiresAt - Date.now();

//     if (remainingMs > 5 * 60 * 1000) {
//       return true; // Still valid; no refresh required
//     }
//   }

//   refreshPromise = (async () => {
//     try {
//       const result = await useAuth();

//       if (result?.error?.value || !result?.data?.value?.access_token) {
//         return false;
//       }

//       return true;
//     } catch (error) {
//       console.error("Token refresh failed:", error);
//       return false;
//     }
//   })();

//   try {
//     return await refreshPromise;
//   } finally {
//     refreshPromise = null;
//   }
// };