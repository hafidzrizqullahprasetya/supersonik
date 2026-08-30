/**
 * CIVILION 1949 — Public Player & Interactivity
 * Location: src/js/script.js (canonical)
 * Root fallback: script.js (deprecated) & Interactivity
 * Handles responsive menu, audio playback, CD spinning animation, and lyrics rendering.
 */

window.civilionContentPromise.then(() => {
  // --- UI Elements: Mobile Navigation ---
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".main-nav");

  // Ensure icons have fontawesome markup
  document.querySelectorAll(".chant-icon").forEach((icon) => {
    if (!icon.querySelector(".fa-solid")) {
      icon.innerHTML = '<i class="fa-solid fa-arrow-up-right-from-square"></i>';
    }
  });

  function closeMenu() {
    if (!menuButton || !navigation) return;
    menuButton.setAttribute("aria-expanded", "false");
    const srOnly = menuButton.querySelector(".sr-only");
    if (srOnly) srOnly.textContent = "Buka menu";
    navigation.classList.remove("open");
    document.body.classList.remove("menu-open");
  }

  if (menuButton && navigation) {
    menuButton.addEventListener("click", () => {
      const isOpen = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!isOpen));
      const srOnly = menuButton.querySelector(".sr-only");
      if (srOnly) srOnly.textContent = isOpen ? "Buka menu" : "Tutup menu";
      navigation.classList.toggle("open", !isOpen);
      document.body.classList.toggle("menu-open", !isOpen);
    });

    navigation.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 720) closeMenu();
    });
  }

  // --- UI Elements: Audio Player & Track List ---
  const player = document.querySelector(".player-panel");
  const recordArt = document.querySelector(".record-art");
  const playButton = document.querySelector(".play-button");
  const progressButton = document.querySelector(".progress");
  const currentTime = document.querySelector(".current-time");
  const durationLabel = document.querySelector(".duration");
  const trackTitle = document.querySelector(".track-copy h3");
  const trackLabel = document.querySelector(".track-copy span");
  const trackAudio = document.querySelector(".track-audio");
  const trackSource = trackAudio ? trackAudio.querySelector("source") : null;
  const chantItems = [...document.querySelectorAll(".chant-item")];
  const chantEntries = [...document.querySelectorAll(".chant-entry")];
  const chantDetail = document.querySelector(".chant-detail");
  const lyricsPanel = document.querySelector(".lyrics-panel");
  const lyricsTitle = document.querySelector(".lyrics-heading h3");
  const lyricsLines = document.querySelector(".lyrics-lines");

  // Single source of truth: titles & lyrics from lyrics.js (window.CIVILION_TITLES/LYRICS)
  // Fallback only if that file fails to load – avoids duplication industry principle: DRY
  const titlesBySource = window.CIVILION_TITLES || window.CIVILION_DEFAULT_TITLES || {};
  const lyricsBySource = window.CIVILION_LYRICS || {};

  function sourceFilename(source) {
    if (!source) return "";
    return source.split("/").pop();
  }

  function renderLyrics(item) {
    if (!lyricsTitle || !lyricsLines || !lyricsPanel) return;
    const filename = sourceFilename(item.dataset.source);
    const title = item.dataset.databaseContent
      ? item.dataset.title
      : (titlesBySource[filename] || item.dataset.title);
    const lines = window.CIVILION_LYRICS?.[filename] || lyricsBySource[filename] || [];
    lyricsTitle.textContent = title;
    lyricsLines.replaceChildren(...lines.map((line) => {
      const element = document.createElement("p");
      element.textContent = line;
      return element;
    }));
    lyricsPanel.hidden = lines.length === 0;
  }

  function formatTime(time) {
    if (!Number.isFinite(time)) return "0:00";
    return `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, "0")}`;
  }

  function updateProgress() {
    if (!trackAudio) return;
    const progress = trackAudio.duration ? trackAudio.currentTime / trackAudio.duration : 0;
    if (currentTime) currentTime.textContent = formatTime(trackAudio.currentTime);
    if (durationLabel) durationLabel.textContent = formatTime(trackAudio.duration);
    if (progressButton) {
      progressButton.value = progress * 100;
      progressButton.style.setProperty("--progress", `${progress * 100}%`);
    }
  }

  function setPlaying(isPlaying) {
    if (player) player.classList.toggle("playing", isPlaying);
    if (recordArt) recordArt.classList.toggle("playing", isPlaying);
    if (playButton && trackTitle) {
      playButton.setAttribute("aria-label", `${isPlaying ? "Jeda" : "Putar"} ${trackTitle.textContent}`);
    }
  }

  function selectTrack(item, shouldPlay = false) {
    if (!item || !trackAudio || !trackSource) return;
    const entry = item.closest(".chant-entry");
    if (!entry) return;

    const wasOpen = entry.classList.contains("active");
    if (wasOpen && !shouldPlay) {
      entry.classList.remove("active");
      item.setAttribute("aria-expanded", "false");
      trackAudio.pause();
      return;
    }

    chantEntries.forEach((chantEntry) => {
      const active = chantEntry === entry;
      chantEntry.classList.toggle("active", active);
      const btn = chantEntry.querySelector(".chant-item");
      if (btn) btn.setAttribute("aria-expanded", String(active));
    });

    if (chantDetail && chantDetail.parentElement !== entry) {
      entry.append(chantDetail);
    }

    const filename = sourceFilename(item.dataset.source);
    const title = item.dataset.databaseContent
      ? item.dataset.title
      : (titlesBySource[filename] || item.dataset.title);

    item.dataset.title = title;
    const strong = item.querySelector("strong");
    if (strong) strong.textContent = title;

    if (trackTitle) trackTitle.textContent = title;
    const span = item.querySelector("span");
    if (trackLabel && span) trackLabel.textContent = `Chant ${span.textContent}`;

    trackSource.src = item.dataset.source;
    if (item.dataset.type) trackSource.type = item.dataset.type;
    trackAudio.load();
    updateProgress();
    renderLyrics(item);

    if (shouldPlay) {
      trackAudio.play().catch(() => setPlaying(false));
      if (chantDetail) {
        window.setTimeout(() => {
          chantDetail.scrollIntoView({
            behavior: "smooth",
            block: window.matchMedia("(max-width: 720px)").matches ? "start" : "nearest"
          });
        }, 180);
      }
    }
  }

  // --- Player Event Listeners ---
  if (playButton && trackAudio) {
    playButton.addEventListener("click", () => {
      if (trackAudio.paused) {
        trackAudio.play().catch(() => setPlaying(false));
      } else {
        trackAudio.pause();
      }
    });
  }

  if (progressButton && trackAudio) {
    progressButton.addEventListener("input", () => {
      if (!trackAudio.duration) return;
      trackAudio.currentTime = (Number(progressButton.value) / 100) * trackAudio.duration;
      updateProgress();
    });
  }

  chantItems.forEach((item) => {
    item.addEventListener("click", () => {
      const parentEntry = item.closest(".chant-entry");
      const isActive = parentEntry ? parentEntry.classList.contains("active") : false;
      selectTrack(item, !isActive);
    });
  });

  if (trackAudio) {
    trackAudio.addEventListener("play", () => setPlaying(true));
    trackAudio.addEventListener("pause", () => setPlaying(false));
    trackAudio.addEventListener("ended", () => {
      setPlaying(false);
      trackAudio.currentTime = 0;
      updateProgress();
    });
    trackAudio.addEventListener("timeupdate", updateProgress);
    trackAudio.addEventListener("loadedmetadata", updateProgress);
  }

  // Sync Titles & Initial Track Setup
  chantItems.forEach((item) => {
    const title = item.dataset.databaseContent
      ? item.dataset.title
      : titlesBySource[sourceFilename(item.dataset.source)];
    if (title) {
      item.dataset.title = title;
      const strong = item.querySelector("strong");
      if (strong) strong.textContent = title;
    }
  });

  updateProgress();
  if (chantItems.length > 0) {
    selectTrack(chantItems[0]);
  }
});
