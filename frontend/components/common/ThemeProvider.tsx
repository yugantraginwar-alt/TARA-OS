'use client';

import React, { useEffect } from 'react';
import { useTaraStore } from '@/store/useTaraStore';

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { theme, accentColor } = useTaraStore();

  useEffect(() => {
    
    // Set initial classes on documentElement
    const root = document.documentElement;
    
    // Apply Theme
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    
    // Apply Accent
    root.classList.remove('accent-blue', 'accent-purple', 'accent-cyan');
    root.classList.add(`accent-${accentColor}`);
  }, [theme, accentColor]);

  // Prevent flash by not rendering children until mounted if server rendered, 
  // or render them since layout has default styling. Here, rendering immediately is fine
  // to avoid blocking Next.js SEO tags.
  return <div className="min-h-full flex flex-col w-full h-full">{children}</div>;
}
