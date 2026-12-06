"use client";

import { useEffect, useState } from "react";
import { ArrowDownIcon } from "./icons";

interface HeroSectionProps {
  eyebrow: string;
  title: string;
  titleEmphasis: string;
  description: string;
  location: string;
  backgroundUrl: string;
}

export function HeroSection({
  eyebrow,
  title,
  titleEmphasis,
  description,
  location,
  backgroundUrl,
}: HeroSectionProps) {
  const [imgSrc, setImgSrc] = useState(backgroundUrl || "/assets/images/hero-bg.webp");

  useEffect(() => {
    setImgSrc(backgroundUrl || "/assets/images/hero-bg.webp");
  }, [backgroundUrl]);

  return (
    <section
      id="tentang"
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[max(660px,100svh)] items-end overflow-hidden px-[var(--gutter)] pb-[max(30px,env(safe-area-inset-bottom))] pt-[104px] md:min-h-[min(940px,100svh)] md:pb-[clamp(48px,7vh,84px)] md:pt-[145px]"
    >
      <img
        src={imgSrc}
        alt="Kerumunan supporter CIVILION 1949 memenuhi tribun stadion"
        width={1600}
        height={1066}
        fetchPriority="high"
        decoding="async"
        onError={() => setImgSrc("/assets/images/hero-bg.webp")}
        className="pointer-events-none absolute inset-0 -z-20 h-full w-full scale-[1.015] object-cover object-[58%_center] grayscale contrast-[1.08] md:object-[center_42%]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-black/50 via-black/25 to-ink/92"
      />

      <div className="absolute inset-x-[var(--gutter)] top-[92px] flex items-center justify-between gap-4 text-[10px] uppercase tracking-[0.16em] text-ivory/80 md:top-[129px] md:text-[11px]">
        <span>CIVILION 1949</span>
        <span className="hidden text-right md:inline">{location}</span>
      </div>

      <div className="w-full">
        <p className="mb-4 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.17em] text-ivory md:mb-6">
          <span aria-hidden="true" className="inline-block h-[3px] w-[31px] bg-crimson" />
          <span>{eyebrow}</span>
        </p>

        <h1
          id="hero-title"
          className="m-0 max-w-[1100px] font-display text-[clamp(58px,19.6vw,86px)] font-normal uppercase leading-[0.91] tracking-[-0.025em] text-ivory md:text-[clamp(74px,12.8vw,190px)] md:leading-[0.86]"
        >
          <span className="block">{title}</span>
          {titleEmphasis ? (
            <em className="text-outline-ivory mt-[0.16em] block not-italic md:mt-[0.13em]">
              {titleEmphasis}
            </em>
          ) : null}
        </h1>

        <div className="mt-[25px] grid grid-cols-[minmax(0,1fr)_auto] items-end gap-[14px] md:mt-[38px] md:flex md:justify-end md:gap-[clamp(40px,9vw,140px)]">
          <p className="m-0 max-w-[295px] text-xs leading-[1.58] text-ivory/85 md:max-w-[485px] md:text-[clamp(14px,1.2vw,17px)] md:leading-[1.65]">
            {description}
          </p>
          <a
            href="#rilisan"
            aria-label="Dengarkan anthem terbaru"
            className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border border-ivory/75 text-ivory transition-colors hover:bg-ivory hover:text-ink md:h-[68px] md:w-[68px]"
          >
            <ArrowDownIcon className="h-[18px] w-[18px] md:h-[22px] md:w-[22px]" />
          </a>
        </div>
      </div>
    </section>
  );
}
