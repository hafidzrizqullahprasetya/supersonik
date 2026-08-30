const api = window.ApiClient || window.SupabaseAPI;
const loginView = document.querySelector("#login-view");
const dashboardView = document.querySelector("#dashboard-view");
const loginForm = document.querySelector("#login-form");
const loginStatus = document.querySelector("#login-status");
const dashboardStatus = document.querySelector("#dashboard-status");
const chantList = document.querySelector("#chant-admin-list");
const chantForm = document.querySelector("#chant-form");
const settingsForm = document.querySelector("#settings-form");
const modal = document.querySelector("#admin-modal");
const modalTitle = document.querySelector("#modal-title");
const modalMessage = document.querySelector("#modal-message");
const modalActions = document.querySelector("#modal-actions");
const modalKicker = document.querySelector("#modal-kicker");
const editorAudio = document.querySelector("#editor-audio");

const mediaPreviews = {
  hero: document.querySelector("#hero-preview"),
  logo: document.querySelector("#logo-preview"),
  collaborator: document.querySelector("#collaborator-preview")
};

const mediaInputs = {
  audio: document.querySelector("#audio-file"),
  hero: document.querySelector("#hero-file"),
  logo: document.querySelector("#logo-file"),
  collaborator: document.querySelector("#collaborator-file")
};

let chants = [];
let settings = {};
let closeModal = null;

function showModal({ title, message, tone = "success", confirm = false }) {
  modalTitle.textContent = title;
  modalMessage.textContent = message;
  modalKicker.textContent = tone === "error" ? "CIVILION ADMIN / ERROR" : "CIVILION ADMIN";
  modalActions.replaceChildren();
  return new Promise((resolve) => {
    closeModal = (value) => {
      modal.hidden = true;
      closeModal = null;
      resolve(value);
    };
    if (confirm) {
      const cancel = document.createElement("button");
      cancel.className = "secondary";
      cancel.textContent = "Batal";
      cancel.addEventListener("click", () => closeModal(false), { once: true });
      modalActions.append(cancel);
    }
    const action = document.createElement("button");
    action.className = confirm ? "danger" : "";
    action.textContent = confirm ? "Hapus" : "Tutup";
    action.addEventListener("click", () => closeModal(true), { once: true });
    modalActions.append(action);
    modal.hidden = false;
    action.focus();
  });
}

modal.addEventListener("click", (event) => {
  if (event.target === modal && closeModal) closeModal(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modal.hidden && closeModal) closeModal(false);
});

const defaultSources = [
  ["Teknik Gadjah Mada", "TeknikGadjahMadaGitar.mp3", "audio/mpeg"],
  ["Bela Kau", "syalalaGitar.mp3", "audio/mpeg"],
  ["CIVILION yang Kutunggu", "SupersonikYangKutungguGitar.mp3", "audio/mpeg"],
  ["La Grande Teknik", "LaGrandeGitar.mp3", "audio/mpeg"],
  ["Kemenangan", "KemenanganGitar.mp3", "audio/mpeg"],
  ["Hari Ini", "HariIniGitar.mp3", "audio/mpeg"],
  ["Bukalah Matamu", "BukalahMatamuGitar", "audio/mpeg"],
  ["Ayo Bang Ayo Neng", "AyoBangGitar.mp3", "audio/mpeg"],
  ["We Are The Champion", "weAreThe.wav", "audio/wav"],
  ["Andeca Andeci", "andecaAndeci.wav", "audio/wav"],
  ["Pesta Pora", "kamiPemenangnya.wav", "audio/wav"],
  ["Teknik Datang Lagi", "kamiDatangLagi.wav", "audio/wav"],
  ["Terbaik Untukmu", "terbaikUntukmu.wav", "audio/wav"],
  ["Biru-Biru (Basket) Teknik", "hitamHitam.wav", "audio/wav"],
  ["CIVILION Tunjukkan Aksimu", "supersonikTunjukkanAksimu.wav", "audio/wav"],
  ["Seiring Jejak Langkah (POZNAN DANCE)", "seiringJejakLangkahku.wav", "audio/wav"],
  ["Syalala Tunjukkan Semangatmu", "syalalalaTunjukkan.wav", "audio/wav"],
  ["Kukibarkan", "kukibarkanBendera.wav", "audio/wav"],
  ["Teknik Satu", "teknikSatu.wav", "audio/wav"],
  ["Kalau Aku Teknik", "kalauAkuTeknik.wav", "audio/wav"],
  ["Teknik Jaya", "ayoTeknikJaya.wav", "audio/wav"],
  ["Ji Ro Lu Pat", "jiRoLuPat.wav", "audio/wav"],
  ["Disini CIVILION", "disiniSupersonik.wav", "audio/wav"],
  ["Eee Ayo Ayo Ayo", "yoAyoTeknikku.wav", "audio/wav"],
  ["Jangan Lawan", "sudahKubilang.wav", "audio/wav"],
  ["Ambrol Protol", "ambrolProtol.wav", "audio/wav"],
  ["Nama Hewan dan Artinya", "namaHewan.wav", "audio/wav"],
  ["Dudidudidam", "dudiDudiDam.wav", "audio/wav"]
];

