const env = import.meta.env
const BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8080";

const host =
  typeof window !== "undefined"
    ? window.location.hostname
    : "localhost";

const serverUrl =
  import.meta.env.VITE_API_URL ||
  `http://${host}:${import.meta.env.VITE_SERVER_PORT || 8080}`;

export default {
  BASE_URL,
  webUrl: import.meta.env.VITE_WEB_URL || "http://localhost:3001",
  wsUrl: env.VITE_WS_URL,

  apiUrl: serverUrl,

  clfToken: env.VITE_CLOUDFLARE_ANALYTICS_TOKEN,

  // Do not expose real secrets in frontend code.
  apiPaths: {
    otherEndpoints: {
      login: "api/v1/auth/login",
    },
    setup: {
      createPhase: "api/v1/phases/create",
    },
  },

  isDevelopment:env.NODE_ENV === "development",
  firebase: {
    config: {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_PROJECT_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FIREBASE_MESSAGE_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID,
      measurementId:env.VITE_FIREBASE_MEASUREMENT_ID,
    },
    vapidKey: env.VITE_FULL_VAPID_PUBLIC_KEY
  },

  // ── Theme Colors (RGB) ─────────────────────────
  primaryColor: '197, 201, 245',       // Indigo
  darkPrimaryColor: '129, 140, 248',  // Light Indigo
  primaryHoverColor: '154, 158, 202',
  accentColor: '245, 158, 11',        // Amber

  // Semantic
  successColor: '16, 185, 129',
  warningColor: '245, 158, 11',
  dangerColor: '239, 68, 68',
  infoColor: '14, 165, 233',

  // Neutral
  lightBackgroundColor: '248, 250, 252',
  darkBackgroundColor: '15, 23, 42',
  darkPrimaryHoverColor: '91, 93, 114',
};