export type Locale = 'en' | 'ar';
export type ThemeMode = 'dark' | 'light';

export const BRAND_LOGO_BLACK = '/assets/aistudio/Asset_1_895b76dc.png';
export const BRAND_LOGO_WHITE = '/assets/aistudio/Asset_2_f0c73f23.png';

/**
 * Resolves active locale from a URL pathname (`/ar` or `/ar/...` -> 'ar', otherwise 'en').
 */
export function resolveLocaleFromPathname(pathname: string): Locale {
  const normalized = (pathname || '/').trim().toLowerCase();
  if (normalized === '/ar' || normalized.startsWith('/ar/')) {
    return 'ar';
  }
  return 'en';
}

/**
 * Computes the dedicated navigation URL for toggling between English (`/`) and Arabic (`/ar`)
 * via full browser reload (`window.location.assign`).
 */
export function resolveLocaleSwitchUrl(
  targetLocale: Locale,
  currentHash = ''
): string {
  const basePath = targetLocale === 'ar' ? '/ar' : '/';
  const safeHash =
    currentHash && currentHash.startsWith('#') ? currentHash : '';
  return `${basePath}${safeHash}`;
}

export function resolveLogoAssetForSurface(isDarkInk: boolean): string {
  return isDarkInk ? BRAND_LOGO_BLACK : BRAND_LOGO_WHITE;
}

export function resolveFaviconForTheme(theme: ThemeMode): string {
  return theme === 'light' ? BRAND_LOGO_BLACK : BRAND_LOGO_WHITE;
}

export interface SiteTranslations {
  brandName: string;
  pageTitle: string;
  pageDescription: string;
  nav: {
    ariaLabel: string;
    backToTopAria: string;
    showcase: string;
    projects: string;
    about: string;
    getInTouch: string;
    langSwitchLabel: string;
    langSwitchAria: string;
    openMenuAria: string;
    closeMenuAria: string;
  };
  hero: {
    ariaLabel: string;
    canvasAria: string;
    firstNameDisplay: string;
    lastNameDisplay: string;
    roleLabel: string;
    headline: string;
    bio: string;
    downloadCv: string;
    cvFilename: string;
    seeMyWork: string;
  };
  manifesto: {
    ariaLabel: string;
    phrases: {
      designing: string;
      motion: string;
      thatMoves: string;
      people: string;
      stickerStudio: string;
      stickerTide: string;
      stickerCoast: string;
      crafting: string;
      stickerTidal: string;
      stickerImmersive: string;
      animation: string;
      experiences: string;
      the: string;
      ocean: string;
      dash: string;
      isWord: string;
      aWord: string;
      stickerCoastal: string;
      andWord: string;
      stickerDrift: string;
      atelier: string;
      that: string;
      brings: string;
      brands: string;
      stories: string;
      experiences2: string;
      toWord: string;
      life: string;
      through: string;
      art: string;
      design: string;
      technology: string;
    };
  };
  contact: {
    kicker: string;
    title: string;
    closeAria: string;
    receivedTitle: string;
    receivedBodyPrefix: string;
    receivedBodyMiddle: string;
    receivedBodySuffix: string;
    backBtn: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    serviceLabel: string;
    briefLabel: string;
    briefPlaceholder: string;
    cancel: string;
    submit: string;
    errorMissing: string;
    errorEmail: string;
    topicPrefix: string;
    services: readonly string[];
  };
}

