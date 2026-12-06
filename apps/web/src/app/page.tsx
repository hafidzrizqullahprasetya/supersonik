import { resolveMediaUrl } from "@civilion/shared";
import { ChantCatalog } from "@/components/chant-catalog";
import { HeroSection } from "@/components/hero-section";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { fetchPublicContentServer } from "@/lib/api";
import { mergeWithDefaultSettings, PUBLIC_API_URL } from "@/lib/defaults";

export const revalidate = 60;

export default async function HomePage() {
  const { settings: rawSettings, chants, apiError } = await fetchPublicContentServer();
  const settings = mergeWithDefaultSettings(rawSettings);

  const logoUrl =
    resolveMediaUrl(settings.branding.logo_url, PUBLIC_API_URL) ||
    "/assets/images/logo-civilion.jpg";
  const collaboratorLogoUrl =
    resolveMediaUrl(settings.branding.collaborator_logo_url, PUBLIC_API_URL) || logoUrl;
  const heroBgUrl =
    resolveMediaUrl(settings.hero.background_url, PUBLIC_API_URL) || "/assets/images/hero-bg.webp";

  return (
    <>
      <a href="#rilisan" className="skip-link">
        Langsung ke daftar chant
      </a>

      <SiteHeader logoUrl={logoUrl} />

      <main>
        <HeroSection
          eyebrow={settings.hero.eyebrow}
          title={settings.hero.title}
          titleEmphasis={settings.hero.title_emphasis}
          description={settings.hero.description}
          location={settings.hero.location}
          backgroundUrl={heroBgUrl}
        />

        <section
          aria-label="Logo kolaborator komunitas"
          className="flex min-h-[104px] items-center justify-center border-b border-ivory/15 bg-ink px-[var(--gutter)] py-5 md:min-h-[128px]"
        >
          <img
            src={collaboratorLogoUrl}
            alt="Logo CIVILION 1949"
            width={68}
            height={68}
            className="h-12 w-auto max-w-[82vw] object-contain md:h-[68px]"
          />
        </section>

        <ChantCatalog initialChants={chants} initialError={apiError} release={settings.release} />
      </main>

      <SiteFooter
        logoUrl={logoUrl}
        instagramUrl={settings.branding.source_url}
        footerText={settings.footer.text}
      />
    </>
  );
}