function setStatus(element, message, error = true) {
  element.textContent = message;
  element.style.color = error ? "var(--red)" : "#287343";
}

function flattenSettings() {
  settingsForm.querySelectorAll("[name]").forEach((field) => {
    const [group, key] = field.name.split(".");
    field.value = settings[group]?.[key] || "";
  });
  updatePreviews();
}

function updatePreviews() {
  setPreview(mediaPreviews.hero, settings.hero?.background_url || "public/assets/images/hero-bg.webp", "public/assets/images/hero-bg.webp");
  setPreview(mediaPreviews.logo, settings.branding?.logo_url || "public/assets/images/logo-civilion.jpg", "public/assets/images/logo-civilion.jpg");
  setPreview(mediaPreviews.collaborator, settings.branding?.collaborator_logo_url || "public/assets/images/logo-civilion.jpg", "public/assets/images/logo-civilion.jpg");
}

function setPreview(preview, url, fallback = "") {
  if (url) {
    const resolved = api.resolveUrl(url);
    preview.onerror = () => {
      if (fallback && preview.src !== new URL(fallback, window.location.href).href) {
        preview.src = fallback;
        return;
      }
      preview.hidden = true;
    };
    preview.src = resolved;
    preview.hidden = false;
  } else {
    preview.removeAttribute("src");
    preview.hidden = true;
  }
}

function collectSettings() {
  const next = {};
  settingsForm.querySelectorAll("[name]").forEach((field) => {
    const [group, key] = field.name.split(".");
    next[group] ||= {};
    next[group][key] = field.value;
  });
  return next;
}

function validateMedia(file, kind) {
  const maxSize = kind === "audio" ? 50 * 1024 * 1024 : 15 * 1024 * 1024;
  if (file.size > maxSize) {
    throw new Error(`Ukuran ${kind} maksimal ${kind === "audio" ? "50MB" : "15MB"}.`);
  }
}

async function uploadSettingMedia(file, group, fieldName) {
  validateMedia(file, group === "hero" || group === "branding" ? "image" : "audio");
  const folder = group === "hero" ? "hero" : group === "branding" ? "logo" : "misc";
  const url = await api.uploadMedia(file, folder);
  settings[group] ||= {};
  settings[group][fieldName] = url;
  settingsForm.elements[`${group}.${fieldName}`].value = url;
  updatePreviews();
  await api.saveSettings({ [group]: settings[group] });
  await showModal({ title: "Upload berhasil", message: `${group} sudah diperbarui dan siap dipakai website.` });
}

async function deleteSettingMedia(group, fieldName) {
  const url = settings[group]?.[fieldName];
  if (!url || !(await showModal({ title: "Hapus file?", message: "File ini akan dihapus dari server dan website tidak akan memakainya lagi.", tone: "error", confirm: true }))) return;
  const path = api.mediaPath(url);
  if (path) await api.deleteMedia(path);
  settings[group][fieldName] = "";
  settingsForm.elements[`${group}.${fieldName}`].value = "";
  updatePreviews();
  await api.saveSettings({ [group]: settings[group] });
  await showModal({ title: "File terhapus", message: "Media sudah dihapus dari server dan pengaturan." });
}

function renderChants() {
  chantList.replaceChildren(...chants.map((chant, index) => {
    const row = document.createElement("div");
    row.className = "admin-chant";
    row.innerHTML = `<span class="admin-chant-number">${String(index + 1).padStart(2, "0")}</span><span><strong class="admin-chant-title"></strong><br><small>${chant.published ? "Published" : "Draft"}</small></span><button type="button" aria-label="Edit chant">→</button>`;
    row.querySelector(".admin-chant-title").textContent = chant.title.replace(/supersonik/gi, "CIVILION");
    row.querySelector("button").addEventListener("click", () => openEditor(chant));
    return row;
  }));
}

