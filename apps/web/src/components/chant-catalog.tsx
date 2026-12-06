"use client";

import { type Chant, formatAudioTime, normalizeBrandText, resolveMediaUrl } from "@civilion/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchPublicChantsClient } from "@/lib/api";
import { PUBLIC_API_URL } from "@/lib/defaults";
import { ExternalLinkIcon, PauseIcon, PlayIcon } from "./icons";

interface ReleaseCopy {
  eyebrow: string;
  title: string;
  title_emphasis: string;
  cover_label: string;
  cover_title: string;
}

interface ChantCatalogProps {
  initialChants: Chant[];
  initialError: boolean;
  release: ReleaseCopy;
}

const SKELETON_ROWS = [0, 1, 2, 3, 4, 5];

export function ChantCatalog({ initialChants, initialError, release }: ChantCatalogProps) {
  const [chants, setChants] = useState<Chant[]>(initialChants);
  const [loadError, setLoadError] = useState(initialError);
  const [retrying, setRetrying] = useState(false);

  const [activeId, setActiveId] = useState<string | null>(initialChants[0]?.id ?? null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement>(null);
  const pendingPlayRef = useRef(false);

  const activeIndex = useMemo(
    () => (activeId ? chants.findIndex((c) => c.id === activeId) : -1),
    [chants, activeId],
  );
  const activeChant = activeIndex >= 0 ? chants[activeIndex] : null;
  const activeAudioUrl = useMemo(
    () => (activeChant?.audio_url ? resolveMediaUrl(activeChant.audio_url, PUBLIC_API_URL) : ""),
    [activeChant],
  );

  const retryLoad = useCallback(async () => {
    setRetrying(true);
    try {
      const fresh = await fetchPublicChantsClient();
      setChants(fresh);
      setLoadError(false);
      if (fresh[0] && !activeId) {
        setActiveId(fresh[0].id);
      }
    } catch {
      setLoadError(true);
    } finally {
      setRetrying(false);
    }
  }, [activeId]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    setCurrentTime(0);
    setDuration(0);
    setAudioError(null);

    if (!activeAudioUrl) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      setIsPlaying(false);
      pendingPlayRef.current = false;
      return;
    }

    audio.src = activeAudioUrl;
    audio.load();

    if (pendingPlayRef.current) {
      pendingPlayRef.current = false;
      void audio.play().catch(() => {
        setIsPlaying(false);
        setAudioError("Audio tidak dapat diputar otomatis. Tekan tombol play untuk memulai.");
      });
    }
  }, [activeAudioUrl]);

  const handleSelectChant = (chant: Chant) => {
    const audio = audioRef.current;
    if (activeId === chant.id) {
      setActiveId(null);
      if (audio) audio.pause();
      setIsPlaying(false);
      return;
    }

    setAudioError(null);
    pendingPlayRef.current = Boolean(chant.audio_url);
    setActiveId(chant.id);

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(() => {
      const panel = document.getElementById(`chant-panel-${chant.id}`);
      panel?.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        block: window.matchMedia("(max-width: 720px)").matches ? "start" : "nearest",
      });
    }, 160);
  };

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !activeAudioUrl) return;
    setAudioError(null);

    if (audio.paused) {
      try {
        await audio.play();
      } catch {
        setIsPlaying(false);
        setAudioError("Gagal memutar audio. Periksa koneksi atau coba lagi.");
      }
    } else {
      audio.pause();
    }
  };

  const handleSeek = (nextPercent: number) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const nextTime = (nextPercent / 100) * duration;
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <section
      id="rilisan"
      aria-labelledby="release-title"
      className="relative overflow-x-clip bg-ink px-[var(--gutter)] pb-[88px] pt-[80px] text-ivory md:pb-[124px] md:pt-[112px]"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-[5px] top-[28px] select-none whitespace-nowrap font-display text-[24vw] leading-none text-transparent [-webkit-text-stroke:1px_rgba(247,245,239,0.13)] md:text-[clamp(80px,13vw,205px)]"
      >
        CIVILION
      </span>

      <div className="relative z-10 grid grid-cols-1 items-start gap-11 lg:grid-cols-[minmax(280px,0.76fr)_minmax(460px,1.24fr)] lg:gap-x-[clamp(35px,6vw,110px)]">
        <div className="flex flex-col justify-center lg:self-stretch lg:py-8">
          <p className="mb-6 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.17em] text-muted-dark">
            <span aria-hidden="true" className="inline-block h-[3px] w-[31px] bg-crimson" />
            <span>{release.eyebrow}</span>
          </p>
          <h2
            id="release-title"
            className="m-0 max-w-[520px] font-display text-[clamp(48px,16.5vw,72px)] font-normal uppercase leading-[0.86] tracking-[-0.035em] text-crimson-display md:text-[clamp(62px,7vw,110px)] md:tracking-[-0.025em]"
          >
            <span className="block">{release.title}</span>
            {release.title_emphasis ? (
              <span className="mt-[0.13em] block">{release.title_emphasis}</span>
            ) : null}
          </h2>
        </div>

        <figure
          aria-label="Sampul koleksi chant CIVILION 1949"
          className="relative isolate mx-auto aspect-square w-full max-w-[440px] overflow-hidden bg-sleeve shadow-[0_32px_70px_rgba(0,0,0,0.34)] lg:ml-auto lg:mr-0 lg:max-w-[560px] lg:translate-y-[18px]"
        >
          <div
            aria-hidden="true"
            className="record-pattern absolute inset-0 -z-10 opacity-[0.42]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-[8%] right-[6%] -z-10 font-display text-[clamp(130px,17vw,250px)] leading-[0.8] text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.32)]"
          >
            1949
          </span>

          <div className="relative z-10 flex h-full flex-col justify-between p-[8%]">
            <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-ivory">
              {release.cover_label}
            </span>
            <strong className="max-w-[75%] whitespace-pre-line font-display text-[clamp(43px,14vw,60px)] font-normal leading-[0.96] tracking-[-0.025em] text-ivory md:text-[clamp(43px,5.2vw,78px)]">
              {release.cover_title}
            </strong>
          </div>

          <picture
            data-playing={isPlaying ? "true" : "false"}
            className="record-disc absolute -right-[29%] top-[16%] block w-[68%] rounded-full bg-ink drop-shadow-[-12px_10px_18px_rgba(0,0,0,0.35)] md:-right-[31%] md:top-[15%] md:w-[70%]"
          >
            <source srcSet="/assets/images/cd.avif" type="image/avif" />
            <img
              src="/assets/images/cd.webp"
              alt=""
              width={500}
              height={500}
              aria-hidden="true"
              className="block h-auto w-full rounded-full"
            />
          </picture>
        </figure>
      </div>

      <section
        aria-labelledby="catalog-title"
        className="relative z-10 mt-14 grid grid-cols-1 gap-8 border-t border-ivory/25 pt-[54px] lg:mt-[72px] lg:grid-cols-[0.76fr_1.24fr] lg:gap-[clamp(35px,6vw,110px)]"
      >
        <div className="bg-ink lg:sticky lg:top-6 lg:self-start lg:py-4 lg:pr-4">
          <p className="mb-3 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.17em] text-muted-dark">
            <span aria-hidden="true" className="inline-block h-[3px] w-[31px] bg-crimson" />
            <span>Semua lagu</span>
          </p>
          <h3
            id="catalog-title"
            className="m-0 font-display text-[clamp(48px,16vw,70px)] font-normal uppercase leading-[0.86] text-crimson-display md:text-[clamp(52px,5vw,84px)] md:leading-[0.88]"
          >
            <span className="block">PILIH</span>
            <span className="mt-[0.15em] block">CHANT.</span>
          </h3>
        </div>

        <div className="min-w-0 border-t border-ivory/30" aria-busy={retrying}>
          {retrying ? (
            <div role="status" className="divide-y divide-ivory/15">
              <span className="sr-only">Memuat daftar chant...</span>
              {SKELETON_ROWS.map((row) => (
                <div key={row} className="py-1.5">
                  <div className="skeleton-dark flex h-[62px] items-center justify-between rounded-[2px] border border-ivory/15 px-5">
                    <div className="flex items-center gap-4">
                      <span className="block h-3 w-5 rounded-[2px] bg-ivory/10" />
                      <span className="block h-5 w-44 rounded-[2px] bg-ivory/10 sm:w-64" />
                    </div>
                    <span className="block h-3.5 w-3.5 rounded-[2px] bg-ivory/10" />
                  </div>
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div role="alert" className="mt-6 border border-crimson bg-surface p-6 text-ivory">
              <p className="m-0 font-semibold">Gagal memuat daftar chant dari server.</p>
              <p className="mt-2 text-sm text-muted-dark">
                Periksa koneksi internet Anda lalu coba muat ulang.
              </p>
              <button
                type="button"
                onClick={retryLoad}
                className="mt-4 inline-flex min-h-[44px] items-center bg-crimson px-5 text-xs font-bold uppercase tracking-[0.1em] text-ivory transition-colors hover:bg-crimson-dark"
              >
                Muat ulang
              </button>
            </div>
          ) : chants.length === 0 ? (
            <div className="border-b border-ivory/20 py-10 text-sm text-muted-dark">
              Belum ada chant yang dipublikasikan saat ini.
            </div>
          ) : (
            <ul className="m-0 list-none p-0">
              {chants.map((chant, index) => {
                const isActive = chant.id === activeId;
                const displayTitle = normalizeBrandText(chant.title);
                const trackNum = String(index + 1).padStart(2, "0");
                const panelId = `chant-panel-${chant.id}`;

                return (
                  <li key={chant.id} className="border-b border-ivory/20">
                    <button
                      type="button"
                      aria-expanded={isActive}
                      aria-controls={panelId}
                      onClick={() => handleSelectChant(chant)}
                      className={`my-[5px] grid min-h-[58px] w-full grid-cols-[28px_minmax(0,1fr)_22px] items-center gap-2.5 rounded-[2px] border px-3.5 py-4 text-left transition-colors sm:grid-cols-[30px_minmax(0,1fr)_24px] sm:px-5 sm:py-[18px] ${
                        isActive
                          ? "border-crimson bg-crimson text-ivory shadow-[0_3px_0_#750b10]"
                          : "border-ivory/25 bg-surface text-ivory shadow-[0_3px_0_#050505] hover:border-crimson hover:bg-[#202020] hover:shadow-[0_3px_0_var(--color-crimson)]"
                      }`}
                    >
                      <span
                        className={`text-[10px] font-medium uppercase tracking-[0.1em] ${
                          isActive ? "text-ivory" : "text-muted-dark"
                        }`}
                      >
                        {trackNum}
                      </span>
                      <strong className="font-serif text-[19px] font-normal leading-[1.1] text-ivory sm:truncate sm:text-[clamp(16px,1.4vw,22px)]">
                        {displayTitle}
                      </strong>
                      <span
                        aria-hidden="true"
                        className={`justify-self-end transition-transform duration-200 ${
                          isActive ? "rotate-45 text-ivory" : "text-muted-dark"
                        }`}
                      >
                        <ExternalLinkIcon className="h-3.5 w-3.5" />
                      </span>
                    </button>

                    {isActive ? (
                      <div id={panelId} className="pb-10 pt-3 sm:pb-12 sm:pt-[18px]">
                        <div
                          aria-live="polite"
                          className="grid grid-cols-1 gap-7 py-7 md:grid-cols-[minmax(170px,0.62fr)_minmax(0,1.38fr)] md:gap-[clamp(28px,4vw,64px)] md:py-[38px]"
                        >
                          <div className="min-w-0">
                            <p className="mb-3 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.17em] text-muted-dark">
                              <span
                                aria-hidden="true"
                                className="inline-block h-[3px] w-[31px] bg-crimson"
                              />
                              <span>Lirik chant</span>
                            </p>
                            <h4 className="m-0 max-w-[280px] font-serif text-[clamp(32px,9vw,52px)] font-normal leading-[0.98] text-ivory md:text-[clamp(32px,3vw,56px)]">
                              {displayTitle}
                            </h4>
                          </div>

                          <div className="lyrics-scroll max-h-none overflow-visible md:max-h-[520px] md:overflow-y-auto md:pr-[22px]">
                            {chant.lyrics.length > 0 ? (
                              <div className="space-y-[17px] md:space-y-[22px]">
                                {chant.lyrics.map((line, lineIdx) => (
                                  <p
                                    key={`${chant.id}-${lineIdx}`}
                                    className="m-0 break-words font-serif text-[clamp(21px,6vw,29px)] leading-[1.22] text-ivory md:text-[clamp(22px,1.75vw,31px)]"
                                  >
                                    {normalizeBrandText(line)}
                                  </p>
                                ))}
                              </div>
                            ) : (
                              <p className="m-0 text-sm text-muted-dark">
                                Lirik belum ditambahkan untuk chant ini.
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="ml-auto mt-6 w-full max-w-[760px] border-t border-ivory/20 pt-5">
                          <div className="grid grid-cols-[minmax(0,1fr)_54px] items-center gap-4 md:grid-cols-[minmax(0,1fr)_70px] md:gap-5">
                            <div className="min-w-0">
                              <span className="block text-[10px] uppercase tracking-[0.12em] text-muted-dark">
                                Chant {trackNum}
                              </span>
                              <p className="mt-2 truncate font-serif text-[clamp(24px,7vw,31px)] leading-tight text-ivory md:text-[clamp(25px,2.2vw,34px)]">
                                {displayTitle}
                              </p>
                            </div>

                            <button
                              type="button"
                              disabled={!activeAudioUrl}
                              onClick={handleTogglePlay}
                              aria-label={
                                !activeAudioUrl
                                  ? `Audio ${displayTitle} belum tersedia`
                                  : isPlaying
                                    ? `Jeda ${displayTitle}`
                                    : `Putar ${displayTitle}`
                              }
                              className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full border border-ivory/30 bg-surface text-ivory transition-all hover:scale-105 hover:border-crimson hover:bg-crimson disabled:opacity-40 md:h-[70px] md:w-[70px]"
                            >
                              {isPlaying ? (
                                <PauseIcon className="h-[21px] w-[21px] md:h-6 md:w-6" />
                              ) : (
                                <PlayIcon className="h-[21px] w-[21px] md:h-6 md:w-6" />
                              )}
                            </button>
                          </div>

                          {activeAudioUrl ? (
                            <div className="mt-4 grid grid-cols-[36px_1fr_36px] items-center gap-2.5 text-[11px] tabular-nums text-muted-dark">
                              <span>{formatAudioTime(currentTime)}</span>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={0.1}
                                value={progressPercent}
                                onChange={(e) => handleSeek(Number(e.target.value))}
                                aria-label={`Atur posisi audio ${displayTitle}`}
                                style={{ ["--progress" as string]: `${progressPercent}%` }}
                                className="progress-slider"
                              />
                              <span className="text-right">
                                {duration > 0 ? formatAudioTime(duration) : "--:--"}
                              </span>
                            </div>
                          ) : (
                            <p className="mt-3 text-xs text-muted-dark">
                              Audio belum tersedia untuk chant ini.
                            </p>
                          )}

                          {audioError ? (
                            <p role="alert" className="mt-2 text-xs font-medium text-crimson">
                              {audioError}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Single shared audio element kept outside the conditional accordion so playback stays clean. */}
      <audio
        ref={audioRef}
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onError={() => {
          if (activeAudioUrl) {
            setIsPlaying(false);
            setAudioError("Berkas audio tidak dapat dimuat dari server.");
          }
        }}
        className="hidden"
      />
    </section>
  );
}
