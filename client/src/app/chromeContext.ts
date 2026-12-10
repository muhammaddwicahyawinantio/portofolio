import { createContext, useContext, type Dispatch, type SetStateAction } from 'react';

export interface ChromeContextValue {
  chromeVisible: boolean;
  setChromeVisible: Dispatch<SetStateAction<boolean>>;
}

export const ChromeContext = createContext<ChromeContextValue>({
  chromeVisible: true,
  setChromeVisible: () => {},
});

export function useChromeVisibility() {
  return useContext(ChromeContext);
}
