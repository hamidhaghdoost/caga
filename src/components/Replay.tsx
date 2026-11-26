import { useEffect, useMemo, useRef, useState } from 'react'
import type { Model } from '../lib/model'
import { replayData } from '../lib/stats'
import { Button, Heading, Modal, Text, cx } from './ui'
import { Icon } from './icons'

const ROW_H = 34

function ReplayBody({ data }: { data: ReturnType<typeof replayData> }) {
  const { users, frames } = data
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [shown, setShown] = useState<number[]>(() => [...frames[0].values])
  const raf = useRef<number | null>(null)
  const shownRef = useRef(shown)
  shownRef.current = shown
  const firstTick = useRef(true)
  const last = frames.length - 1
  const frame = frames[i]

  // glide the displayed numbers (and so the bars) to the new day's values instead of jumping
  useEffect(() => {
    if (raf.current) cancelAnimationFrame(raf.current)
    const from = [...shownRef.current]
    const to = frames[i].values
    const dur = Math.min(800, (900 / speed) * 0.85)
    const t0 = performance.now()
    const step = (now: number) => {
      const p = Math.min((now - t0) / dur, 1)
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
      setShown(to.map((v, k) => from[k] + (v - from[k]) * e))
      if (p < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i])

  // autoplay
  useEffect(() => {
    if (!playing) return
    if (i >= last) {
      setPlaying(false)
      return
    }
    const delay = firstTick.current ? 400 : 900 / speed
    firstTick.current = false
    const t = setTimeout(() => setI((x) => x + 1), delay)
    return () => clearTimeout(t)
  }, [playing, i, speed, last])

  const max = useMemo(() => {
    let m = 1
    frames.forEach((f) => f.values.forEach((v) => (m = Math.max(m, Math.abs(v)))))
    return m
  }, [frames])

  const ranks = useMemo(() => {
    const order = frame.values.map((v, k) => [v, k] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1])
    const r: number[] = []
    order.forEach(([, k], pos) => (r[k] = pos))
    return r
  }, [frame])

  const leader = users[frame.values.indexOf(Math.max(...frame.values))].name
  const lastName = users[frame.values.indexOf(Math.min(...frame.values))].name

  const fmt = (v: number) => {
    const r = Math.round(v * 100) / 100
    return (r < 0 ? '-' : '') + '€' + Math.abs(r).toFixed(2)
  }
  const width = (k: number) => (Math.abs(shown[k]) / max) * 46
  const inside = (k: number) => width(k) > 24
  const barStyle = (k: number) => {
    const w = width(k)
    return { left: `${shown[k] >= 0 ? 50 : 50 - w}%`, width: `${w}%` }
  }
  const labelStyle = (k: number): React.CSSProperties => {
    const v = shown[k]
    const w = width(k)
    if (inside(k)) {
      // wide bar: keep the label inside it so it never runs off the card
      return v >= 0 ? { left: `${50 + w}%`, transform: 'translateX(-100%)', paddingRight: 6 } : { left: `${50 - w}%`, paddingLeft: 6 }
    }
    return v >= 0 ? { left: `calc(${50 + w}% + 6px)` } : { left: `calc(${50 - w}% - 6px)`, transform: 'translateX(-100%)' }
  }

  const play = () => {
    if (i >= last) setI(0)
    firstTick.current = true
    setPlaying(true)
  }
  const pause = () => setPlaying(false)
  const restart = () => {
    pause()
    setI(0)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3 pr-8">
        <div>
          <Heading size="lg">Coffee Replay</Heading>
          <Text className="text-sm hidden sm:block">Relive the whole story: who was riding high, who was drowning, and how it all swung — one coffee day at a time.</Text>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={restart}
            title="Restart"
            className="size-9 rounded-full border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
          >
            <Icon name="backward" variant="outline" className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => (playing ? pause() : play())}
            className="h-9 px-4 rounded-full bg-[var(--color-accent)] text-[var(--color-accent-foreground)] text-sm font-medium flex items-center gap-2"
          >
            <Icon name={playing ? 'pause' : 'play'} variant="outline" className="size-4" />
            <span>{playing ? 'Pause' : i >= last ? 'Replay' : 'Play'}</span>
          </button>
          <div className="inline-flex rounded-full border border-zinc-200 dark:border-zinc-700 p-0.5 text-xs">
            {[1, 2, 4].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={cx('rounded-full px-2.5 py-1 font-medium', speed === s ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'text-zinc-500')}
              >
                {s}×
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Day header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-3">
          <span className="text-xl md:text-2xl font-bold text-zinc-900 dark:text-white">{frame.date}</span>
          <span className="text-xs text-zinc-400">{`Coffee day ${i + 1} of ${frames.length}`}</span>
        </div>
        <div className="flex items-center gap-3 text-xs sm:text-sm">
          <span className="text-emerald-600 dark:text-emerald-400">👑 <span>{leader}</span></span>
          <span className="text-red-500">🥶 <span>{lastName}</span></span>
        </div>
      </div>

      {/* Race */}
      <div className="relative" style={{ height: users.length * ROW_H }}>
        <div className="absolute inset-y-0 left-1/2 w-px bg-zinc-300 dark:bg-zinc-600"></div>
        {users.map((u, k) => (
          <div
            key={u.id}
            className="absolute inset-x-0 transition-transform duration-700 ease-in-out"
            style={{ height: ROW_H, transform: `translateY(${ranks[k] * ROW_H}px)` }}
          >
            <div className={cx('absolute top-1.5 bottom-1.5 rounded', shown[k] >= 0 ? 'bg-emerald-500/80' : 'bg-red-500/80')} style={barStyle(k)}></div>
            <span className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap flex items-baseline gap-1.5" style={labelStyle(k)}>
              <span className={cx('text-sm font-semibold', inside(k) ? 'text-white' : 'text-zinc-700 dark:text-zinc-200')}>{u.name}</span>
              <span
                className={cx(
                  'text-xs font-medium',
                  inside(k) ? 'text-white/90' : shown[k] >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-600 dark:text-red-300',
                )}
              >
                {fmt(shown[k])}
              </span>
            </span>
          </div>
        ))}
      </div>

      {/* What happened */}
      <div className="text-sm text-zinc-600 dark:text-zinc-300 min-h-5">
        {frame.paid.length ? <span>☕ <span>{frame.paid.map((p) => p.name + ' paid ' + fmt(p.amount).replace('-', '')).join(' · ')}</span></span> : null}
      </div>

      {/* Timeline */}
      <input
        type="range"
        min={0}
        max={frames.length - 1}
        value={i}
        onChange={(e) => {
          pause()
          setI(parseInt(e.target.value))
        }}
        className="w-full accent-[var(--color-accent)]"
        aria-label="Timeline"
      />
    </div>
  )
}

export function CoffeeReplay({ model }: { model: Model }) {
  const data = useMemo(() => replayData(model), [model])
  const [open, setOpen] = useState(false)
  if (data.frames.length <= 1) return null
  return (
    <div className="flex">
      <Button icon="play-circle" variant="primary" onClick={() => setOpen(true)}>
        Watch the Coffee Replay
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} className="w-full max-w-3xl">
        <ReplayBody data={data} />
      </Modal>
    </div>
  )
}
