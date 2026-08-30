/**
 * CIVILION 1949 — API Client
 * Location: src/js/modules/api-client.js (canonical)
 * Root fallback: api-client.js (deprecated)
 * Depends: window.API_CONFIG (src/js/config/api.js)
 */

(() => {
  const sessionKey = "civilion_admin_session";

  function getBaseUrl() {
    const config = window.API_CONFIG || {};
    return (config.baseUrl || "http://localhost:1949").replace(/\/+$/, "");
  }

  function getSession() {
    try {
      return JSON.parse(localStorage.getItem(sessionKey) || "null");
    } catch {
      return null;
    }
  }

  function setSession(session) {
    if (session) {
      localStorage.setItem(sessionKey, JSON.stringify(session));
    } else {
      localStorage.removeItem(sessionKey);
    }
  }

  function resolveUrl(url) {
    if (!url) return "";
    if (
      url.startsWith("http://") ||
      url.startsWith("https://") ||
      url.startsWith("data:") ||
      url.startsWith("blob:")
    ) {
      // If it still points to old supabase storage, replace with local backend url
      const marker = "/storage/v1/object/public/media/";
      if (url.includes(marker)) {
        const subpath = url.split(marker)[1];
        return `${getBaseUrl()}/media/${subpath}`;
      }
      return url;
    }
    if (url.startsWith("/media/") || url.startsWith("media/")) {
      const cleanPath = url.startsWith("/") ? url : `/${url}`;
      return `${getBaseUrl()}${cleanPath}`;
    }
    return url;
  }

  async function request(path, options = {}) {
    const base = getBaseUrl();
    const session = getSession();
    const headers = { ...(options.headers || {}) };

    if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }

    if (session?.access_token) {
      headers.Authorization = `Bearer ${session.access_token}`;
    }

    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    const response = await fetch(`${base}${cleanPath}`, {
      ...options,
      headers
    });

    if (!response.ok) {
      let message = `${response.status} ${response.statusText}`;
      try {
        const errJson = await response.json();
        message = errJson.error || errJson.message || message;
      } catch {
        const text = await response.text().catch(() => "");
        if (text) message = text;
      }
      throw new Error(message);
    }

    if (response.status === 204) return null;
    return response.json();
  }

  const ApiClient = {
    getBaseUrl,
    getSession,
    setSession,
    resolveUrl,
    request,

    async signIn(email, password) {
      const data = await request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      setSession(data);
      return data;
    },

    async signOut() {
      setSession(null);
    },

    async getSettings() {
      return request("/api/settings");
    },

    async saveSettings(settings) {
      return request("/api/settings", {
        method: "PUT",
        body: JSON.stringify(settings)
      });
    },

    async getChants() {
      return request("/api/chants");
    },

    async createChant(chant) {
      return request("/api/chants", {
        method: "POST",
        body: JSON.stringify(chant)
      });
    },

    async updateChant(id, chant) {
      return request(`/api/chants/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(chant)
      });
    },

    async deleteChant(id) {
      return request(`/api/chants/${encodeURIComponent(id)}`, {
        method: "DELETE"
      });
    },

    async uploadMedia(pathOrName, file) {
      const actualFile = file instanceof File || file instanceof Blob ? file : pathOrName;
      let folder = "misc";
      if (typeof pathOrName === "string" && pathOrName.includes("/")) {
        folder = pathOrName.split("/")[0];
      } else if (typeof file === "string") {
        folder = file;
      }

      const formData = new FormData();
      formData.append("folder", folder);
      formData.append("file", actualFile);

      const result = await request(`/api/media/upload?folder=${encodeURIComponent(folder)}`, {
        method: "POST",
        body: formData
      });
      return result.url;
    },

    async deleteMedia(urlOrPath) {
      if (!urlOrPath) return;
      let path = urlOrPath;
      if (path.includes("/media/")) {
        path = path.split("/media/")[1];
      }
      return request(`/api/media/${path}`, {
        method: "DELETE"
      });
    },

    mediaPath(url) {
      if (!url) return null;
      if (url.includes("/media/")) return url.split("/media/")[1];
      return null;
    },

    // Compatibility layer with existing calls
    async select(table) {
      if (table === "site_settings") {
        const settingsMap = await request("/api/settings");
        return Object.entries(settingsMap).map(([key, value]) => ({ key, value }));
      }
      if (table === "chants") {
        return request("/api/chants");
      }
      return [];
    },

    async insert(table, row) {
      if (table === "chants") {
        return request("/api/chants", {
          method: "POST",
          body: JSON.stringify(row)
        });
      }
      throw new Error(`Insert not supported on table ${table}`);
    },

    async update(table, id, row) {
      if (table === "chants") {
        return request(`/api/chants/${encodeURIComponent(id)}`, {
          method: "PUT",
          body: JSON.stringify(row)
        });
      }
      throw new Error(`Update not supported on table ${table}`);
    },

    async remove(table, id) {
      if (table === "chants") {
        return request(`/api/chants/${encodeURIComponent(id)}`, {
          method: "DELETE"
        });
      }
      throw new Error(`Remove not supported on table ${table}`);
    },

    async upsert(table, rows) {
      if (table === "site_settings") {
        const payload = {};
        for (const row of rows) {
          payload[row.key] = row.value;
        }
        return request("/api/settings", {
          method: "PUT",
          body: JSON.stringify(payload)
        });
      }
      if (table === "chants") {
        const results = [];
        for (const row of rows) {
          if (row.id) {
            results.push(await request(`/api/chants/${encodeURIComponent(row.id)}`, {
              method: "PUT",
              body: JSON.stringify(row)
            }));
          } else {
            results.push(await request("/api/chants", {
              method: "POST",
              body: JSON.stringify(row)
            }));
          }
        }
        return results;
      }
      throw new Error(`Upsert not supported on table ${table}`);
    }
  };

  window.ApiClient = ApiClient;
  window.SupabaseAPI = ApiClient;
})();
