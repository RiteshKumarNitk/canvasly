
"use client";

import { useEffect } from 'react';

type Hotkey = [string, (e: KeyboardEvent) => void];

export function useHotkeys(hotkeys: Hotkey[]) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      hotkeys.forEach(([hotkey, callback]) => {
        const keys = hotkey.split('+');
        const modKey = keys.includes('mod') && (event.metaKey || event.ctrlKey);
        const shiftKey = keys.includes('shift') && event.shiftKey;
        const key = keys.at(-1);

        if ((!keys.includes('mod') || modKey) && (!keys.includes('shift') || shiftKey) && event.key.toLowerCase() === key) {
          event.preventDefault();
          callback(event);
        }
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [hotkeys]);
}
