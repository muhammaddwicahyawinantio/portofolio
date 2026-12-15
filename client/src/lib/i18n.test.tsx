import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import enCommon from '../locales/en/common.json';
import idCommon from '../locales/id/common.json';
import i18n, { getLocalized, LANG_STORAGE_KEY, setAppLanguage } from './i18n.js';
import { LanguageSwitch } from '../components/ui/LanguageSwitch.jsx';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

describe('i18n setup & locale key parity', () => {
  beforeEach(() => {
    window.localStorage.clear();
    setAppLanguage('en');
  });

  it('has identical translation keys between en and id', () => {
    const enKeys = collectKeys(enCommon);
    const idKeys = collectKeys(idCommon);
    expect(idKeys).toEqual(enKeys);
  });

  it('defaults to en and updates html lang + localStorage when switched to id', () => {
    expect(i18n.language).toBe('en');
    expect(document.documentElement.lang).toBe('en');

    render(<LanguageSwitch variant="inline" />);
    const idBtn = screen.getByRole('button', { name: 'ID' });
    fireEvent.click(idBtn);

    expect(i18n.language).toBe('id');
    expect(document.documentElement.lang).toBe('id');
    expect(window.localStorage.getItem(LANG_STORAGE_KEY)).toBe('id');
  });

  it('getLocalized handles legacy string and bilingual object with EN fallback', () => {
    expect(getLocalized('Legacy Title', 'id')).toBe('Legacy Title');
    expect(getLocalized({ en: 'English Title', id: 'Judul Indonesia' }, 'id')).toBe(
      'Judul Indonesia'
    );
    expect(getLocalized({ en: 'English Only', id: '' }, 'id')).toBe('English Only');
    expect(getLocalized(null, 'en')).toBe('');
  });
});