export const TRANSLATIONS: Record<Locale, SiteTranslations> = {
  en: {
    brandName: 'Oussama El Assad',
    pageTitle: 'Oussama El Assad — UX/UI & Product Designer',
    pageDescription:
      'Oussama El Assad — UX/UI & Product Designer crafting intuitive SaaS dashboards, mobile apps, and unforgettable digital experiences.',
    nav: {
      ariaLabel: 'Primary navigation',
      backToTopAria: 'Oussama El Assad — Back to top',
      showcase: 'Showcase',
      projects: 'Projects',
      about: 'About',
      getInTouch: 'Get in touch',
      langSwitchLabel: 'العربية',
      langSwitchAria: 'Switch to Arabic version and reload page',
      openMenuAria: 'Open menu',
      closeMenuAria: 'Close menu',
    },
    hero: {
      ariaLabel: 'Oussama El Assad — UX/UI & Product Designer',
      canvasAria: 'Interactive CRT TV-head figure following cursor movement',
      firstNameDisplay: 'OUSSAMA',
      lastNameDisplay: 'EL ASSAD',
      roleLabel: 'UX/UI · Product Designer',
      headline: 'Products shaped for clarity and flow.',
      bio: 'I design SaaS dashboards, mobile apps, and scalable design systems from initial research to production-ready states.',
      downloadCv: 'Download CV',
      cvFilename: 'Oussama-El-Assad-CV.pdf',
      seeMyWork: 'See My Work',
    },
    manifesto: {
      ariaLabel: 'Creative manifesto',
      phrases: {
        designing: 'Designing',
        motion: 'motion',
        thatMoves: 'that moves',
        people: 'people.',
        stickerStudio: 'creative studio',
        stickerTide: 'since high tide',
        stickerCoast: 'coast to coast',
        crafting: 'Crafting',
        stickerTidal: 'fluid',
        stickerImmersive: 'and immersive',
        animation: 'animation',
        experiences: 'experiences.',
        the: 'The',
        ocean: 'digital',
        dash: '—',
        isWord: 'is',
        aWord: 'a',
        stickerCoastal: 'creative',
        andWord: 'and',
        stickerDrift: 'living',
        atelier: 'atelier',
        that: 'that',
        brings: 'brings',
        brands: 'brands,',
        stories: 'stories,',
        experiences2: 'experiences',
        toWord: 'to',
        life: 'life',
        through: 'through',
        art: 'art,',
        design: 'design,',
        technology: 'and technology.',
      },
    },
    contact: {
      kicker: 'Start a conversation',
      title: 'Contact Oussama El Assad',
      closeAria: 'Close contact modal',
      receivedTitle: 'Inquiry prepared',
      receivedBodyPrefix: 'Thank you,',
      receivedBodyMiddle: 'Your note regarding',
      receivedBodySuffix: 'is ready — Oussama El Assad will reply at',
      backBtn: 'Return to portfolio',
      nameLabel: 'Your name',
      namePlaceholder: 'Alex Morgan',
      emailLabel: 'Email address',
      emailPlaceholder: 'alex@studio.com',
      serviceLabel: 'Project focus',
      briefLabel: 'Project brief',
      briefPlaceholder: 'Tell Oussama about your timeline, goals, and product direction...',
      cancel: 'Cancel',
      submit: 'Send inquiry',
      errorMissing: 'Please enter your name, email address, and project details.',
      errorEmail: 'Please enter a valid email address.',
      topicPrefix: 'Interested in a project inspired by',
      services: [
        'UX/UI & Product Design',
        'Design Systems',
        'Interactive Prototyping',
        'Art Direction',
        'Web & SaaS Experience',
      ],
    },
  },
  ar: {
    brandName: 'أسامة الأسد',
    pageTitle: 'أسامة الأسد — مصمم تجارب وواجهات UX/UI',
    pageDescription:
      'أسامة الأسد — مصمم تجارب وواجهات مستخدم UX/UI متخصص في لوحات تحكم SaaS وأنظمة التصميم والتجارب الرقمية التفاعلية.',
    nav: {
      ariaLabel: 'القائمة الرئيسية',
      backToTopAria: 'أسامة الأسد — العودة للأعلى',
      showcase: 'الواجهة',
      projects: 'أعمالي',
      about: 'عنّي',
      getInTouch: 'تواصل معي',
      langSwitchLabel: 'English',
      langSwitchAria: 'الانتقال إلى النسخة الإنجليزية مع إعادة تحميل الموقع',
      openMenuAria: 'فتح القائمة',
      closeMenuAria: 'إغلاق القائمة',
    },
    hero: {
      ariaLabel: 'أسامة الأسد — مصمم UX/UI',
      canvasAria: 'شخصية تفاعلية برأس تلفاز تتبع حركة المؤشر بسلاسة',
      firstNameDisplay: 'أسامة',
      lastNameDisplay: 'الأسد',
      roleLabel: 'مصمم تجارب وواجهات · UX/UI',
      headline: 'منتجات رقمية تُصمَّم بوضوح وانسيابية.',
      bio: 'أصمم لوحات تحكم SaaS وتطبيقات جوال وأنظمة تصميم متكاملة، من البحث وتجربة المستخدم حتى أدق تفاصيل التسليم.',
      downloadCv: 'تحميل السيرة الذاتية',
      cvFilename: 'Oussama-El-Assad-CV.pdf',
      seeMyWork: 'تصفح أعمالي',
    },
    manifesto: {
      ariaLabel: 'الرؤية الإبداعية',
      phrases: {
        designing: 'تصميم',
        motion: 'حركةٍ',
        thatMoves: 'تلامس',
        people: 'الناس.',
        stickerStudio: 'استوديو إبداعي',
        stickerTide: 'منذ المدّ الأول',
        stickerCoast: 'من ضفة إلى أخرى',
        crafting: 'صياغة',
        stickerTidal: 'انسيابية',
        stickerImmersive: 'وغامرة',
        animation: 'لتجارب',
        experiences: 'تفاعلية.',
        the: 'التصميم',
        ocean: 'الرقمي',
        dash: '—',
        isWord: 'هو',
        aWord: 'مساحة',
        stickerCoastal: 'مبتكرة',
        andWord: 'و',
        stickerDrift: 'متجددة',
        atelier: 'استوديو',
        that: 'يمنح',
        brings: 'الحياة',
        brands: 'للعلامات',
        stories: 'والقصص',
        experiences2: 'والتجارب',
        toWord: 'عبر',
        life: 'تناغم',
        through: 'متقن',
        art: 'بين الفن',
        design: 'والتصميم',
        technology: 'والتقنية.',
      },
    },
    contact: {
      kicker: 'ابدأ مشروعك',
      title: 'تواصل مع أسامة الأسد',
      closeAria: 'إغلاق نافذة التواصل',
      receivedTitle: 'تم تجهيز رسالتك',
      receivedBodyPrefix: 'شكراً لك،',
      receivedBodyMiddle: 'تم تجهيز طلبك بخصوص',
      receivedBodySuffix: 'وسيتواصل معك أسامة الأسد عبر البريد',
      backBtn: 'العودة للمعرض',
      nameLabel: 'الاسم الكامل',
      namePlaceholder: 'كريم المنصور',
      emailLabel: 'البريد الإلكتروني',
      emailPlaceholder: 'kareem@studio.com',
      serviceLabel: 'نوع الخدمة',
      briefLabel: 'تفاصيل المشروع',
      briefPlaceholder: 'أخبر أسامة عن الجدول الزمني، الفكرة، وأهداف المنتج...',
      cancel: 'إلغاء',
      submit: 'إرسال الطلب',
      errorMissing: 'يرجى إدخال الاسم والبريد الإلكتروني وتفاصيل المشروع.',
      errorEmail: 'يرجى إدخال بريد إلكتروني صحيح.',
      topicPrefix: 'مهتم بمشروع مستوحى من',
      services: [
        'تصميم واجهات وتجارب UX/UI',
        'أنظمة التصميم Design Systems',
        'النماذج التفاعلية Prototyping',
        'الهوية والتوجيه الفني',
        'تجارب الويب ومنصات SaaS',
      ],
    },
  },
};
