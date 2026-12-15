import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { ContactButton } from './ContactButton';
import {
  BRAND_LOGO_WHITE,
  TRANSLATIONS,
  type Locale,
} from '../utils/i18n';

export interface ContactPrefill {
  name?: string;
  email?: string;
  message?: string;
}

interface ContactModalProps {
  open: boolean;
  locale: Locale;
  initialTopic?: string;
  initialDetails?: ContactPrefill;
  onClose: () => void;
}

export function ContactModal({
  open,
  locale,
  initialTopic = '',
  initialDetails,
  onClose,
}: ContactModalProps) {
  const t = TRANSLATIONS[locale].contact;
  const brandName = TRANSLATIONS[locale].brandName;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [service, setService] = useState(t.services[0]);
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setService(t.services[0]);
  }, [locale, t.services]);

  useEffect(() => {
    if (!open) return;
    setSubmitted(false);
    setError('');
    setName(initialDetails?.name ?? '');
    setEmail(initialDetails?.email ?? '');
    setMessage(
      initialDetails?.message ??
        (initialTopic ? `${t.topicPrefix} ${initialTopic}.` : '')
    );
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, initialDetails, initialTopic, onClose, t.topicPrefix]);

  if (!open) return null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError(t.errorMissing);
      return;
    }
    if (!email.includes('@')) {
      setError(t.errorEmail);
      return;
    }
    setError('');
    setSubmitted(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl rounded-[32px] border border-[#ffe6cf]/35 bg-[#0C0C0C] p-6 sm:p-8 text-[#ffe6cf] shadow-2xl my-auto"
        style={{
          fontFamily:
            locale === 'ar'
              ? "'Cairo', 'IBM Plex Sans Arabic', sans-serif"
              : "'Plus Jakarta Sans', 'Outfit', sans-serif",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <img
              src={BRAND_LOGO_WHITE}
              alt={brandName}
              referrerPolicy="no-referrer"
              className="h-8 w-auto object-contain shrink-0"
            />
            <div>
              <span className="text-xs font-medium tracking-tight text-[#ffb36b]/85">
                {t.kicker}
              </span>
              <h3
                id="contact-modal-title"
                className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] hero-heading mt-0.5"
              >
                {t.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            aria-label={t.closeAria}
            onClick={onClose}
            className="inline-flex items-center justify-center w-10 h-10 rounded-full liquid-glass-surface text-white transition-all hover:scale-105 active:scale-95 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="py-8 text-center flex flex-col items-center gap-4">
            <CheckCircle2 className="w-12 h-12 text-[#ffb36b]" />
            <h4 className="text-xl font-medium tracking-[-0.02em]">
              {t.receivedTitle}
            </h4>
            <p className="text-sm font-normal opacity-85 max-w-sm">
              {t.receivedBodyPrefix} {name}. {t.receivedBodyMiddle} {service}{' '}
              {t.receivedBodySuffix}{' '}
              <span className="font-medium underline">{email}</span>.
            </p>
            <ContactButton
              label={t.backBtn}
              onClick={onClose}
              className="mt-4"
            />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <div>
              <label
                htmlFor="contact-name"
                className="block text-xs font-medium text-[#ffb36b]/85 mb-1.5"
              >
                {t.nameLabel}
              </label>
              <input
                id="contact-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.namePlaceholder}
                className="w-full rounded-2xl border border-[#ffe6cf]/25 bg-[#141518] px-4 py-3 text-sm text-[#ffe6cf] placeholder:text-[#ffe6cf]/35 focus:outline-none focus:border-[#ffb36b]"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="block text-xs font-medium text-[#ffb36b]/85 mb-1.5"
              >
                {t.emailLabel}
              </label>
              <input
                id="contact-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.emailPlaceholder}
                className="w-full rounded-2xl border border-[#ffe6cf]/25 bg-[#141518] px-4 py-3 text-sm text-[#ffe6cf] placeholder:text-[#ffe6cf]/35 focus:outline-none focus:border-[#ffb36b]"
              />
            </div>

            <div>
              <label
                htmlFor="contact-service"
                className="block text-xs font-medium text-[#ffb36b]/85 mb-1.5"
              >
                {t.serviceLabel}
              </label>
              <select
                id="contact-service"
                value={service}
                onChange={(e) => setService(e.target.value)}
                className="w-full rounded-2xl border border-[#ffe6cf]/25 bg-[#141518] px-4 py-3 text-sm text-[#ffe6cf] focus:outline-none focus:border-[#ffb36b]"
              >
                {t.services.map((item) => (
                  <option
                    key={item}
                    value={item}
                    className="bg-[#0C0C0C] text-[#ffe6cf]"
                  >
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="block text-xs font-medium text-[#ffb36b]/85 mb-1.5"
              >
                {t.briefLabel}
              </label>
              <textarea
                id="contact-message"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t.briefPlaceholder}
                className="w-full rounded-2xl border border-[#ffe6cf]/25 bg-[#141518] px-4 py-3 text-sm text-[#ffe6cf] placeholder:text-[#ffe6cf]/35 focus:outline-none focus:border-[#ffb36b] resize-none"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-rose-400">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 mt-2">
              <ContactButton
                type="button"
                variant="secondary"
                label={t.cancel}
                onClick={onClose}
              />
              <ContactButton
                type="submit"
                variant="primary"
                label={t.submit}
              />
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
