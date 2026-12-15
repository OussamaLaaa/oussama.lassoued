import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent,
} from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Volume2, VolumeX } from 'lucide-react';
import type { ContactPrefill } from './ContactModal';
import type { Locale } from '../utils/i18n';

interface LisaWelcomeProps {
  locale: Locale;
  onNavigate: (href: string) => void;
  onSeeProjects: () => void;
  onOpenContact: (topic?: string, prefill?: ContactPrefill) => void;
  onExperienceStateChange?: (started: boolean) => void;
  onSpeakingChange?: (speaking: boolean) => void;
  onSkipCurrentChange?: (handler: () => void) => void;
}

interface AmbientAudio {
  context: AudioContext;
  oscillators: OscillatorNode[];
}

type ProjectStep = 'name' | 'email' | 'brief' | 'handoff' | null;
type PendingAction =
  | { kind: 'contact'; prefill: ContactPrefill }
  | null;

const ENGLISH_LINES = [
  "Hi, I'm Lisa. Welcome — I'll help you find your way around this portfolio.",
  "I was going to compliment your outfit, but I can't actually see you. So I'll compliment your curiosity instead.",
  'What would you like to explore?',
] as const;

const ARABIC_LINES = [
  'مرحبًا، أنا ليزا. سعيدة بزيارتك، وسأساعدك في استكشاف هذا المعرض.',
  'كنت سأمدح إطلالتك، لكنني لا أستطيع رؤيتك. لذا سأمدح فضولك بدلًا منها.',
  'ما الذي تود استكشافه؟',
] as const;

function createAmbientAudio(): AmbientAudio | null {
  if (!window.AudioContext) return null;

  const context = new AudioContext();
  const master = context.createGain();
  const lowpass = context.createBiquadFilter();
  const oscillators: OscillatorNode[] = [];

  master.gain.value = 0.055;
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 720;
  lowpass.Q.value = 0.45;
  lowpass.connect(master);
  master.connect(context.destination);

  for (const [frequency, volume, type] of [
    [110, 0.18, 'sine'],
    [164.81, 0.1, 'sine'],
    [220, 0.055, 'triangle'],
    [329.63, 0.025, 'sine'],
  ] as const) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.value = volume;
    oscillator.connect(gain);
    gain.connect(lowpass);
    oscillator.start();
    oscillators.push(oscillator);
  }

  return { context, oscillators };
}

