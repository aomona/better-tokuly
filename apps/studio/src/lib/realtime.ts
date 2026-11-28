import { common, realtime as rt } from "@tokuly/api";
import { RealtimeClient } from "@tokuly/realtime";
import { api } from "./api";
import { APP_VERSION } from "./config";
import { deviceId } from "./desktop";

/**
 * The studio's realtime connection. The system webview has no WebTransport
 * (WebKit), so it speaks WebSocket. Started once signed in; a new sign-in
 * starts the app over (`main.tsx`), so it never outlives its account.
 */
export const realtime = new RealtimeClient({
  async getEndpoints() {
    const endpoints = await api.service(rt.RealtimeService).getEndpoints({});
    return {
      webtransportUrl: endpoints.webtransportUrl,
      webtransportCertHashes: endpoints.webtransportCertHashes,
      websocketUrl: endpoints.websocketUrl,
    };
  },
  getAccessToken: () => api.session.accessToken(),
  refreshAccessToken: () => api.session.refresh(),
  platform: common.Platform.DESKTOP,
  appVersion: `studio-${APP_VERSION}`,
  deviceId: deviceId(),
  webTransport: false,
});
