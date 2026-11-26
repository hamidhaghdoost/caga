import { useEffect, useMemo, useRef, useState } from 'react'
import { Chart } from 'chart.js'
import { useData } from '../lib/data'
import {
  attendanceHeatmap,
  coffeeChart,
  leaderboard,
  statsTotals,
  streakChart,
  swingChart,
  userBalanceCharts,
  worstPeriods,
  type SortKey,
} from '../lib/stats'
import { nf } from '../lib/format'
import { Heading, Loading, Text, cx } from '../components/ui'
import { Icon, type IconName } from '../components/icons'
import { ChartCanvas, chartColors, legendOptions, pickTicks, splitColor } from '../components/charts'
import { HeatPopover, HeatShell } from './Dashboard'

function StatCard({ title, value, sub, icon, iconClass }: { title: string; value: string | number; sub: string; icon: IconName; iconClass: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 flex items-start justify-between gap-3">
      <div className="flex flex-col gap-1">
        <Text className="text-xs sm:text-sm text-zinc-500">{title}</Text>
        <span className="text-2xl font-bold text-zinc-900 dark:text-white">{value}</span>
        <Text className="text-xs text-zinc-400">{sub}</Text>
      </div>
      <Icon name={icon} variant="outline" className={cx('size-5 shrink-0 mt-0.5', iconClass)} />
    </div>
  )
}

