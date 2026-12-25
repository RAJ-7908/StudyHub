import { useEffect, useState } from 'react'
import { X } from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function InstallPwaBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [dismissed, setDismissed] = useState(() => localStorage.getItem('studyhub_pwa_dismissed') === '1')

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  if (dismissed || !deferredPrompt) return null

  const handleInstall = async () => {
    await deferredPrompt.prompt()
    await deferredPrompt.userChoice
    setDeferredPrompt(null)
  }

  return (
    <div
      className="surface-elevated animate-in-soft fixed bottom-4 left-4 z-40 flex max-w-xs items-center gap-3 rounded-2xl p-3 shadow-2xl"
      style={{ borderColor: 'var(--accent-border)', boxShadow: 'var(--shadow-lg)' }}
    >
      <img
        src="/assets/logo.jpg"
        alt="StudyHub"
        className="h-10 w-10 shrink-0 rounded-xl border object-cover"
        style={{ borderColor: 'var(--accent-border)' }}
      />
      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold">Install as Web App</div>
        <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          1-tap access from home screen
        </div>
      </div>
      <button
        type="button"
        onClick={handleInstall}
        className="btn-gold rounded-lg px-2.5 py-1.5 text-[11px] cursor-pointer"
      >
        Install
      </button>
      <button
        type="button"
        onClick={() => {
          localStorage.setItem('studyhub_pwa_dismissed', '1')
          setDismissed(true)
        }}
        className="rounded-md p-1 opacity-60 hover:opacity-100 cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
