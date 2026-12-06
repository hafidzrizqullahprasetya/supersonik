/**
 * API base URL resolver.
 * Priority: localhost -> localStorage (civilion_api_url) -> window.__CIVILION_API_URL__ -> default
 * Keep as global window.API_CONFIG for backward compat with api-client.js.
 */
window.API_CONFIG = {
  baseUrl: (function () {
    const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    if (isLocal) return "http://localhost:1949";
    const saved = localStorage.getItem("civilion_api_url");
    if (saved) return saved.replace(/\/+$/, "");
    return (window.__CIVILION_API_URL__ || "https://civilion-api.hafidz.ai.id").replace(/\/+$/, "");
  })(),
};
