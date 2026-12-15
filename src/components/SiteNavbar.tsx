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
  const t = TRANSLATIONS[locale];
  const isArabic = locale === 'ar';
  const isDarkInk = tone === 'dark' || activeHref === '#top';
  const logoSrc = resolveLogoAssetForSurface(isDarkInk);
  const inkColor = isDarkInk ? 'text-[#171716]' : 'text-[#f4f2ee]';

  const handleLanguageSwitch = (nextLocale: Locale) => {
    if (nextLocale === locale) return;
    window.location.assign(resolveLocaleSwitchUrl(nextLocale));
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-[60] pointer-events-none px-3 sm:px-8 md:px-12 pt-5 sm:pt-7 transition-colors duration-200 ${
        backdropActive ? 'pb-4 backdrop-blur-md' : ''
      }`}
      style={{
        fontFamily: isArabic
          ? "'Cairo', 'IBM Plex Sans Arabic', sans-serif"
          : "'Manrope', 'Kanit', sans-serif",
      }}
    >
      <nav
        aria-label={t.nav.ariaLabel}
        data-navbar-tone={tone}
        dir="ltr"
        className={`pointer-events-auto grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 ${inkColor}`}
      >
        <a
          href="#top"
          dir={isArabic ? 'rtl' : 'ltr'}
          aria-label={t.nav.backToTopAria}
          onClick={(event) => {
            event.preventDefault();
            onNavigate('#top');
          }}
          className="group inline-flex min-w-0 justify-self-start items-center gap-2 text-[13px] font-medium tracking-[-0.035em] transition-opacity hover:opacity-70 sm:gap-2.5 sm:text-[clamp(16px,1.35vw,22px)]"
        >
          <img
            src={logoSrc}
            alt=""
            aria-hidden="true"
            className="h-[18px] w-auto shrink-0 select-none object-contain sm:h-[24px]"
          />
          <span className="max-w-[48px] truncate sm:max-w-none">
            {t.brandName}
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 34 24"
            fill="none"
            className="hidden h-[16px] w-[22px] shrink-0 opacity-70 transition-transform duration-300 group-hover:translate-x-0.5 sm:ms-1 sm:block sm:h-[21px] sm:w-[31px]"
          >
            <path
              d="M3 19 13 5M31 19 21 5M8 12h18M10 5h14M7 19h20"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </a>

        <div className="flex shrink-0 items-center justify-self-center gap-1 text-[10px] font-medium tracking-[0.12em] sm:gap-2 sm:text-[11px]">
          <div
            role="group"
            aria-label={t.nav.langSwitchAria}
            data-testid="navbar-language-switch"
            dir="ltr"
            className="flex items-center gap-1"
          >
            {(['en', 'ar'] as const).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={locale === code}
                aria-label={
                  code === 'en'
                    ? 'Switch to English'
                    : 'التحويل إلى اللغة العربية'
                }
                data-lang-option={code}
                onClick={() => handleLanguageSwitch(code)}
                className={`rounded-full px-1.5 py-1 transition-opacity hover:opacity-60 ${
                  locale === code ? 'opacity-100' : 'opacity-45'
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenContact}
          data-testid="navbar-get-in-touch"
          className="justify-self-end whitespace-nowrap text-[16px] font-medium tracking-[-0.04em] underline decoration-[1px] underline-offset-[5px] transition-opacity hover:opacity-60 sm:text-[clamp(18px,1.8vw,30px)]"
        >
          {isArabic ? 'لنتحدث' : "Let's talk"}
        </button>
      </nav>
    </header>
  );
}