function openEditor(chant = null) {
  chantForm.hidden = false;
  chantForm.elements.id.value = chant?.id || "";
  chantForm.elements.title.value = chant?.title || "";
  chantForm.elements.sort_order.value = chant?.sort_order ?? chants.length;
  chantForm.elements.audio_url.value = chant?.audio_url || "";
  chantForm.elements.audio_type.value = chant?.audio_type || "audio/mpeg";
  chantForm.elements.published.checked = chant?.published ?? true;
  chantForm.elements.lyrics.value = (chant?.lyrics || []).join("\n");

  if (chant?.audio_url) {
    editorAudio.src = api.resolveUrl(chant.audio_url);
    editorAudio.hidden = false;
  } else {
    editorAudio.removeAttribute("src");
    editorAudio.hidden = true;
  }

  document.querySelector("#chant-editor-title").textContent = chant ? "Edit chant" : "Chant baru";
  document.querySelector("#delete-chant-button").hidden = !chant;
  chantForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function loadDashboard() {
  const [chantRows, settingRows] = await Promise.all([
    api.getChants(),
    api.getSettings()
  ]);
  chants = chantRows || [];
  settings = settingRows || {};
  renderChants();
  flattenSettings();
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setStatus(loginStatus, "Memproses...");
  try {
    const data = new FormData(loginForm);
    await api.signIn(data.get("email"), data.get("password"));
    await showDashboard();
  } catch (error) {
    const hint = error.message || "Email atau password salah.";
    setStatus(loginStatus, hint);
    await showModal({ title: "Login gagal", message: hint, tone: "error" });
  }
});

async function showDashboard() {
  loginView.hidden = true;
  dashboardView.hidden = false;
  try {
    await loadDashboard();
  } catch (error) {
    setStatus(dashboardStatus, `Gagal memuat data: ${error.message}`);
  }
}

document.querySelector("#logout-button").addEventListener("click", async () => {
  await api.signOut();
  dashboardView.hidden = true;
  loginView.hidden = false;
});

document.querySelector("#new-chant-button").addEventListener("click", () => openEditor());
document.querySelector("#close-editor").addEventListener("click", () => { chantForm.hidden = true; });

chantForm.elements.audio_url.addEventListener("input", () => {
  const val = chantForm.elements.audio_url.value;
  if (val) {
    editorAudio.src = api.resolveUrl(val);
    editorAudio.hidden = false;
  } else {
    editorAudio.removeAttribute("src");
    editorAudio.hidden = true;
  }
});

mediaInputs.audio.addEventListener("change", async () => {
  const file = mediaInputs.audio.files[0];
  if (!file) return;
  try {
    validateMedia(file, "audio");
    const url = await api.uploadMedia(file, "audio");
    chantForm.elements.audio_url.value = url;
    editorAudio.src = api.resolveUrl(url);
    editorAudio.hidden = false;
    await showModal({ title: "Audio berhasil diupload", message: "Simpan chant untuk mengaitkan audio ini ke data lagu." });
  } catch (error) {
    await showModal({ title: "Upload audio gagal", message: error.message, tone: "error" });
  }
});

document.querySelector("#delete-audio-button").addEventListener("click", async () => {
  const url = chantForm.elements.audio_url.value;
  if (!url) return;
  if (!(await showModal({ title: "Hapus audio?", message: "Audio akan dihapus dari server dan URL akan dikosongkan.", tone: "error", confirm: true }))) return;
  try {
    const path = api.mediaPath(url);
    if (path) await api.deleteMedia(path);
    chantForm.elements.audio_url.value = "";
    editorAudio.removeAttribute("src");
    editorAudio.hidden = true;
    await showModal({ title: "Audio terhapus", message: "Audio sudah dihapus. Klik simpan untuk memperbarui chant." });
  } catch (error) {
    await showModal({ title: "Gagal menghapus audio", message: error.message, tone: "error" });
  }
});

mediaInputs.hero.addEventListener("change", async () => {
  const file = mediaInputs.hero.files[0];
  if (!file) return;
  try {
    await uploadSettingMedia(file, "hero", "background_url");
  } catch (error) {
    await showModal({ title: "Upload background gagal", message: error.message, tone: "error" });
  }
});

mediaInputs.logo.addEventListener("change", async () => {
  const file = mediaInputs.logo.files[0];
  if (!file) return;
  try {
    await uploadSettingMedia(file, "branding", "logo_url");
  } catch (error) {
    await showModal({ title: "Upload logo gagal", message: error.message, tone: "error" });
  }
});

mediaInputs.collaborator.addEventListener("change", async () => {
  const file = mediaInputs.collaborator.files[0];
  if (!file) return;
  try {
    await uploadSettingMedia(file, "branding", "collaborator_logo_url");
  } catch (error) {
    await showModal({ title: "Upload logo gagal", message: error.message, tone: "error" });
  }
});

