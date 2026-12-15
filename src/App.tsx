/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { ContactModal, type ContactPrefill } from './components/ContactModal';
import { HeroSection } from './components/HeroSection';
import { PhosphorStage } from './components/PhosphorStage';
import { SiteNavbar } from './components/SiteNavbar';
import {
  resolveLocaleFromPathname,
  TRANSLATIONS,
} from './utils/i18n';
import {
  resolveActiveSectionHref,
  resolveNavbarSurfaceTone,
  type NavSectionHref,
} from './utils/navbarTone';
import { MANIFESTO_AUTOPLAY_START_PROGRESS } from './utils/manifestoMath';
import { WILD_LOCK_PROGRESS } from './utils/wildPillMath';

export default function App() {
  const [locale] = useState(() =>
    resolveLocaleFromPathname(
      typeof window !== 'undefined' ? window.location.pathname : '/'
    )
  );
  const [contactOpen, setContactOpen] = useState(false);
  const [contactTopic, setContactTopic] = useState('');
  const [contactPrefill, setContactPrefill] = useState<ContactPrefill>();
  const [heroSurfaceActive, setHeroSurfaceActive] = useState(true);
  const [phosphorBrightFlash, setPhosphorBrightFlash] = useState(false);
  const [autoAdvanceManifesto, setAutoAdvanceManifesto] = useState(false);
  const [activeNavHref, setActiveNavHref] = useState<NavSectionHref>('#top');
  const [satinadeSurface, setSatinadeSurface] = useState({
    lightSurface: false,
    sheetOpen: false,
  });

  const navigationHandleRef = useRef<((href: string) => void) | null>(null);

  // Keep <html lang/dir>, document title, and meta description synchronized with active URL route
  useEffect(() => {
    const t = TRANSLATIONS[locale];
    const html = document.documentElement;
    html.lang = locale;
    html.dir = locale === 'ar' ? 'rtl' : 'ltr';
    html.classList.add('dark');

    document.title = t.pageTitle;
    const descMeta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (descMeta) descMeta.content = t.pageDescription;
  }, [locale]);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    const syncVh = () => {
      document.documentElement.style.setProperty('--vh', `${window.innerHeight * 0.01}px`);
    };

    const updateActiveNav = () => {
      const phosphorEl = document.getElementById('phosphor-statement');
      const portalEl = document.getElementById('world-portal');
      const phosphorTop = phosphorEl ? phosphorEl.getBoundingClientRect().top + window.scrollY : null;
      const projectsTop = portalEl ? portalEl.getBoundingClientRect().top + window.scrollY : null;
      const next = resolveActiveSectionHref({
        scrollY: window.scrollY,
        viewportHeight: window.innerHeight,
        phosphorTop,
        projectsTop,
      });
      setActiveNavHref((prev) => (prev === next ? prev : next));
    };

    syncVh();
    updateActiveNav();
    window.addEventListener('resize', syncVh, { passive: true });
    window.addEventListener('scroll', updateActiveNav, { passive: true });

    return () => {
      window.removeEventListener('resize', syncVh);
      window.removeEventListener('scroll', updateActiveNav);
    };
  }, []);

  const openContact = useCallback((topic = '', prefill?: ContactPrefill) => {
    setContactTopic(topic);
    setContactPrefill(prefill);
    setContactOpen(true);
  }, []);

  const handleNavigate = useCallback((href: string) => {
    if (navigationHandleRef.current) {
      navigationHandleRef.current(href);
      return;
    }
    if (href === '#top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.querySelector(href);
    target?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const navigateToProjects = useCallback(() => {
    const manifestoStage = document.getElementById('phosphor-statement');
    if (!manifestoStage) {
      handleNavigate('#phosphor-statement');
      return;
    }

    const viewportHeight = Math.max(1, window.innerHeight);
    const scrollable = Math.max(1, manifestoStage.offsetHeight - viewportHeight);
    const stageTop =
      window.scrollY + manifestoStage.getBoundingClientRect().top;
    document.body.style.overflow = 'hidden';
    window.scrollTo({
      top: stageTop + scrollable * MANIFESTO_AUTOPLAY_START_PROGRESS,
      behavior: 'auto',
    });
    setAutoAdvanceManifesto(true);
  }, [handleNavigate]);

  const finishProjectEntrance = useCallback(() => {
    setAutoAdvanceManifesto(false);
    const worldStage = document.getElementById('world-portal');
    if (!worldStage) {
      document.body.style.overflow = '';
      return;
    }

    const viewportHeight = Math.max(1, window.innerHeight);
    const scrollable = Math.max(1, worldStage.offsetHeight - viewportHeight);
    const stageTop = window.scrollY + worldStage.getBoundingClientRect().top;
    window.scrollTo({
      top: stageTop + scrollable * WILD_LOCK_PROGRESS,
      behavior: 'auto',
    });

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.body.style.overflow = '';
    }
  }, []);

  const navbarTone = resolveNavbarSurfaceTone({
    heroWhiteBloom: heroSurfaceActive,
    phosphorBrightFlash,
    satinadeLightActive: satinadeSurface.lightSurface,
    paperSurfaceActive: activeNavHref === '#phosphor-statement',
  });

  return (
    <main className="bg-[#0C0C0C] min-h-screen" style={{ overflowX: 'clip' }}>
      <SiteNavbar
        tone={navbarTone}
        locale={locale}
        activeHref={activeNavHref}
        backdropActive={satinadeSurface.sheetOpen}
        onNavigate={handleNavigate}
        onOpenContact={() => openContact()}
      />

      <HeroSection
        locale={locale}
        onNavigate={handleNavigate}
        onSeeProjects={navigateToProjects}
        onOpenContact={openContact}
        onHeroSurfaceChange={setHeroSurfaceActive}
      />

      <PhosphorStage
        locale={locale}
        onFlashSurfaceChange={setPhosphorBrightFlash}
        autoAdvance={autoAdvanceManifesto}
        onAutoAdvanceComplete={finishProjectEntrance}
      />

      <AboutSection
        onSurfaceStateChange={(next) =>
          setSatinadeSurface({
            lightSurface: next.lightSurface,
            sheetOpen: next.sheetOpen,
          })
        }
        navigationHandleRef={navigationHandleRef}
      />

      <ContactModal
        open={contactOpen}
        locale={locale}
        initialTopic={contactTopic}
        initialDetails={contactPrefill}
        onClose={() => setContactOpen(false)}
      />
    </main>
  );
}
