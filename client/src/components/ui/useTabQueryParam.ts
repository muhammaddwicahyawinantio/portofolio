import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

export function useTabQueryParam(validKeys: readonly string[], defaultKey = 'all') {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');

  const activeTab = useMemo(() => {
    if (!rawTab) return defaultKey;
    const match = validKeys.find((k) => k.toLowerCase() === rawTab.toLowerCase());
    return match ?? defaultKey;
  }, [rawTab, validKeys, defaultKey]);

  const setActiveTab = useCallback(
    (nextKey: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextKey === defaultKey) {
            next.delete('tab');
          } else {
            next.set('tab', nextKey);
          }
          return next;
        },
        { replace: false }
      );
    },
    [defaultKey, setSearchParams]
  );

  return [activeTab, setActiveTab] as const;
}