settingsForm.elements["hero.background_url"].addEventListener("input", () => setPreview(mediaPreviews.hero, settingsForm.elements["hero.background_url"].value, "public/assets/images/hero-bg.webp"));
settingsForm.elements["branding.logo_url"].addEventListener("input", () => setPreview(mediaPreviews.logo, settingsForm.elements["branding.logo_url"].value, "public/assets/images/logo-civilion.jpg"));
settingsForm.elements["branding.collaborator_logo_url"].addEventListener("input", () => setPreview(mediaPreviews.collaborator, settingsForm.elements["branding.collaborator_logo_url"].value, "public/assets/images/logo-civilion.jpg"));

document.querySelector("#delete-hero-button").addEventListener("click", async () => {
  try { await deleteSettingMedia("hero", "background_url"); } catch (error) { await showModal({ title: "Gagal menghapus background", message: error.message, tone: "error" }); }
});

document.querySelector("#delete-logo-button").addEventListener("click", async () => {
  try { await deleteSettingMedia("branding", "logo_url"); } catch (error) { await showModal({ title: "Gagal menghapus logo", message: error.message, tone: "error" }); }
});

document.querySelector("#delete-collaborator-button").addEventListener("click", async () => {
  try { await deleteSettingMedia("branding", "collaborator_logo_url"); } catch (error) { await showModal({ title: "Gagal menghapus logo", message: error.message, tone: "error" }); }
});

chantForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(chantForm);
  const row = {
    title: data.get("title"),
    sort_order: Number(data.get("sort_order")),
    audio_url: data.get("audio_url"),
    audio_type: data.get("audio_type"),
    lyrics: data.get("lyrics").split("\n").map((line) => line.trim()).filter(Boolean),
    published: data.get("published") === "on"
  };
  try {
    const id = data.get("id");
    if (id) await api.updateChant(id, row);
    else await api.createChant(row);
    await loadDashboard();
    chantForm.hidden = true;
    setStatus(dashboardStatus, "Chant tersimpan.", false);
    await showModal({ title: "Tersimpan", message: "Judul, lagu, lirik, urutan, dan status publikasi sudah diperbarui." });
  } catch (error) {
    setStatus(dashboardStatus, `Gagal menyimpan: ${error.message}`);
    await showModal({ title: "Gagal menyimpan", message: error.message, tone: "error" });
  }
});

document.querySelector("#delete-chant-button").addEventListener("click", async () => {
  const id = chantForm.elements.id.value;
  if (!id || !(await showModal({ title: "Hapus chant?", message: "Data lagu dan lirik ini akan dihapus permanen dari database.", tone: "error", confirm: true }))) return;
  try {
    await api.deleteChant(id);
    await loadDashboard();
    chantForm.hidden = true;
    await showModal({ title: "Terhapus", message: "Chant berhasil dihapus." });
  } catch (error) {
    setStatus(dashboardStatus, `Gagal menghapus: ${error.message}`);
    await showModal({ title: "Gagal menghapus", message: error.message, tone: "error" });
  }
});

document.querySelector("#seed-button").addEventListener("click", async () => {
  if (!(await showModal({ title: "Import chant default?", message: "28 chant default akan dibuat atau diperbarui.", confirm: true }))) return;
  try {
    for (const [title, filename, audio_type] of defaultSources) {
      await api.createChant({
        title,
        sort_order: defaultSources.findIndex(s => s[0] === title),
        audio_url: `https://ekarahmadi.github.io/supersonikChant/${filename}`,
        audio_type,
        lyrics: window.CIVILION_LYRICS ? window.CIVILION_LYRICS[filename] || [] : [],
        published: true
      });
    }
    await loadDashboard();
    setStatus(dashboardStatus, "28 chant berhasil diimport.", false);
    await showModal({ title: "Import berhasil", message: "28 chant default sudah masuk ke library." });
  } catch (error) {
    setStatus(dashboardStatus, `Import gagal: ${error.message}`);
    await showModal({ title: "Import gagal", message: error.message, tone: "error" });
  }
});

document.querySelectorAll(".tab-button").forEach((button) => button.addEventListener("click", () => {
  document.querySelectorAll(".tab-button").forEach((item) => item.classList.toggle("active", item === button));
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.hidden = panel.id !== `${button.dataset.tab}-tab`;
    panel.classList.toggle("active", panel.id === `${button.dataset.tab}-tab`);
  });
}));

document.querySelector("#save-settings-button").addEventListener("click", async () => {
  try {
    const next = collectSettings();
    await api.saveSettings(next);
    settings = next;
    setStatus(dashboardStatus, "Pengaturan tersimpan.", false);
    await showModal({ title: "Settings tersimpan", message: "Konten halaman publik sudah diperbarui." });
  } catch (error) {
    setStatus(dashboardStatus, `Gagal menyimpan setting: ${error.message}`);
    await showModal({ title: "Gagal menyimpan settings", message: error.message, tone: "error" });
  }
});

if (api.getSession()) showDashboard();
