import { Trophy, ExternalLink } from 'lucide-react'
import type { Contributor, SiteSettings } from '../types.ts'

export function HallOfFame({ contributors }: { contributors: Contributor[] }) {
  return (
    <section className="surface-card rounded-2xl p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl border"
            style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)' }}
          >
            <Trophy className="h-5 w-5" style={{ color: 'var(--accent)' }} />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight" style={{ color: 'var(--accent)' }}>
              Hall of Fame
            </h2>
            <p className="font-mono-ui text-[10px] uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
              Contributors
            </p>
          </div>
        </div>
        <span className="font-mono-ui text-xs" style={{ color: 'var(--text-muted)' }}>
          {contributors.length} heroes
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {contributors.map((c, idx) => (
          <div
            key={c.id}
            className="flex items-center gap-3 rounded-xl border p-3 transition-colors hover:bg-[var(--card-hover)]"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: idx === 0 ? 'var(--accent-border)' : 'var(--border)',
            }}
          >
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold"
              style={{
                backgroundColor: idx === 0 ? 'var(--accent)' : 'var(--accent-soft)',
                color: idx === 0 ? 'var(--accent-ink)' : 'var(--accent)',
              }}
            >
              {c.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <span className="truncate text-xs font-semibold">{c.name}</span>
                {c.social_url && (
                  <a
                    href={c.social_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="opacity-60 hover:opacity-100"
                    style={{ color: 'var(--accent)' }}
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <div className="truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {c.role} · {c.contributions_count} shares
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

const CURRENT_YEAR = new Date().getFullYear()

export function Footer({
  settings,
  inlineBytesUsed,
  externalLinksCount,
}: {
  settings: SiteSettings
  inlineBytesUsed: number
  externalLinksCount: number
}) {
  const mbUsed = (inlineBytesUsed / (1024 * 1024)).toFixed(1)
  return (
    <footer className="mt-14 border-t py-8" style={{ borderColor: 'var(--border)' }}>
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 text-center sm:px-6">
        <div
          className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border px-4 py-1.5 text-[11px]"
          style={{
            backgroundColor: 'var(--card)',
            borderColor: 'var(--border)',
            color: 'var(--text-secondary)',
          }}
        >
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span>Running forever-free on Cloudflare + Hybrid Zero-Card Storage</span>
          <span className="font-mono-ui" style={{ color: 'var(--accent)' }}>
            {mbUsed} MB direct · {externalLinksCount} Drive/links
          </span>
        </div>
        <p className="max-w-xl text-xs" style={{ color: 'var(--text-muted)' }}>
          {settings.disclaimer}
        </p>
        <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          © {CURRENT_YEAR} {settings.portal_name} · Built with React, Vite &amp; Cloudflare Free Tier
        </p>
      </div>
    </footer>
  )
}
