// export const useAuthorizeIframe = authorizeIframe;

// async function authorizeIframe(data, retry = 0) {
//   const dom = document.getElementById("SETATHORIZECOOKIE");

//   if (!dom && retry < 1000) {
//     await new Promise((r) => setTimeout(r, 300));
//     return authorizeIframe(data, retry + 1);
//   }

//   if (data) dom?.contentWindow.postMessage(data, "*");
//   return ref(dom);
// }

const FRAME_ID = "SETATHORIZECOOKIE";

const waitForFrame = async (timeout) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const el = document.getElementById(FRAME_ID);
    if (el?.contentWindow) return el;
    await new Promise((r) => setTimeout(r, 50));
  }
  return null;
};

export const useAuthorizeIframe = async (data, { timeout = 5000 } = {}) => {
  if (import.meta.server || !data) return false;

  const frame = await waitForFrame(timeout);
  if (!frame) {
    console.warn("[authorizeIframe] iframe not found");
    return false;
  }

  const origin = new URL(frame.src, location.href).origin;
  const id = crypto.randomUUID();

  return new Promise((resolve) => {
    let timer, deadline;
    const done = (ok) => {
      clearInterval(timer);
      clearTimeout(deadline);
      window.removeEventListener("message", onAck);
      resolve(ok);
    };
    const onAck = (e) => {
      if (e.origin !== origin || e.source !== frame.contentWindow) return;
      if (e.data?.id === id) done(e.data.ok !== false);
    };
    window.addEventListener("message", onAck);

    const send = () => frame.contentWindow?.postMessage({ ...data, id }, origin);
    send();
    timer = setInterval(send, 250);
    deadline = setTimeout(() => {
      console.warn("[authorizeIframe] no ack from iframe");
      done(false);
    }, timeout);
  });
};

// import { ref } from "vue";

// export const useAuthorizeIframe = authorizeIframe;

// async function authorizeIframe(data, retry = 0) {
//   const dom = document.getElementById("SETATHORIZECOOKIE");

//   if (!dom) {
//     if (retry >= 1000) {
//       throw new Error("Authorization iframe not found.");
//     }

//     await new Promise((resolve) => setTimeout(resolve, 300));

//     return authorizeIframe(data, retry + 1);
//   }

//   if (data) {
//     dom.contentWindow?.postMessage(data, "*");
//     // dom.contentWindow?.postMessage(data, "https://your-trusted-origin.com");
//   }

//   return ref(dom);
// }