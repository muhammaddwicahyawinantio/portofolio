import { useTranslation } from 'react-i18next';
import { normalizeLang, setAppLanguage, type SupportedLang } from '../../lib/i18n.js';
import { cn } from '../../lib/utils.js';

export type LanguageSwitchVariant = 'inline' | 'floating' | 'hero-mini';

export interface LanguageSwitchProps {
  variant?: LanguageSwitchVariant;
  tabIndex?: number;
  className?: string;
}

const LANGS: SupportedLang[] = ['en', 'id'];

export function LanguageSwitch({
  variant = 'inline',
  tabIndex,
  className,
}: LanguageSwitchProps) {
  const { i18n } = useTranslation();
  const active = normalizeLang(i18n.language);

  const handleSelect = (next: SupportedLang) => {
    setAppLanguage(next);
  };

  const wrapperClass = cn(
    'inline-flex items-center rounded-full border border-line bg-bg/90 p-0.5 select-none',
    variant === 'inline' && 'hidden sm:inline-flex ml-1',
    variant === 'floating' &&
      'fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] left-4 z-40 sm:hidden bg-surface/95 shadow-[0_8px_24px_rgba(10,10,10,0.12)]',
    variant === 'hero-mini' &&
      'fixed top-[calc(1rem+env(safe-area-inset-top,0px))] right-4 z-40 bg-surface/90 shadow-[0_6px_18px_rgba(10,10,10,0.1)]',
    className
  );

  return (
    <div
      role="group"
      aria-label="Language switcher"
      data-testid={`language-switch-${variant}`}
      className={wrapperClass}
    >
      {LANGS.map((code) => {
        const isActive = active === code;
        return (
          <button
            key={code}
            type="button"
            tabIndex={tabIndex}
            aria-pressed={isActive}
            onClick={() => handleSelect(code)}
            className={cn(
              'rounded-full font-mono uppercase transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/50',
              variant === 'floating' ? 'px-2.5 py-1.5 text-[10px] tracking-[0.12em]' : 'px-2 py-1 text-[10px] tracking-[0.1em]',
              isActive
                ? 'bg-ink text-bg font-medium'
                : 'text-gray-700 hover:text-ink bg-transparent'
            )}
          >
            {code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}
