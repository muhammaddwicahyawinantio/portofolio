import { useState } from 'react';
import { cn } from '../../../lib/utils.js';
import { normalizeBilingual, type BilingualValue } from '../../../lib/i18n.js';

export function LocalizedField({
  label,
  value,
  onChange,
  multiline = false,
  rows = 3,
  required = false,
  placeholder,
  error,
}: {
  label: string;
  value: unknown;
  onChange: (next: BilingualValue) => void;
  multiline?: boolean;
  rows?: number;
  required?: boolean;
  placeholder?: string;
  error?: string;
}) {
  const [lang, setLang] = useState<'en' | 'id'>('en');
  const pair = normalizeBilingual(value);
  const currentVal = lang === 'en' ? pair.en : pair.id;
  const hasId = pair.id.trim().length > 0;

  const handleInput = (nextStr: string) => {
    onChange({
      ...pair,
      [lang]: nextStr,
    });
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <label className="type-mono-sm uppercase text-gray-700">
          {label}
          {required && <span className="text-ink"> *</span>}
        </label>
        <div
          role="group"
          aria-label={`${label} language`}
          className="inline-flex items-center rounded-full border border-line bg-bg p-0.5"
        >
          {(['en', 'id'] as const).map((code) => {
            const active = lang === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={cn(
                  'px-2 py-0.5 rounded-full type-mono-sm text-[10px] uppercase transition-colors',
                  active ? 'bg-ink text-bg' : 'text-gray-600 hover:text-ink'
                )}
              >
                {code.toUpperCase()}
                {code === 'id' && !hasId && <span className="opacity-50"> ·</span>}
              </button>
            );
          })}
        </div>
      </div>

      {multiline ? (
        <textarea
          rows={rows}
          value={currentVal}
          required={required && lang === 'en'}
          placeholder={
            lang === 'id'
              ? `${placeholder || label} (ID — opsional, fallback ke EN)`
              : placeholder
          }
          onChange={(e) => handleInput(e.target.value)}
          className="bg-bg border border-line rounded px-3 py-2 text-sm text-ink focus:border-ink"
        />
      ) : (
        <input
          type="text"
          value={currentVal}
          required={required && lang === 'en'}
          placeholder={
            lang === 'id'
              ? `${placeholder || label} (ID — opsional, fallback ke EN)`
              : placeholder
          }
          onChange={(e) => handleInput(e.target.value)}
          className="bg-bg border border-line rounded px-3 py-2 text-sm text-ink focus:border-ink"
        />
      )}

      {lang === 'en' && pair.en.trim() === '' && required && (
        <span className="type-mono-sm text-[10px] text-gray-500">EN required</span>
      )}
      {error && <span className="type-mono-sm text-[11px] text-ink">{error}</span>}
    </div>
  );
}
