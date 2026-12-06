"use client";

import { useEffect, useState } from "react";
import { ExternalLinkIcon } from "./icons";

interface SiteFooterProps {
  logoUrl: string;
  instagramUrl: string;
  footerText: string;
}

const DEFAULT_INSTAGRAM = "https://www.instagram.com/civilion1949/";
const TIKTOK_URL = "https://www.tiktok.com/@civilion1949_?_r=1&_t=ZS-98gYfl2aiCT";

export function SiteFooter({ logoUrl, instagramUrl, footerText }: SiteFooterProps) {
  const [imgSrc, setImgSrc] = useState(logoUrl || "/assets/images/logo-civilion.jpg");

  useEffect(() => {
    setImgSrc(logoUrl || "/assets/images/logo-civilion.jpg");
  }, [logoUrl]);

  const safeIg = instagramUrl?.startsWith("https://") ? instagramUrl : DEFAULT_INSTAGRAM;

  return (
    <footer className="grid grid-cols-1 gap-8 border-t border-ivory/20 bg-ink px-[var(--gutter)] pb-[max(28px,env(safe-area-inset-bottom))] pt-10 text-ivory sm:grid-cols-[1fr_auto] sm:items-end">
      <div className="flex flex-col gap-6">
        <a
          href="#top"
          aria-label="CIVILION, kembali ke atas"
          className="inline-flex w-max items-center"
        >
          <img
            src={imgSrc}
            alt="Logo CIVILION 1949"
            width={48}
            height={48}
            onError={() => setImgSrc("/assets/images/logo-civilion.jpg")}
            className="h-11 w-11 rounded-full object-contain sm:h-12 sm:w-12"
          />
        </a>
        <p className="m-0 text-xs text-muted-dark">{footerText}</p>
      </div>

      <div className="flex flex-col gap-6 sm:items-end">
        <div className="flex flex-wrap items-center gap-6 text-xs font-semibold uppercase tracking-[0.08em]">
          <a
            href={safeIg}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-ivory transition-opacity hover:opacity-70"
          >
            <span>Instagram</span>
            <ExternalLinkIcon />
          </a>
          <a
            href={TIKTOK_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-ivory transition-opacity hover:opacity-70"
          >
            <span>TikTok</span>
            <ExternalLinkIcon />
          </a>
        </div>

        <a
          href="#top"
          className="inline-flex min-h-[44px] items-center text-xs font-semibold uppercase tracking-[0.08em] text-muted-dark transition-colors hover:text-ivory"
        >
          Kembali ke atas
        </a>
      </div>
    </footer>
  );
}
