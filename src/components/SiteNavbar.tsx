import { useState } from 'react';
import {
  resolveLocaleSwitchUrl,
  resolveLogoAssetForSurface,
  TRANSLATIONS,
  type Locale,
} from '../utils/i18n';
import type { NavSectionHref, NavbarSurfaceTone } from '../utils/navbarTone';

export interface SiteNavbarProps {
  tone: NavbarSurfaceTone;
  locale: Locale;
  activeHref?: NavSectionHref;
  backdropActive?: boolean;
  onNavigate: (href: string) => void;
  onOpenContact: () => void;
}

export function SiteNavbar({
  tone,
  locale,
  activeHref = '#top',
  backdropActive = false,
  onNavigate,
  onOpenContact,
}: SiteNavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const t = TRANSLATIONS[locale];
  const isArabic = locale === 'ar';
  const targetLocale: Locale = isArabic ? 'en' : 'ar';

  const isDarkInk = tone === 'dark';
  const inkColor = isDarkInk ? 'text-[#1E1B1A]' : 'text-white';
  const glassSurfaceClass = isDarkInk
    ? 'liquid-glass-surface--dark text-[#1E1B1A]'
    : 'liquid-glass-surface text-white';
  const activeNavPillClass = isDarkInk
    ? 'liquid-glass-active-pill--dark text-white'
    : 'liquid-glass-active-pill text-white';
  const inactiveNavTextClass = isDarkInk
    ? 'text-[#1E1B1A]/70 hover:text-[#1E1B1A]'
    : 'text-white/75 hover:text-white';

  const logoSrc = resolveLogoAssetForSurface(isDarkInk);

  const navLinks: readonly { label: string; href: NavSectionHref }[] = [
    { label: t.nav.showcase, href: '#top' },
    { label: t.nav.about, href: '#phosphor-statement' },
    { label: t.nav.projects, href: '#world-portal' },
  ];

  const headerBackdrop = backdropActive
    ? isDarkInk
      ? 'bg-[#FAF5EC]/92 backdrop-blur-md border-b border-[#1E1B1A]/12 pb-3.5'
      : 'bg-[#231F29]/92 backdrop-blur-md border-b border-[#F2ECE2]/12 pb-3.5'
    : 'pb-2';

  const handleLinkClick = (href: string) => {
    setMobileMenuOpen(false);
    onNavigate(href);
  };

  const handleLanguageSwitch = (nextLocale: Locale) => {
    if (nextLocale === locale) return;
    setMobileMenuOpen(false);
    const nextUrl = resolveLocaleSwitchUrl(nextLocale);
    window.location.assign(nextUrl);
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-[60] pointer-events-none px-4 sm:px-8 md:px-12 pt-4 sm:pt-6 transition-colors duration-150 ${headerBackdrop}`}
      style={{
        fontFamily: isArabic
          ? "'Cairo', 'IBM Plex Sans Arabic', sans-serif"
          : "'Plus Jakarta Sans', 'Outfit', sans-serif",
      }}
    >
      <nav
        aria-label={t.nav.ariaLabel}
        data-navbar-tone={tone}
        className={`pointer-events-auto w-full flex items-center justify-between gap-2 sm:gap-6 ${inkColor}`}
      >
        {/* Left: Surface-adaptive brand mark + Oussama El Assad */}
        <a
          href="#top"
          aria-label={t.nav.backToTopAria}
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('#top');
          }}
          className="inline-flex items-center gap-2 sm:gap-2.5 text-[13.5px] sm:text-[16px] font-semibold tracking-[-0.02em] hover:opacity-80 transition-opacity whitespace-nowrap shrink-0"
          style={{
            textShadow: isDarkInk ? 'none' : '0 1px 12px rgba(10, 10, 10, 0.28)',
          }}
        >
          <img
            src={logoSrc}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="h-[18px] sm:h-[22px] w-auto object-contain shrink-0 select-none"
          />
          <span>{t.brandName}</span>
        </a>

        {/* Center: Frosted Liquid Glass Navigation Capsule with inner active pill */}
        <div
          className={`hidden md:flex items-center gap-1 rounded-full p-[5px] transition-all duration-200 ${glassSurfaceClass}`}
          data-testid="navbar-glass-capsule"
        >
          {navLinks.map((item) => {
            const isActive = activeHref === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.href);
                }}
                className={`px-4 py-[7px] rounded-full text-[13.5px] font-medium leading-none tracking-[-0.01em] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive ? activeNavPillClass : inactiveNavTextClass
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </div>

        {/* Right: Segmented Liquid Glass EN | AR toggle + Get in touch link + Mobile toggle */}
        <div className="flex items-center gap-2.5 sm:gap-5 shrink-0">
          {/* Segmented EN | AR Liquid Glass Pill */}
          <div
            role="group"
            aria-label={t.nav.langSwitchAria}
            data-testid="navbar-language-switch"
            dir="ltr"
            className={`inline-flex items-center rounded-full p-[3px] transition-all duration-200 ${glassSurfaceClass}`}
          >
            {(['en', 'ar'] as const).map((code) => {
              const selected = locale === code;
              const activeChipClass = isDarkInk
                ? 'bg-[#1E1B1A] text-white shadow-sm'
                : 'bg-white/94 text-[#18191D] shadow-[inset_0_1px_1px_rgba(255,255,255,1),0_2px_8px_rgba(0,0,0,0.16)]';
              const idleChipClass = isDarkInk
                ? 'text-[#1E1B1A]/65 hover:text-[#1E1B1A]'
                : 'text-white/75 hover:text-white';

              return (
                <button
                  key={code}
                  type="button"
                  aria-pressed={selected}
                  aria-label={
                    code === 'en'
                      ? 'Switch to English'
                      : 'التحويل إلى اللغة العربية'
                  }
                  data-lang-option={code}
                  onClick={() => handleLanguageSwitch(code)}
                  className={`min-w-[34px] sm:min-w-[38px] px-2.5 sm:px-3 py-[6px] rounded-full text-[11px] sm:text-[12px] font-semibold leading-none tracking-[0.02em] transition-all duration-200 whitespace-nowrap cursor-pointer ${
                    selected ? activeChipClass : idleChipClass
                  }`}
                >
                  {code.toUpperCase()}
                </button>
              );
            })}
          </div>

          {/* Underlined Get in touch text action matching Figma reference */}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenContact();
            }}
            data-testid="navbar-get-in-touch"
            className="hidden sm:inline-flex items-center text-[14px] sm:text-[15px] font-medium tracking-[-0.01em] underline underline-offset-[5px] decoration-[1.5px] hover:opacity-75 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            style={{
              textShadow: isDarkInk ? 'none' : '0 1px 12px rgba(10, 10, 10, 0.28)',
            }}
          >
            {t.nav.getInTouch}
          </button>

          {/* Compact Liquid Glass Mobile Menu Button */}
          <button
            type="button"
            aria-label={mobileMenuOpen ? t.nav.closeMenuAria : t.nav.openMenuAria}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`md:hidden inline-flex items-center justify-center w-9 h-9 rounded-full transition-all duration-200 cursor-pointer shrink-0 ${glassSurfaceClass}`}
          >
            <svg
              viewBox="0 0 24 24"
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              {mobileMenuOpen ? (
                <>
                  <line x1="6" y1="6" x2="18" y2="18" />
                  <line x1="18" y1="6" x2="6" y2="18" />
                </>
              ) : (
                <>
                  <line x1="4" y1="8" x2="20" y2="8" />
                  <line x1="4" y1="16" x2="20" y2="16" />
                </>
              )}
            </svg>
          </button>
        </div>
      </nav>

      {/* Mobile Liquid Glass Drawer */}
      {mobileMenuOpen && (
        <div
          className={`pointer-events-auto md:hidden w-full mt-3 p-3 rounded-[24px] flex flex-col gap-1 transition-all duration-200 ${glassSurfaceClass}`}
        >
          {navLinks.map((item) => {
            const isActive = activeHref === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.href);
                }}
                className={`px-4 py-2.5 rounded-full text-sm font-medium transition-colors ${
                  isActive ? activeNavPillClass : 'hover:opacity-75'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          <div className="sm:hidden border-t border-current/12 mt-1 pt-2 px-1">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenContact();
              }}
              className="w-full text-start px-3 py-2 text-sm font-semibold underline underline-offset-4 cursor-pointer"
            >
              {t.nav.getInTouch}
            </button>
          </div>
          <span className="sr-only">
            {targetLocale === 'ar' ? t.nav.langSwitchLabel : 'English'}
          </span>
        </div>
      )}
    </header>
  );
}
