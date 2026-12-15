import { Undo2, Volume2, VolumeX } from 'lucide-react';
import type { Locale } from '../utils/i18n';

interface AudioNavigationControlsProps {
  locale: Locale;
  soundEnabled: boolean;
  onEnableSound: () => void;
  onMuteSound: () => void;
  onBack: () => void;
  backLabel?: string;
  className?: string;
}

export function AudioNavigationControls({
  locale,
  soundEnabled,
  onEnableSound,
  onMuteSound,
  onBack,
  backLabel,
  className = '',
}: AudioNavigationControlsProps) {
  const isArabic = locale === 'ar';
  const audioGroupLabel = isArabic ? 'إعدادات الصوت' : 'Audio controls';
  const audioOnLabel = isArabic ? 'تشغيل الصوت' : 'Turn on voice and music';
  const audioEnabledLabel = isArabic ? 'الصوت والموسيقى يعملان' : 'Voice and music on';
  const audioOffLabel = isArabic ? 'كتم الصوت' : 'Mute voice and music';

  return (
    <div
      className={`audio-navigation-controls ${className}`}
      dir={isArabic ? 'rtl' : 'ltr'}
    >
      <div className="lisa-controls" role="group" aria-label={audioGroupLabel}>
        <button
          type="button"
          onClick={onEnableSound}
          aria-label={soundEnabled ? audioEnabledLabel : audioOnLabel}
          aria-pressed={soundEnabled}
          className={soundEnabled ? 'is-selected' : ''}
        >
          <Volume2 aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onMuteSound}
          aria-label={audioOffLabel}
          aria-pressed={!soundEnabled}
          className={!soundEnabled ? 'is-selected' : ''}
        >
          <VolumeX aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        className="lisa-back"
        onClick={onBack}
        aria-label={
          backLabel ?? (isArabic ? 'العودة للبداية' : 'Back to start')
        }
        title={backLabel ?? (isArabic ? 'العودة للبداية' : 'Back to start')}
      >
        <Undo2 aria-hidden="true" />
      </button>
    </div>
  );
}
