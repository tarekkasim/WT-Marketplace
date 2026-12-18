'use client';

import { useEffect, useState } from 'react';

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaInstall() {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [instructions, setInstructions] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)');
    const nav = navigator as Navigator & { standalone?: boolean };
    const sync = () => setInstalled(standalone.matches || nav.standalone === true);
    sync();
    setIos(/iPhone|iPad|iPod/.test(nav.userAgent) ||
      (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1));
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => { setInstalled(true); setPrompt(null); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    standalone.addEventListener('change', sync);
    if (window.isSecureContext && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/wt-sw.js', { scope: '/' }).catch(() => {
        // Storefront stays usable even when service workers are unavailable.
      });
    }
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      standalone.removeEventListener('change', sync);
    };
  }, []);

  if (installed || (!prompt && !ios)) return null;

  async function install() {
    if (!prompt) { setInstructions(value => !value); return; }
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === 'accepted') setInstalled(true);
    } finally { setPrompt(null); }
  }

  return (
    <aside className="mx-auto my-4 max-w-screen-xl px-4" aria-label="Installera WorkTasker">
      <button type="button" onClick={() => void install()} className="rounded-lg bg-[#123D71] px-4 py-2 font-medium text-white">
        Installera WorkTasker
      </button>
      {instructions && <p className="mt-2 text-sm">Öppna i Safari, tryck på Dela och välj Lägg till på hemskärmen.</p>}
    </aside>
  );
}
