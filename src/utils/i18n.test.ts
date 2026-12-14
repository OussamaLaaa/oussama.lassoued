import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BRAND_LOGO_BLACK,
  BRAND_LOGO_WHITE,
  resolveFaviconForTheme,
  resolveLocaleFromPathname,
  resolveLocaleSwitchUrl,
  resolveLogoAssetForSurface,
  TRANSLATIONS,
} from './i18n';

test('resolveLocaleFromPathname routes /ar and /ar/* to Arabic and defaults others to English', () => {
  assert.equal(resolveLocaleFromPathname('/'), 'en');
  assert.equal(resolveLocaleFromPathname('/projects'), 'en');
  assert.equal(resolveLocaleFromPathname('/ar'), 'ar');
  assert.equal(resolveLocaleFromPathname('/ar/'), 'ar');
  assert.equal(resolveLocaleFromPathname('/AR/works'), 'ar');
});

test('resolveLocaleSwitchUrl produces distinct URLs for full page refresh toggling between EN and AR', () => {
  assert.equal(resolveLocaleSwitchUrl('ar'), '/ar');
  assert.equal(resolveLocaleSwitchUrl('en'), '/');
  assert.equal(resolveLocaleSwitchUrl('ar', '#world-portal'), '/ar#world-portal');
  assert.equal(resolveLocaleSwitchUrl('en', 'unsafe'), '/');
});

test('brand logo assets select dark ink logo on light surfaces and white logo on dark surfaces', () => {
  assert.equal(resolveLogoAssetForSurface(true), BRAND_LOGO_BLACK);
  assert.equal(resolveLogoAssetForSurface(false), BRAND_LOGO_WHITE);
  assert.equal(resolveFaviconForTheme('light'), BRAND_LOGO_BLACK);
  assert.equal(resolveFaviconForTheme('dark'), BRAND_LOGO_WHITE);
});

test('English and Arabic dictionaries both expose Oussama El Assad brand and navbar switch', () => {
  assert.equal(TRANSLATIONS.en.brandName, 'Oussama El Assad');
  assert.equal(TRANSLATIONS.ar.brandName, 'أسامة الأسد');
  assert.equal(TRANSLATIONS.en.hero.firstNameDisplay, 'OUSSAMA');
  assert.equal(TRANSLATIONS.en.hero.lastNameDisplay, 'EL ASSAD');
  assert.equal(TRANSLATIONS.ar.hero.firstNameDisplay, 'أسامة');
  assert.equal(TRANSLATIONS.ar.hero.lastNameDisplay, 'الأسد');
  assert.equal(TRANSLATIONS.en.nav.langSwitchLabel, 'العربية');
  assert.equal(TRANSLATIONS.ar.nav.langSwitchLabel, 'English');
  assert.equal(TRANSLATIONS.en.hero.cvFilename, 'Oussama-El-Assad-CV.pdf');
});
