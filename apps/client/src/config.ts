const serverUrl = import.meta.env.VITE_SERVER_URL ?? "http://localhost:2567";
const serverWs = import.meta.env.VITE_SERVER_WS ?? deriveWs(serverUrl);

function deriveWs(httpUrl: string): string {
  return httpUrl.replace(/^http/, "ws");
}

export const config = {
  apiBase: `${serverUrl}/api`,
  wsUrl: serverWs,
};
