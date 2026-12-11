'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('bizlyft-theme');
    if (stored === 'dark' || (!stored && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      setDark(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('bizlyft-theme', next ? 'dark' : 'light');
  }

  return (
    <button
      onClick={toggle}
      className="flex items-center gap-2 w-full px-2 py-1.5 rounded-md text-xs opacity-60 hover:opacity-100 hover:bg-sidebar-accent transition-opacity group-data-[collapsible=icon]:justify-center"
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      <span className="group-data-[collapsible=icon]:hidden">{dark ? 'Light Mode' : 'Dark Mode'}</span>
    </button>
  );
}
