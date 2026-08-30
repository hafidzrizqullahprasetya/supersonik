/**
 * CIVILION 1949 — Public Content Loader
 * Location: src/js/modules/public-content.js (canonical)
 * Fetches settings + chants via ApiClient, overrides static HTML.
 */

window.civilionContentPromise = (async () => {
  try {
    const api = window.ApiClient || window.SupabaseAPI;
    if (!api) return null;

    const [settings, chants] = await Promise.all([
      api.getSettings ? api.getSettings() : api.select("site_settings").then(rows => Object.fromEntries(rows.map(r => [r.key, r.value]))),
      api.getChants ? api.getChants() : api.select("chants")
    ]);

    const byKey = settings || {};
    const hero = byKey.hero || {};
    const release = byKey.release || {};
    const branding = byKey.branding || {};
    const footer = byKey.footer || {};

    const setText = (selector, value) => {
      const element = document.querySelector(selector);
      if (element && value != null) element.textContent = value;
    };

    const setEyebrow = (selector, value) => {
      const element = document.querySelector(selector);
      if (element && value != null) element.lastChild.textContent = ` ${value}`;
    };

    if (hero.eyebrow) setEyebrow(".hero .eyebrow", hero.eyebrow);
    if (hero.title) setText("#hero-title span", hero.title);
    if (hero.title_emphasis !== undefined) setText("#hero-title em", hero.title_emphasis);
    if (hero.description) setText(".hero-bottom p", hero.description);
    if (hero.location) setText(".hero-meta span:last-child", hero.location);

    if (release.eyebrow) setEyebrow(".release-heading .eyebrow", release.eyebrow);
    if (release.title) setText("#release-title span:first-child", release.title);
    if (release.title_emphasis !== undefined) setText("#release-title span:last-child", release.title_emphasis);
    if (release.cover_label) setText(".record-copy > span", release.cover_label);
    if (release.cover_title) setText(".record-copy strong", release.cover_title);

    if (footer.text) setText(".site-footer > p", footer.text);

    if (hero.background_url) {
      const bgUrl = api.resolveUrl(hero.background_url);
      document.querySelector(".hero-media").style.backgroundImage = `url("${bgUrl}")`;
    }

    if (branding.logo_url) {
      const logoUrl = api.resolveUrl(branding.logo_url);
      document.querySelectorAll(".brand-logo").forEach((logo) => {
        logo.src = logoUrl;
      });
    }

    if (branding.collaborator_logo_url) {
      const collabUrl = api.resolveUrl(branding.collaborator_logo_url);
      const collabImg = document.querySelector(".logo-image-row img");
      if (collabImg) collabImg.src = collabUrl;
    }

    if (branding.source_url) {
      document.querySelectorAll('a[href*="sites.google.com"], a[href*="instagram.com"]').forEach((link) => {
        link.href = branding.source_url;
      });
    }

    if (Array.isArray(chants) && chants.length) {
      const list = document.querySelector(".chant-list");
      const detail = document.querySelector(".chant-detail");
      list.replaceChildren();

      if (!window.CIVILION_LYRICS) window.CIVILION_LYRICS = {};

      chants.forEach((chant, index) => {
        const entry = document.createElement("div");
        entry.className = "chant-entry";
        const button = document.createElement("button");
        button.type = "button";
        button.className = "chant-item";
        button.setAttribute("aria-expanded", "false");
        button.dataset.title = chant.title.replace(/supersonik/gi, "CIVILION");
        button.dataset.databaseContent = "true";

        const resolvedAudioUrl = api.resolveUrl(chant.audio_url);
        button.dataset.source = resolvedAudioUrl;
        button.dataset.type = chant.audio_type || "audio/mpeg";
        button.innerHTML = `<span>${String(index + 1).padStart(2, "0")}</span><strong></strong><b class="chant-icon" aria-hidden="true"><i class="fa-solid fa-arrow-up-right-from-square"></i></b>`;
        button.querySelector("strong").textContent = chant.title;
        entry.append(button);
        list.append(entry);

        const lyricsKey = (chant.audio_url || "").split("/").pop();
        if (lyricsKey) {
          window.CIVILION_LYRICS[lyricsKey] = (chant.lyrics || []).map((line) => line.replace(/supersonik/gi, "CIVILION"));
        }
      });

      if (detail && list.firstElementChild) {
        list.firstElementChild.append(detail);
      }
    }
  } catch (error) {
    console.warn("Backend API content fallback:", error.message);
  } finally {
    document.body.classList.remove("content-loading");
  }
  return null;
})();