export function LisaWelcome({
  locale,
  onNavigate,
  onSeeProjects,
  onOpenContact,
  onExperienceStateChange,
  onSpeakingChange,
  onSkipCurrentChange,
}: LisaWelcomeProps) {
  const isArabic = locale === 'ar';
  const lines = isArabic ? ARABIC_LINES : ENGLISH_LINES;
  const [started, setStarted] = useState(false);
  const [lineIndex, setLineIndex] = useState(0);
  const [typedChars, setTypedChars] = useState(0);
  const [typingDone, setTypingDone] = useState(false);
  const [speechDone, setSpeechDone] = useState(false);
  const [choicesReady, setChoicesReady] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [audioPreferenceTouched, setAudioPreferenceTouched] = useState(false);
  const [reply, setReply] = useState('');
  const [replyId, setReplyId] = useState(0);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [projectStep, setProjectStep] = useState<ProjectStep>(null);
  const [projectValue, setProjectValue] = useState('');
  const [projectError, setProjectError] = useState('');
  const [projectDetails, setProjectDetails] = useState<ContactPrefill>({});
  const cursorLabelRef = useRef<HTMLSpanElement>(null);
  const ambientRef = useRef<AmbientAudio | null>(null);

  const activeText = reply || lines[lineIndex];
  const activeTextId = reply ? `reply-${replyId}` : `line-${lineIndex}`;

  const stopSpeech = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const resumeAmbient = () => {
    if (!ambientRef.current) {
      ambientRef.current = createAmbientAudio();
    }
    if (ambientRef.current) {
      void ambientRef.current.context.resume().catch(() => {});
    }
  };

  const start = () => {
    setStarted(true);
    onExperienceStateChange?.(true);
    if (!audioPreferenceTouched) {
      setSoundEnabled(true);
      resumeAmbient();
    } else if (soundEnabled) {
      resumeAmbient();
    }
  };

  const enableSound = () => {
    setAudioPreferenceTouched(true);
    setSoundEnabled(true);
    resumeAmbient();
  };

  const muteSound = () => {
    setAudioPreferenceTouched(true);
    setSoundEnabled(false);
    onSpeakingChange?.(false);
    stopSpeech();
    if (ambientRef.current) {
      void ambientRef.current.context.suspend().catch(() => {});
    }
  };

  const showReply = useCallback((text: string, action: PendingAction = null) => {
    setTypingDone(false);
    setSpeechDone(false);
    setProjectError('');
    setReply(text);
    setReplyId((id) => id + 1);
    setPendingAction(action);
  }, []);

  const skipCurrentBeat = useCallback(() => {
    if (!started || choicesReady) return;

    stopSpeech();
    onSpeakingChange?.(false);

    if (reply) {
      setTypedChars(Array.from(activeText).length);
      setTypingDone(true);
      setSpeechDone(true);
      if (!pendingAction && !projectStep) setChoicesReady(true);
      return;
    }

    if (lineIndex < lines.length - 1) {
      setTypedChars(0);
      setTypingDone(false);
      setSpeechDone(false);
      setLineIndex((index) => Math.min(index + 1, lines.length - 1));
      return;
    }

    setTypedChars(Array.from(activeText).length);
    setTypingDone(true);
    setSpeechDone(true);
    setChoicesReady(true);
  }, [
    activeText,
    choicesReady,
    lineIndex,
    lines.length,
    onSpeakingChange,
    pendingAction,
    projectStep,
    reply,
    started,
    stopSpeech,
  ]);

  useEffect(() => {
    onSkipCurrentChange?.(skipCurrentBeat);
    return () => onSkipCurrentChange?.(() => {});
  }, [onSkipCurrentChange, skipCurrentBeat]);

  const goBack = () => {
    stopSpeech();
    setStarted(false);
    onExperienceStateChange?.(false);
    onSpeakingChange?.(false);
    setLineIndex(0);
    setChoicesReady(false);
    setReply('');
    setPendingAction(null);
    setProjectStep(null);
    setProjectValue('');
    setProjectDetails({});
    setTypedChars(0);
    setTypingDone(false);
    setSpeechDone(false);
    muteSound();
  };

  const handleStartProjects = () => {
    setChoicesReady(false);
    setProjectStep('name');
    setProjectValue('');
    showReply(
      isArabic
        ? 'حسنًا، لنتعارف أولًا. ما الاسم الذي أناديك به؟'
        : "Alright, let's not be strangers. What should I call the genius behind this project?"
    );
  };

  const handleProjectStep = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = projectValue.trim();

    if (!value) {
      setProjectError(isArabic ? 'اكتب إجابتك للمتابعة.' : 'Add a quick answer to continue.');
      return;
    }

    if (projectStep === 'name') {
      setProjectDetails((details) => ({ ...details, name: value }));
      setProjectStep('email');
      setProjectValue('');
      showReply(
        isArabic
          ? `تشرفت بمعرفتك يا ${value}. ما بريدك الإلكتروني للرد عليك؟`
          : `Lovely to meet you, ${value}. What email should I use to get back to you?`
      );
      return;
    }

    if (projectStep === 'email') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        setProjectError(isArabic ? 'تحقق من صيغة البريد الإلكتروني.' : 'That email address does not look quite right.');
        return;
      }

      setProjectDetails((details) => ({ ...details, email: value }));
      setProjectStep('brief');
      setProjectValue('');
      showReply(
        isArabic
          ? 'ماذا تريد أن نبني معًا؟ يكفيني ملخص قصير.'
          : 'What are you hoping to make together? A few words are plenty.'
      );
      return;
    }

    if (projectStep === 'brief') {
      const prefill = { ...projectDetails, message: value };
      setProjectDetails(prefill);
      setProjectStep('handoff');
      showReply(
        isArabic
          ? `شكرًا يا ${projectDetails.name ?? ''}. جهزت ملخص مشروعك، لنكمل التفاصيل.`
          : `Thanks, ${projectDetails.name ?? 'there'}. I've got the outline ready. Let's add the final details.`,
        { kind: 'contact', prefill }
      );
    }
  };

  const showTestimonialsReply = () => {
    showReply(
      isArabic
        ? 'قسم آراء العملاء قادم قريبًا. سأحتفظ لك بمقعد في الصف الأول!'
        : "Testimonials are on their way. I'll save you a front-row seat."
    );
  };

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'touch' || !cursorLabelRef.current) return;
    cursorLabelRef.current.style.transform =
      `translate3d(${event.clientX + 16}px, ${event.clientY + 16}px, 0)`;
    cursorLabelRef.current.style.opacity = '1';
  };

  const handlePointerLeave = () => {
    if (cursorLabelRef.current) {
      cursorLabelRef.current.style.opacity = '0';
    }
  };

  useEffect(() => {
    if (!started) return;

    const characters = Array.from(activeText);
    setTypedChars(0);
    setTypingDone(false);

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTypedChars(characters.length);
      setTypingDone(true);
      return;
    }

    let index = Math.min(1, characters.length);
    let timerId = 0;
    setTypedChars(index);
    if (index >= characters.length) {
      setTypingDone(true);
      return;
    }

    const typeNextCharacter = () => {
      index = Math.min(index + typingBatchSize, characters.length);
      setTypedChars(index);
      if (index >= characters.length) {
        setTypingDone(true);
        return;
      }
      timerId = window.setTimeout(typeNextCharacter, typingIntervalMs);
    };

    timerId = window.setTimeout(typeNextCharacter, typingIntervalMs);
    return () => window.clearTimeout(timerId);
  }, [activeText, activeTextId, started]);

  useEffect(() => {
    if (!started || !soundEnabled) {
      setSpeechDone(true);
      onSpeakingChange?.(false);
      return;
    }

    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      setSpeechDone(true);
      onSpeakingChange?.(false);
      return;
    }

    setSpeechDone(false);
    const utterance = new SpeechSynthesisUtterance(activeText);
    utterance.lang = isArabic ? 'ar' : 'en-US';
    utterance.rate = 0.96;
    utterance.pitch = 1.02;
    utterance.volume = 0.82;
    const preferredVoice = window.speechSynthesis
      .getVoices()
      .find((voice) => voice.lang.toLowerCase().startsWith(isArabic ? 'ar' : 'en'));
    if (preferredVoice) utterance.voice = preferredVoice;
    utterance.onstart = () => onSpeakingChange?.(true);
    utterance.onend = () => {
      onSpeakingChange?.(false);
      setSpeechDone(true);
    };
    utterance.onerror = () => {
      onSpeakingChange?.(false);
      setSpeechDone(true);
    };
    const speechTimer = window.setTimeout(() => {
      window.speechSynthesis.speak(utterance);
    }, 120);

    return () => {
      window.clearTimeout(speechTimer);
      window.speechSynthesis.cancel();
      onSpeakingChange?.(false);
    };
  }, [activeText, activeTextId, isArabic, onSpeakingChange, soundEnabled, started]);

  useEffect(() => {
    if (!started || reply || !typingDone || !speechDone) return;

    if (lineIndex < lines.length - 1) {
      const timerId = window.setTimeout(() => {
        setLineIndex((index) => index + 1);
      }, 540);
      return () => window.clearTimeout(timerId);
    }

    setChoicesReady(true);
  }, [lineIndex, lines.length, reply, speechDone, started, typingDone]);

  useEffect(() => {
    if (!reply || !pendingAction || !typingDone || !speechDone) return;

    const action = pendingAction;
    setPendingAction(null);
    setProjectStep(null);
    setChoicesReady(true);
    onOpenContact('UX/UI & Product Design', action.prefill);
  }, [onOpenContact, pendingAction, reply, speechDone, typingDone]);

  useEffect(() => {
    if (!typingDone || !speechDone || !projectStep || projectStep === 'handoff') return;
    document.getElementById('lisa-project-answer')?.focus();
  }, [projectStep, speechDone, typingDone]);

  useEffect(
    () => () => {
      stopSpeech();
      const ambient = ambientRef.current;
      if (!ambient) return;
      ambient.oscillators.forEach((oscillator) => oscillator.stop());
      void ambient.context.close();
    },
    [stopSpeech]
  );

  const backLabel = isArabic ? 'العودة للبداية' : 'Back to start';
  const audioOnLabel = isArabic ? 'تشغيل الصوت' : 'Turn on voice and music';
  const audioEnabledLabel = isArabic ? 'الصوت والموسيقى يعملان' : 'Voice and music on';
  const audioOffLabel = isArabic ? 'كتم الصوت' : 'Mute voice and music';
  const actionLabels = isArabic
    ? {
        projects: 'مشروعي',
        about: 'نبذة عني',
        start: 'ابدأ مشروعًا',
        testimonials: 'آراء العملاء',
        cv: 'تحميل السيرة الذاتية',
      }
    : {
        projects: 'See my project',
        about: 'About me',
        start: 'Start a project',
        testimonials: 'Testimonials',
        cv: 'Download CV',
      };

  const previousLines = reply
    ? lines.slice(Math.max(0, lineIndex - 1), lineIndex + 1)
    : lines.slice(Math.max(0, lineIndex - 2), lineIndex);

  const inputLabel =
    projectStep === 'name'
      ? isArabic
        ? 'اسمك'
        : 'Your name'
      : projectStep === 'email'
        ? isArabic
          ? 'بريدك الإلكتروني'
          : 'Your email'
        : isArabic
          ? 'ملخص المشروع'
          : 'A few words about the project';

  return (
    <div className="lisa-welcome" dir={isArabic ? 'rtl' : 'ltr'}>
      {!started && (
        <button
          type="button"
          className="lisa-start"
          onClick={start}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          aria-label={isArabic ? 'انقر لبدء التجربة' : 'Click to start the experience'}
        >
          <span ref={cursorLabelRef} className="lisa-start__label" aria-hidden="true">
            <span className="lisa-start__dot" />
            {isArabic ? 'انقر للبدء' : 'Click to start'}
          </span>
        </button>
      )}

      {started && (
        <>
          <div className="lisa-copy" aria-live="off">
            {previousLines.map((text, index) => (
              <p
                key={`${reply ? 'archive' : 'line'}-${lineIndex}-${index}`}
                className="lisa-copy__previous"
                aria-hidden="true"
              >
                {text}
              </p>
            ))}
            <p className="lisa-copy__active">
              {Array.from(activeText).slice(0, typedChars).join('')}
              {!typingDone && <span className="lisa-caret" aria-hidden="true" />}
            </p>
            <span className="sr-only" aria-live="polite" aria-atomic="true">
              {typingDone ? activeText : ''}
            </span>

            {choicesReady && !projectStep && (
              <div className="lisa-actions">
                <button
                  type="button"
                  className="lisa-action lisa-action--primary"
                  onClick={handleStartProjects}
                >
                  {actionLabels.start}
                  <ArrowUpRight aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="lisa-action"
                  onClick={() => {
                    setChoicesReady(false);
                    setReply('');
                    setPendingAction(null);
                    onSeeProjects();
                  }}
                >
                  {actionLabels.projects}
                </button>
                <button
                  type="button"
                  className="lisa-action"
                  onClick={() => onNavigate('#phosphor-statement')}
                >
                  {actionLabels.about}
                </button>
                <a
                  className="lisa-action lisa-action--outline"
                  href="/Oussama-El-Assad-CV.pdf"
                  download={isArabic ? 'السيرة-الذاتية-أسامة.pdf' : 'Oussama-El-Assad-CV.pdf'}
                >
                  {actionLabels.cv}
                  <ArrowDown aria-hidden="true" />
                </a>
                <button
                  type="button"
                  className="lisa-action lisa-action--outline"
                  onClick={showTestimonialsReply}
                >
                  {actionLabels.testimonials}
                  <span className="lisa-action__soon">
                    {isArabic ? 'قريبًا' : 'soon'}
                  </span>
                </button>
              </div>
            )}

            {projectStep && projectStep !== 'handoff' && typingDone && speechDone && (
              <form className="lisa-project-form" onSubmit={handleProjectStep}>
                <label className="sr-only" htmlFor="lisa-project-answer">
                  {inputLabel}
                </label>
                <input
                  id="lisa-project-answer"
                  type={projectStep === 'email' ? 'email' : 'text'}
                  autoComplete={
                    projectStep === 'name'
                      ? 'name'
                      : projectStep === 'email'
                        ? 'email'
                        : 'off'
                  }
                  value={projectValue}
                  onChange={(event) => {
                    setProjectValue(event.target.value);
                    setProjectError('');
                  }}
                  placeholder={inputLabel}
                  aria-describedby={projectError ? 'lisa-project-error' : undefined}
                  required
                />
                <button
                  type="submit"
                  aria-label={isArabic ? 'متابعة' : 'Continue'}
                >
                  <ArrowRight aria-hidden="true" />
                </button>
                {projectError && (
                  <p className="lisa-project-form__error" id="lisa-project-error" role="alert">
                    {projectError}
                  </p>
                )}
              </form>
            )}
          </div>

          <div
            className="lisa-controls"
            role="group"
            aria-label={isArabic ? 'إعدادات الصوت' : 'Audio controls'}
          >
            <button
              type="button"
              onClick={enableSound}
              aria-label={soundEnabled ? audioEnabledLabel : audioOnLabel}
              aria-pressed={soundEnabled}
              className={soundEnabled ? 'is-selected' : ''}
            >
              <Volume2 aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={muteSound}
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
            onClick={goBack}
            aria-label={backLabel}
            title={backLabel}
          >
            <ArrowLeft aria-hidden="true" />
          </button>
          <button
            type="button"
            className="lisa-scroll-hint"
            onClick={() => onNavigate('#phosphor-statement')}
          >
            <span>{isArabic ? 'تابع بالتمرير' : 'Keep exploring'}</span>
            <ArrowDown aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}

const typingIntervalMs = 16;
const typingBatchSize = 6;
