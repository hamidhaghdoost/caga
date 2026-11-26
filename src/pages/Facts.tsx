import { useMemo } from 'react'
import { useData } from '../lib/data'
import { buildFacts } from '../lib/facts'
import { Heading, Loading, cx } from '../components/ui'
import { CoffeeReplay } from '../components/Replay'

const colorMap: Record<string, { badge: string; label: string; accent: string }> = {
  amber: { badge: 'bg-amber-50 dark:bg-amber-950/30', label: 'text-amber-600 dark:text-amber-400', accent: 'bg-amber-400' },
  emerald: { badge: 'bg-emerald-50 dark:bg-emerald-950/30', label: 'text-emerald-600 dark:text-emerald-400', accent: 'bg-emerald-400' },
  orange: { badge: 'bg-orange-50 dark:bg-orange-950/30', label: 'text-orange-600 dark:text-orange-400', accent: 'bg-orange-400' },
  red: { badge: 'bg-red-50 dark:bg-red-950/30', label: 'text-red-600 dark:text-red-400', accent: 'bg-red-400' },
  purple: { badge: 'bg-purple-50 dark:bg-purple-950/30', label: 'text-purple-600 dark:text-purple-400', accent: 'bg-purple-400' },
  fuchsia: { badge: 'bg-fuchsia-50 dark:bg-fuchsia-950/30', label: 'text-fuchsia-600 dark:text-fuchsia-400', accent: 'bg-fuchsia-400' },
  blue: { badge: 'bg-blue-50 dark:bg-blue-950/30', label: 'text-blue-600 dark:text-blue-400', accent: 'bg-blue-400' },
  zinc: { badge: 'bg-zinc-100 dark:bg-zinc-800', label: 'text-zinc-500 dark:text-zinc-400', accent: 'bg-zinc-400' },
  slate: { badge: 'bg-zinc-100 dark:bg-zinc-800', label: 'text-zinc-400 dark:text-zinc-500', accent: 'bg-zinc-400' },
}

export default function Facts() {
  const { model, loading } = useData()
  const facts = useMemo(() => (model ? buildFacts(model) : []), [model])
  if (loading || !model) return <Loading />

  const main = facts.filter((f) => !f.meta)
  const meta = facts.filter((f) => f.meta)
  const tiles = main.filter((f) => !f.wide)
  const wide = main.filter((f) => f.wide)

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <Heading size="xl">Fun Facts</Heading>

      <CoffeeReplay model={model} />

      {tiles.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {tiles.map((fact, i) => {
            const colors = colorMap[fact.color] ?? colorMap.zinc
            return (
              <div
                key={i}
                className="relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-5 pl-6 transition-colors hover:border-zinc-300 dark:hover:border-zinc-600"
              >
                <span className={cx('absolute inset-y-0 left-0 w-1', colors.accent)}></span>
                <div className="flex items-center gap-3">
                  <span className={cx('flex size-10 shrink-0 items-center justify-center rounded-full text-lg', colors.badge)}>{fact.icon}</span>
                  {fact.title ? (
                    <span className={cx('inline-flex w-fit items-center rounded-full px-2 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wider', colors.badge, colors.label)}>
                      {fact.title}
                    </span>
                  ) : null}
                </div>
                {fact.name ? <span className="text-2xl font-extrabold leading-tight text-zinc-900 dark:text-white">{fact.name}</span> : null}
                <div className="text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{fact.body}</div>
              </div>
            )
          })}
        </div>
      ) : null}

      {wide.length > 0 ? (
        <div className="flex flex-col gap-4">
          {wide.map((fact, i) => {
            const colors = colorMap[fact.color] ?? colorMap.zinc
            return (
              <div key={i} className="flex flex-col gap-3 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-5">
                <div className="flex items-center gap-3">
                  <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-xl text-lg', colors.badge)}>{fact.icon}</span>
                  {fact.title ? <span className={cx('text-[0.7rem] font-semibold uppercase tracking-wider', colors.label)}>{fact.title}</span> : null}
                </div>
                <div className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{fact.body}</div>
              </div>
            )
          })}
        </div>
      ) : null}

      {meta.map((fact, i) => (
        <div key={i} className="flex items-center gap-2 text-xs text-zinc-400 dark:text-zinc-500">
          <span className="leading-none">{fact.icon}</span>
          <span>{fact.body}</span>
        </div>
      ))}
    </div>
  )
}