export default function Stats() {
  const { model, loading } = useData()
  const [sort, setSort] = useState<SortKey>('net')
  const [showArchived, setShowArchived] = useState(false)

  const totals = useMemo(() => (model ? statsTotals(model) : null), [model])
  const rows = useMemo(() => (model ? leaderboard(model, sort, showArchived) : []), [model, sort, showArchived])
  const balance = useMemo(() => (model ? userBalanceCharts(model) : null), [model])
  const swing = useMemo(() => (model ? swingChart(model) : null), [model])
  const coffee = useMemo(() => (model ? coffeeChart(model) : null), [model])
  const streak = useMemo(() => (model ? streakChart(model) : null), [model])
  const worst = useMemo(() => (model ? worstPeriods(model) : null), [model])
  const heat = useMemo(() => (model ? attendanceHeatmap(model) : null), [model])

  if (loading || !model || !totals || !balance || !swing || !coffee || !streak || !worst || !heat) return <Loading />

  const pill = (key: SortKey, minW: string) =>
    cx(
      'px-2.5 py-1 rounded-md text-xs font-medium transition-colors inline-flex items-center justify-center',
      minW,
      sort === key ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900' : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200',
    )

  const toggle = (
    <button
      onClick={() => setShowArchived((s) => !s)}
      className={cx('relative inline-flex h-5 w-9 items-center rounded-full transition-colors', showArchived ? 'bg-zinc-700 dark:bg-zinc-300' : 'bg-zinc-200 dark:bg-zinc-700')}
    >
      <span
        className={cx(
          'inline-block h-3.5 w-3.5 transform rounded-full bg-white dark:bg-zinc-900 shadow transition-transform',
          showArchived ? 'translate-x-4' : 'translate-x-1',
        )}
      ></span>
    </button>
  )

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <Heading size="xl">Collective Damage</Heading>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard title="Total Coffees" value={totals.totalCoffees} sub="cups consumed in duty" icon="fire" iconClass="text-orange-400" />
        <StatCard title="Total Sessions" value={totals.totalSessions} sub="collective addictions" icon="calendar-days" iconClass="text-blue-400" />
        <StatCard title="Total Spent" value={`€${nf(totals.totalSpent)}`} sub="sacrificed for caffeine" icon="banknotes" iconClass="text-emerald-400" />
        <StatCard title="Avg. per Session" value={`€${nf(totals.averagePerSession)}`} sub="average pain per round" icon="calculator" iconClass="text-zinc-400" />
      </div>

      {/* Leaderboard */}
      {rows.length > 0 ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex items-center justify-between gap-2">
              <Heading size="lg">Hall of Martyrs</Heading>
              <label className="flex sm:hidden items-center gap-2 cursor-pointer select-none text-xs text-zinc-500">
                <span>Archived</span>
                {toggle}
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="hidden sm:flex items-center gap-2 cursor-pointer select-none text-xs text-zinc-500">
                <span>Show archived</span>
                {toggle}
              </label>
              <div className="flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 p-1 bg-white dark:bg-zinc-900">
                <button onClick={() => setSort('net')} className={pill('net', 'min-w-16')}>Net</button>
                <button onClick={() => setSort('amount')} className={pill('amount', 'min-w-14')}>
                  <span className="sm:hidden">Total</span>
                  <span className="hidden sm:inline">Total Pain</span>
                </button>
                <button onClick={() => setSort('times')} className={pill('times', 'min-w-12')}>Times</button>
                <button onClick={() => setSort('ratio')} className={pill('ratio', 'min-w-16')}>Unlucky %</button>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden">
            <div className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-700">
              {rows.map((payer, i) => {
                const trophyColor = i === 0 ? 'text-amber-400' : i === 1 ? 'text-zinc-400' : i === 2 ? 'text-orange-600' : null
                const rowBg = i === 0 ? 'bg-amber-50 dark:bg-amber-950/30' : i % 2 === 0 ? 'bg-white dark:bg-zinc-900' : 'bg-zinc-50 dark:bg-zinc-800/50'
                const change = payer.rank_change
                return (
                  <div key={payer.user_id} className={cx('flex items-center gap-2 px-4 py-3', rowBg, payer.archived && 'opacity-40')}>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex items-center gap-1 w-8">
                        {i < 3 && !payer.archived && trophyColor ? <Icon name="trophy" variant="outline" className={cx('size-4', trophyColor)} /> : <span className="size-4"></span>}
                        <span className={cx('font-bold text-sm', trophyColor ?? 'text-zinc-400')}>{i + 1}</span>
                      </div>
                      <div className="w-7 text-xs font-semibold leading-none">
                        {change === null ? null : change > 0 ? (
                          <span className="text-emerald-500">▲{change}</span>
                        ) : change < 0 ? (
                          <span className="text-red-500">▼{Math.abs(change)}</span>
                        ) : (
                          <span className="text-zinc-300 dark:text-zinc-600">—</span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-1 flex-row items-center gap-3 min-w-0">
                      <span className="flex-1 font-medium text-zinc-800 dark:text-zinc-100 truncate">{payer.name}</span>
                      <div className="flex items-center gap-3 text-xs shrink-0">
                        {sort === 'times' ? (
                          <span className="font-semibold text-zinc-700 dark:text-zinc-300">{payer.times}× paid</span>
                        ) : sort === 'ratio' ? (
                          <span className="font-semibold text-zinc-700 dark:text-zinc-300">{payer.ratio}%</span>
                        ) : sort === 'net' ? (
                          payer.net < 0 ? (
                            <span className="font-semibold text-red-500">{nf(payer.net)}</span>
                          ) : payer.net > 0 ? (
                            <span className="font-semibold text-emerald-500">+{nf(payer.net)}</span>
                          ) : (
                            <span className="font-semibold text-zinc-400">0.00</span>
                          )
                        ) : (
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">€{nf(payer.amount)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* Personal balance charts: slide through one chart per person */}
      {balance.users.length > 0 ? (
        <>
          <PersonCarousel data={balance} />
          <hr className="border-zinc-200 dark:border-zinc-700" />
        </>
      ) : null}

      {/* All charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6">
        <div className="flex flex-col gap-3">
          <Heading size="lg">Ups &amp; Downs</Heading>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 md:p-4">
            <div className="relative h-56 md:h-72">
              <ChartCanvas create={(c) => swingCreate(c, swing)} />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <Heading size="lg">Net Coffee Balance</Heading>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 md:p-4">
            <div className="relative h-56 md:h-72">
              <ChartCanvas create={(c) => netCreate(c, coffee)} />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <Heading size="lg">Free Ride Streak</Heading>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 md:p-4">
            <div className="relative h-56 md:h-72">
              <ChartCanvas create={(c) => streakCreate(c, streak)} />
            </div>
          </div>
        </div>

        <PeriodSpending data={worst} />
      </div>

      <AttendanceHeatmap heat={heat} />
    </div>
  )
}

// ───────────────────────────────────────────────────────────── bar charts ──

function swingCreate(canvas: HTMLCanvasElement, data: ReturnType<typeof swingChart>) {
  const { text: textColor, grid: gridColor } = chartColors()
  return new Chart(canvas, {
    type: 'bar',
    data: {
      labels: data.labels,
      datasets: [
        { label: 'Biggest Rise', data: data.rises, backgroundColor: 'rgba(16, 185, 129, 0.8)', borderRadius: 4 },
        { label: 'Biggest Fall', data: data.falls, backgroundColor: 'rgba(239, 68, 68, 0.8)', borderRadius: 4 },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: legendOptions(textColor),
        tooltip: {
          callbacks: {
            label: (ctx: any) => ` ${ctx.dataset.label}: ` + (ctx.parsed.y < 0 ? '-' : '') + '€' + Math.abs(ctx.parsed.y).toFixed(2),
            afterLabel: (ctx: any) => {
              const info = (ctx.datasetIndex === 0 ? data.riseInfo : data.fallInfo)[ctx.dataIndex]
              if (!info) return ''
              const fmt = (p: { v: number; d: string | null }) => (p.v < 0 ? '-' : '') + '€' + Math.abs(p.v).toFixed(2) + (p.d ? ' (' + p.d + ')' : ' (start)')
              return [' From: ' + fmt(info.from), ' To: ' + fmt(info.to)]
            },
          },
        },
      },
      scales: {
        x: { ticks: { color: textColor, font: { size: 10 }, maxRotation: 45, minRotation: 30 }, grid: { color: gridColor } },
        y: { ticks: { color: textColor, font: { size: 10 }, callback: (v: any) => '€' + v }, grid: { color: gridColor } },
      },
    },
  } as any)
}

function netCreate(canvas: HTMLCanvasElement, data: ReturnType<typeof coffeeChart>) {
  const { text: textColor, grid: gridColor } = chartColors()
  return new Chart(canvas, {
    type: 'bar',
    data: {
      labels: data.labels,
      datasets: [
        {
          label: 'Net Balance (€)',
          data: data.net_eur,
          backgroundColor: data.net_eur.map((v) => (v >= 0 ? 'rgba(16, 185, 129, 0.8)' : 'rgba(239, 68, 68, 0.8)')),
          borderRadius: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: legendOptions(textColor), tooltip: { callbacks: { label: (ctx: any) => '€' + ctx.parsed.y.toFixed(2) } } },
      scales: {
        x: { ticks: { color: textColor, font: { size: 10 }, maxRotation: 45, minRotation: 30 }, grid: { color: gridColor } },
        y: { ticks: { color: textColor, font: { size: 10 }, callback: (v: any) => '€' + v }, grid: { color: gridColor } },
      },
    },
  } as any)
}

function streakCreate(canvas: HTMLCanvasElement, data: ReturnType<typeof streakChart>) {
  const { text: textColor, grid: gridColor } = chartColors()
  return new Chart(canvas, {
    type: 'bar',
    data: {
      labels: data.labels,
      datasets: [
        { label: 'Max', data: data.max, backgroundColor: 'rgba(59, 130, 246, 0.85)', borderRadius: 4 },
        { label: 'Current', data: data.current, backgroundColor: 'rgba(147, 197, 253, 0.6)', borderRadius: 4 },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: legendOptions(textColor) },
      scales: {
        x: { ticks: { color: textColor, font: { size: 10 }, maxRotation: 45, minRotation: 30 }, grid: { color: gridColor } },
        y: { ticks: { color: textColor, stepSize: 1, font: { size: 10 } }, grid: { color: gridColor }, beginAtZero: true },
      },
    },
  } as any)
}

function PeriodSpending({ data }: { data: ReturnType<typeof worstPeriods> }) {
  const [period, setPeriod] = useState<'week' | 'month'>('month')
  const chartRef = useRef<Chart | null>(null)

  const datasets = (p: 'week' | 'month') =>
    p === 'month'
      ? [
          { label: 'Worst Month', data: data.worstMonths, periods: data.worstMonthLabels, backgroundColor: 'rgba(239, 68, 68, 0.85)', borderRadius: 4 },
          { label: 'This Month', data: data.currentMonths, backgroundColor: 'rgba(239, 68, 68, 0.35)', borderRadius: 4 },
        ]
      : [
          { label: 'Worst Week', data: data.worstWeeks, periods: data.worstWeekLabels, backgroundColor: 'rgba(251, 146, 60, 0.8)', borderRadius: 4 },
          { label: 'This Week', data: data.currentWeeks, backgroundColor: 'rgba(251, 146, 60, 0.35)', borderRadius: 4 },
        ]

  const change = (p: 'week' | 'month') => {
    setPeriod(p)
    const chart = chartRef.current
    if (!chart) return
    chart.data.datasets = datasets(p) as any
    chart.update()
  }

  const create = (canvas: HTMLCanvasElement) => {
    const { text: textColor, grid: gridColor } = chartColors()
    return new Chart(canvas, {
      type: 'bar',
      data: { labels: data.labels, datasets: datasets('month') as any },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: legendOptions(textColor),
          tooltip: {
            callbacks: {
              label: (ctx: any) => {
                const amount = '€' + ctx.parsed.y.toFixed(2)
                const periods = ctx.dataset.periods
                const label = periods ? periods[ctx.dataIndex] : null
                return label ? ` ${amount} (${label})` : ` ${amount}`
              },
            },
          },
        },
        scales: {
          x: { ticks: { color: textColor, font: { size: 10 }, maxRotation: 45, minRotation: 30 }, grid: { color: gridColor } },
          y: { ticks: { color: textColor, font: { size: 10 }, callback: (v: any) => '€' + v }, grid: { color: gridColor }, beginAtZero: true },
        },
      },
    } as any)
  }

  const btn = (active: boolean) => cx('rounded-md px-3 py-1 font-medium', active ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'text-zinc-500')

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <Heading size="lg">Period Spending</Heading>
        <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-700 p-0.5 text-xs">
          <button type="button" onClick={() => change('week')} className={btn(period === 'week')}>Week</button>
          <button type="button" onClick={() => change('month')} className={btn(period === 'month')}>Month</button>
        </div>
      </div>
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 md:p-4">
        <div className="relative h-56 md:h-72">
          <ChartCanvas create={create} chartRef={chartRef} />
        </div>
      </div>
    </div>
  )
}

// ──────────────────────────────────────────── person-by-person carousel ──

function PersonCarousel({ data }: { data: ReturnType<typeof userBalanceCharts> }) {
  const { labels, users } = data
  const trackRef = useRef<HTMLDivElement>(null)
  const pillsRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const [visible, setVisible] = useState(1)
  const [progress, setProgress] = useState(0)
  const [playing, setPlaying] = useState(true)

  // mutable state shared with the interval / handlers
  const s = useRef({ paused: false, playing: true, holding: false, cooldown: false, progress: 0, active: 0, stops: 1, touch: null as null | { x: number; start: boolean; end: boolean } })
  const autoMs = 5000
  const stops = Math.max(1, users.length - visible + 1)
  s.current.stops = stops
  s.current.playing = playing

  const yMin = useMemo(() => Math.min(...users.map((u) => Math.min(...u.net))), [users])
  const yMax = useMemo(() => Math.max(...users.map((u) => Math.max(...u.net))), [users])

  const card = () => trackRef.current?.querySelector(':scope > div') as HTMLElement | null
  const cardWidth = () => (card()?.offsetWidth ?? 0) + 16
  const atEnd = () => {
    const t = trackRef.current!
    return t.scrollLeft + t.clientWidth >= t.scrollWidth - 2
  }
  const atStart = () => trackRef.current!.scrollLeft <= 2
  const goTo = (i: number) => trackRef.current?.scrollTo({ left: i * cardWidth(), behavior: 'smooth' })
  const setProg = (v: number) => {
    s.current.progress = v
    setProgress(v)
  }
  const measure = () => {
    if (!card()) return
    setVisible(Math.max(1, Math.round(trackRef.current!.clientWidth / cardWidth())))
  }
  const step = (dir: number) => {
    setProg(0)
    goTo((s.current.active + dir + s.current.stops) % s.current.stops)
  }
  const autoNext = () => goTo(atEnd() ? 0 : s.current.active + 1)
  const wrap = (dir: number) => {
    if (s.current.cooldown) return
    if (dir < 0 && atStart()) goTo(s.current.stops - 1)
    else if (dir > 0 && atEnd()) goTo(0)
    else return
    s.current.cooldown = true
    setTimeout(() => (s.current.cooldown = false), 900)
  }
  const resumeLater = () => setTimeout(() => (s.current.paused = false), 6000)

  const onScroll = () => {
    const t = trackRef.current!
    const i = atEnd() ? s.current.stops - 1 : Math.min(Math.round(t.scrollLeft / cardWidth()), s.current.stops - 1)
    if (i !== s.current.active) {
      s.current.active = i
      setActive(i)
      setProg(0)
      s.current.holding = false
    }
  }

  useEffect(() => {
    requestAnimationFrame(measure)
    const onResize = () => measure()
    window.addEventListener('resize', onResize)
    const timer = setInterval(() => {
      const st = s.current
      if (!st.playing || st.paused || st.holding) return
      let p = st.progress + (100 * 50) / autoMs
      if (p >= 100) {
        // keep the bar full while the slide scrolls; onScroll resets it once the next card is current
        p = 100
        st.holding = true
        autoNext()
        setTimeout(() => {
          if (st.holding) {
            st.holding = false
            setProg(0)
          }
        }, 1500)
      }
      setProg(p)
    }, 50)
    return () => {
      window.removeEventListener('resize', onResize)
      clearInterval(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // keep the active pill in view, scrolling the pill row forward/back with the slides
  useEffect(() => {
    const row = pillsRef.current
    const pill = row?.querySelectorAll(':scope > button')[active] as HTMLElement | undefined
    if (!row || !pill) return
    row.scrollTo({ left: pill.offsetLeft - (row.clientWidth - pill.offsetWidth) / 2, behavior: 'smooth' })
  }, [active])

  const fmt = (v: number) => (v < 0 ? '-' : '') + '€' + Math.abs(v).toFixed(2)

  const draw = (canvas: HTMLCanvasElement, u: (typeof users)[number]) => {
    const { text: textColor, grid: gridColor } = chartColors()
    const GREEN = '#10b981'
    const RED = '#ef4444'

    // shaded bands for this person's best rise (green) and worst fall (red)
    const bands = {
      id: 'bands',
      beforeDatasetsDraw(chart: Chart) {
        const { ctx, chartArea, scales } = chart
        const paint = (r: { from: number; to: number } | null, color: string) => {
          if (!r) return
          const x1 = scales.x.getPixelForValue(r.from)
          const x2 = scales.x.getPixelForValue(r.to)
          ctx.save()
          ctx.fillStyle = color
          ctx.fillRect(x1, chartArea.top, Math.max(x2 - x1, 2), chartArea.bottom - chartArea.top)
          ctx.restore()
        }
        paint(u.rise, 'rgba(16, 185, 129, 0.22)')
        paint(u.fall, 'rgba(239, 68, 68, 0.22)')
      },
    }

    return new Chart(canvas, {
      type: 'line',
      plugins: [bands],
      data: {
        labels,
        datasets: [
          {
            label: 'Net Balance (€)',
            data: u.net,
            // green while the balance is above zero, red below it
            borderColor: splitColor(GREEN, RED),
            fill: false,
            tension: 0.2,
            borderWidth: 2,
            pointRadius: 0,
            pointHoverRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        events: [],
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: {
          // only the start of each year (1 Jan)
          x: {
            ticks: {
              color: textColor,
              font: { size: 10 },
              autoSkip: false,
              maxRotation: 0,
              callback(this: any, value: any) {
                return this.getLabelForValue(value).slice(-4)
              },
            },
            grid: { color: gridColor },
            afterBuildTicks(scale: any) {
              scale.ticks = labels
                .map((_, i) => i)
                .filter((i) => labels[i].startsWith('01 Jan'))
                .map((value) => ({ value }))
            },
          },
          // label the balances at the start/end of the best rise and worst fall, plus 0 and the shared max/min when there is room
          y: {
            min: yMin,
            max: yMax,
            ticks: { font: { size: 10 }, callback: (v: any) => '€' + +Number(v).toFixed(2), color: textColor },
            grid: { color: gridColor },
            afterBuildTicks(scale: any) {
              const vals: (number | undefined)[] = [0]
              if (u.rise) vals.push(u.net[u.rise.to], u.net[u.rise.from])
              if (u.fall) vals.push(u.net[u.fall.from], u.net[u.fall.to])
              vals.push(yMax, yMin)
              scale.ticks = pickTicks(yMin, yMax, vals)
            },
          },
        },
      },
    } as any)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <Heading size="lg">Ups &amp; Downs, Person by Person</Heading>
      </div>

      <div
        ref={trackRef}
        onScroll={onScroll}
        onMouseEnter={() => (s.current.paused = true)}
        onMouseLeave={() => (s.current.paused = false)}
        onTouchStart={(e) => {
          s.current.paused = true
          s.current.touch = { x: e.touches[0].clientX, start: atStart(), end: atEnd() }
        }}
        onTouchEnd={(e) => {
          const t = s.current.touch
          if (t) {
            const dx = e.changedTouches[0].clientX - t.x
            if (t.start && dx > 50) wrap(-1)
            else if (t.end && dx < -50) wrap(1)
          }
          s.current.touch = null
          resumeLater()
        }}
        onWheel={(e) => {
          if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 20) wrap(e.deltaX)
        }}
        className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {users.map((u) => (
          <div
            key={u.name}
            className="snap-start shrink-0 w-full min-w-0 max-w-full lg:w-[calc((100%-2rem)/3)] flex flex-col gap-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 md:p-4"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-zinc-900 dark:text-white">{u.name}</span>
              <span className={cx('text-sm font-medium', u.now >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500')}>{fmt(u.now)}</span>
            </div>
            <div className="relative h-48 md:h-56 min-w-0 w-full">
              <ChartCanvas create={(c) => draw(c, u)} />
            </div>
          </div>
        ))}
      </div>

      {/* controls + story-style progress (one stop per scroll position, labelled by its first person) */}
      <div className="flex items-center gap-2 lg:justify-center">
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Previous"
          className="size-7 shrink-0 rounded-full border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
        >
          <Icon name="chevron-left" variant="outline" className="size-4" />
        </button>

        <div ref={pillsRef} className="relative flex min-w-0 flex-1 items-center gap-1 overflow-x-auto lg:flex-initial lg:max-w-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {Array.from({ length: stops }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                goTo(i)
                setProg(0)
              }}
              aria-label={users[i].name}
              className="relative h-6 shrink-0 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
            >
              <span className="absolute inset-y-0 left-0 bg-zinc-300 dark:bg-zinc-600" style={{ width: `${i < active ? 100 : i === active ? progress : 0}%` }}></span>
              <span
                className={cx(
                  'relative block whitespace-nowrap px-3 text-[11px] leading-6 text-zinc-600 dark:text-zinc-300',
                  i === active ? 'font-bold text-zinc-900 dark:text-white' : 'font-medium',
                )}
              >
                {users[i].name}
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Next"
          className="size-7 shrink-0 rounded-full border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
        >
          <Icon name="chevron-right" variant="outline" className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? 'Pause' : 'Play'}
          className="size-7 shrink-0 rounded-full bg-[var(--color-accent)] text-[var(--color-accent-foreground)] flex items-center justify-center"
        >
          <Icon name={playing ? 'pause' : 'play'} variant="outline" className="size-4" />
        </button>
      </div>
    </div>
  )
}

// ──────────────────────────────────────────────────── attendance heatmap ──

const levels = [
  'bg-white border border-zinc-200 dark:bg-white/10 dark:border-transparent',
  'bg-emerald-100 dark:bg-emerald-950',
  'bg-emerald-300 dark:bg-emerald-800',
  'bg-emerald-400 dark:bg-emerald-600',
  'bg-emerald-500 dark:bg-emerald-500',
  'bg-emerald-700 dark:bg-emerald-300',
]

function AttendanceHeatmap({ heat }: { heat: ReturnType<typeof attendanceHeatmap> }) {
  const [pop, setPop] = useState<{ x: number; y: number; date: string; text: string } | null>(null)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!pop) return
    const close = () => setPop(null)
    const onDown = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) close()
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', close, { passive: true })
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', close)
    }
  }, [pop])

  return (
    <div ref={root} className="relative flex min-w-0 max-w-full flex-col gap-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 md:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-zinc-900 dark:text-white">Attendance Heatmap</span>
      </div>

      <HeatShell heatMonths={heat.months} onScroll={() => setPop(null)}>
        <div className="grid grid-flow-col grid-rows-7 auto-cols-[12px] gap-[3px]">
          {heat.weeks.map((week, wi) =>
            week.map((cell, ci) =>
              cell ? (
                <span
                  key={`${wi}-${ci}`}
                  className={cx('size-3 cursor-pointer rounded-[3px]', levels[cell.level])}
                  onClick={(e) => {
                    const r = e.currentTarget.getBoundingClientRect()
                    const n = cell.count
                    setPop({
                      x: Math.min(Math.max(r.left + r.width / 2, 100), window.innerWidth - 100),
                      y: r.top - 8,
                      date: cell.date,
                      text: n === 0 ? 'Nobody joined' : n + (n === 1 ? ' player' : ' players'),
                    })
                  }}
                />
              ) : (
                <span key={`${wi}-${ci}`} className="size-3"></span>
              ),
            ),
          )}
        </div>
      </HeatShell>

      {pop ? <HeatPopover pop={pop} onClose={() => setPop(null)} /> : null}

      {heat.busiest ? (
        <p className="text-center text-xs text-zinc-500 dark:text-zinc-400">
          Busiest month: <span className="font-medium text-zinc-700 dark:text-zinc-200">{heat.busiest.label}</span> · {heat.busiest.joins} joins
        </p>
      ) : null}
    </div>
  )
}
