"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

interface SiteHeaderProps {
  logoUrl: string;
}

export function SiteHeader({ logoUrl }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [imgSrc, setImgSrc] = useState(logoUrl || "/assets/images/logo-civilion.jpg");
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setImgSrc(logoUrl || "/assets/images/logo-civilion.jpg");
  }, [logoUrl]);

  useEffect(() => {
    if (!menuOpen) return;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <header
      id="top"
      className="absolute inset-x-0 top-0 z-20 flex h-[74px] items-center justify-between border-b border-white/20 px-[var(--gutter)] md:grid md:h-[98px] md:grid-cols-[1fr_auto_1fr]"
    >
      <a
        href="#top"
        aria-label="CIVILION, kembali ke atas"
        className="inline-flex w-max items-center"
      >
        <img
          src={imgSrc}
          alt="Logo CIVILION 1949"
          width={52}
          height={52}
          onError={() => setImgSrc("/assets/images/logo-civilion.jpg")}
          className="h-11 w-11 rounded-full object-contain md:h-[52px] md:w-[52px]"
        />
      </a>

      <nav aria-label="Navigasi utama" className="hidden items-center gap-10 md:flex">
        <a
          href="#rilisan"
          className="py-2 text-[13px] font-semibold text-ivory transition-opacity hover:opacity-70"
        >
          Chants
        </a>
        <a
          href="#tentang"
          className="py-2 text-[13px] font-semibold text-ivory transition-opacity hover:opacity-70"
        >
          Tentang
        </a>
      </nav>

      <div className="flex justify-end md:hidden">
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="relative z-30 inline-flex min-h-[44px] min-w-[44px] items-center gap-2.5 px-2 text-xs font-bold uppercase tracking-[0.14em] text-ivory"
        >
          <span>{menuOpen ? "Tutup" : "Menu"}</span>
          <span className="flex flex-col items-end gap-[6px]" aria-hidden="true">
            <span
              className={`block h-[2px] w-6 bg-ivory transition-transform duration-200 ${
                menuOpen ? "translate-y-[4px] rotate-45" : ""
              }`}
            />
            <span
              className={`block h-[2px] w-6 bg-ivory transition-transform duration-200 ${
                menuOpen ? "-translate-y-[4px] -rotate-45" : ""
              }`}
            />
          </span>
        </button>
      </div>

      <nav
        id="mobile-nav"
        aria-label="Navigasi mobile"
        hidden={!menuOpen}
        className="fixed inset-0 z-20 flex min-h-dvh flex-col justify-center gap-4 bg-crimson px-[var(--gutter)] pb-[max(38px,env(safe-area-inset-bottom))] pt-24 md:hidden"
      >
        <Link
          href="/#rilisan"
          onClick={closeMenu}
          className="py-2 font-display text-[clamp(44px,14vw,64px)] uppercase leading-none text-ivory"
        >
          Chants
        </Link>
        <Link
          href="/#tentang"
          onClick={closeMenu}
          className="py-2 font-display text-[clamp(44px,14vw,64px)] uppercase leading-none text-ivory"
        >
          Tentang
        </Link>
      </nav>
    </header>
  );
}
