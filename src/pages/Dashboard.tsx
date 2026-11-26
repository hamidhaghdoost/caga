import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Chart } from 'chart.js'
import { format } from 'date-fns'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { dashboard, type HeatStatus } from '../lib/stats'
import { d, nf } from '../lib/format'
import { Badge, Heading, Loading, Modal, Text, cx } from '../components/ui'
import { Icon, type IconName } from '../components/icons'
import { ChartCanvas, chartColors, legendOptions, pickTicks, splitColor } from '../components/charts'

function StatCard({
  title,
  value,
  sub,
  icon,
  iconClass,
  valueClass = 'text-zinc-900 dark:text-white',
  children,
  grow,
}: {
  title: string
  value: ReactNode
  sub?: ReactNode
  icon: IconName
  iconClass: string
  valueClass?: string
  children?: ReactNode
  grow?: boolean
}) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 flex items-start justify-between gap-3">
      <div className={cx('flex flex-col gap-1', grow && 'flex-1')}>
        <Text className="text-xs sm:text-sm text-zinc-500">{title}</Text>
        <span className={cx('text-2xl font-bold', valueClass)}>{value}</span>
        {sub !== undefined ? <Text className="text-xs text-zinc-400">{sub}</Text> : null}
        {children}
      </div>
      <Icon name={icon} variant="outline" className={cx('size-5 shrink-0 mt-0.5', iconClass)} />
    </div>
  )
}

export default function Dashboard() {
  const { model, loading } = useData()
  const { profile } = useAuth()
  const [luckyOpen, setLuckyOpen] = useState(false)
  const data = useMemo(() => (model && profile ? dashboard(model, profile.id) : null), [model, profile])

  if (loading || !model || !profile || !data) return <Loading />

  const net = data.netBalance
  const ratio = data.payRatio
  const ratioText =
    ratio >= 50 ? "funding a stranger's habit" : ratio >= 40 ? 'the draw has a vendetta' : ratio >= 33 ? 'above average — wallet noted' : ratio >= 25 ? 'around average' : ratio >= 18 ? 'quietly lucky' : 'suspiciously free'
  const luckyDay = data.lucky.days.find((x) => x.name === data.lucky.lucky)

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <Heading size="xl">My Damage Report</Heading>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard title="Total Paid" value={`€${nf(data.totalPaid)}`} sub={`avg. €${nf(data.averagePerPay)} per pay`} icon="banknotes" iconClass="text-emerald-400" />
        <StatCard title="Sessions Joined" value={data.sessionsJoined} sub="times I showed up thirsty" icon="users" iconClass="text-blue-400" />
        <StatCard
          title="Net Balance"
          value={`${net >= 0 ? '+' : ''}€${nf(net)}`}
          valueClass={net < 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}
          sub={net < 0 ? 'overpaid — true martyr' : net > 0 ? 'riding for free' : 'perfectly balanced'}
          icon="arrows-right-left"
          iconClass={net < 0 ? 'text-red-400' : 'text-emerald-400'}
        />
        <StatCard title="Free Ride Streak" value={data.streaks.current} sub={`current · best: ${data.streaks.longest}`} icon="fire" iconClass="text-amber-400" />
        <StatCard title="Pay Ratio" value={`${ratio}%`} sub={ratioText} icon="chart-pie" iconClass="text-zinc-400" grow>
          <div className="w-full bg-zinc-200 dark:bg-zinc-700 rounded-full h-1.5 mt-1">
            <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${Math.min(ratio, 100)}%` }}></div>
          </div>
        </StatCard>

        {/* Lucky weekday (click for the breakdown) */}
        {luckyDay ? (
          <>
            <button
              type="button"
              onClick={() => setLuckyOpen(true)}
              className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 flex items-start justify-between gap-3 text-left transition-colors hover:border-zinc-300 dark:hover:border-zinc-600 cursor-pointer"
            >
              <div className="flex flex-col gap-1">
                <Text className="text-xs sm:text-sm text-zinc-500">Lucky Day</Text>
                <span className="text-2xl font-bold text-zinc-900 dark:text-white">{luckyDay.name}</span>
                <Text className="text-xs text-zinc-400">You pay only {luckyDay.pct}% of the time</Text>
              </div>
              <span className="text-lg leading-none shrink-0 mt-0.5">🍀</span>
            </button>

            <Modal open={luckyOpen} onClose={() => setLuckyOpen(false)} className="w-full max-w-md">
              <div className="flex flex-col gap-5">
                <div>
                  <Heading size="lg">Your pay rate by weekday</Heading>
                  <Text className="mt-1">Of the coffees you joined on each day, how often you ended up paying. Weekends excluded.</Text>
                </div>
                <div className="flex flex-col gap-3">
                  {data.lucky.days.map((day) => {
                    const isLucky = day.name === data.lucky.lucky
                    const bar = day.pct === null ? 'bg-zinc-300' : day.pct >= 40 ? 'bg-red-500' : day.pct >= 25 ? 'bg-orange-400' : 'bg-emerald-500'
                    return (
                      <div key={day.name} className="flex flex-col gap-1">
                        <div className="flex items-baseline justify-between gap-2 text-sm">
                          <span className="font-medium text-zinc-900 dark:text-white">
                            {day.name} {isLucky ? '🍀' : null}
                          </span>
                          <span className="text-zinc-500 dark:text-zinc-400">
                            {day.pct === null ? (
                              'never joined'
                            ) : (
                              <>
                                <strong className="text-zinc-800 dark:text-zinc-100">{day.pct}%</strong> · {day.paid}/{day.joined}
                                {!day.enough ? <span className="text-xs"> (few samples)</span> : null}
                              </>
                            )}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                          <div className={cx('h-2 rounded-full', bar)} style={{ width: `${day.pct ?? 0}%` }}></div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </Modal>
          </>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {data.cumulative.net.length > 0 ? <RunningTotal data={data.cumulative} /> : null}
        <SpendChart months={data.monthly} weeks={data.weekly} />
      </div>

      <Heatmap heat={data.heatmap} />

      {data.recent.length > 0 ? (
        <div className="flex flex-col gap-3">
          <Heading size="lg">Recent Activity</Heading>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden">
            <div className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-700">
              {data.recent.map((s) => {
                const pays = model.paymentsBySession.get(s.id) ?? []
                const mine = pays.find((p) => p.user_id === profile.id)
                return (
                  <div key={s.id} className="flex items-center justify-between px-4 py-3 bg-white dark:bg-zinc-900 gap-3">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="font-medium text-zinc-800 dark:text-zinc-100 truncate">{model.barById.get(s.bar_id)?.name}</span>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs sm:text-sm text-zinc-500">
                        <span>{format(d(s.date), 'MMM d, yyyy')}</span>
                        <div className="flex items-center gap-1">
                          <Icon name="users" variant="micro" className="size-3.5" />
                          <span>{(model.attendeesBySession.get(s.id) ?? []).length}</span>
                        </div>
                      </div>
                    </div>
                    {mine ? (
                      <Badge color="red" size="sm" className="shrink-0">
                        Lost €{nf(model.amount(mine))}
                      </Badge>
                    ) : (
                      <Badge color="green" size="sm" className="shrink-0">
                        Free ride
                      </Badge>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

// ───────────────────────────────────────────── running total / net balance ──

type Cum = ReturnType<typeof dashboard>['cumulative']

function RunningTotal({ data: dd }: { data: Cum }) {
  const [mode, setMode] = useState<'net' | 'paid'>('net')
  const chartRef = useRef<Chart | null>(null)
  const modeRef = useRef<'net' | 'paid'>('net')

  const fmt = (v: number) => (v < 0 ? '-' : '') + '€' + Math.abs(v).toFixed(2)
  const range = (net: boolean) => {
    const v = net ? dd.net : dd.paid
    return net ? { min: Math.min(0, ...v), max: Math.max(0, ...v) } : { min: 0, max: Math.max(...v) }
  }
  const current = mode === 'net' ? dd.net[dd.net.length - 1] : dd.paid[dd.paid.length - 1]

  const setModeBoth = (m: 'net' | 'paid') => {
    setMode(m)
    modeRef.current = m
    const chart = chartRef.current
    if (!chart) return
    const net = m === 'net'
    const ds = chart.data.datasets[0] as any
    ds.label = net ? 'Net Balance (€)' : 'Total Spent (€)'
    ds.data = net ? dd.net : dd.paid
    // Spent tab: stepped line (it only moves when I pay) over calendar-coloured day backgrounds
    ds.stepped = net ? false : 'before'
    ds.tension = net ? 0.2 : 0
    const r = range(net)
    const y = (chart.options.scales as any).y
    y.min = r.min
    y.max = r.max
    chart.update()
  }

  const create = (canvas: HTMLCanvasElement) => {
    const GREEN = '#10b981'
    const RED = '#ef4444'
    const BLUE = 'rgb(59, 130, 246)'
    const { text: textColor, grid: gridColor } = chartColors()
    const markColors: Record<string, string> = {
      paid_alone: 'rgba(239, 68, 68, 0.28)',
      paid_with: 'rgba(251, 146, 60, 0.28)',
      joined: 'rgba(16, 185, 129, 0.24)',
    }

    // background shading: Net = best rise / worst fall, Spent = calendar colour of each coffee day
    const bands = {
      id: 'bands',
      beforeDatasetsDraw(chart: Chart) {
        const { ctx, chartArea, scales } = chart
        const x = scales.x
        const rect = (from: number, to: number, color: string) => {
          const x1 = x.getPixelForValue(from)
          const x2 = x.getPixelForValue(to)
          ctx.save()
          ctx.fillStyle = color
          ctx.fillRect(x1, chartArea.top, Math.max(x2 - x1, 2), chartArea.bottom - chartArea.top)
          ctx.restore()
        }
        if (modeRef.current === 'net') {
          if (dd.rise) rect(dd.rise.from, dd.rise.to, 'rgba(16, 185, 129, 0.22)')
          if (dd.fall) rect(dd.fall.from, dd.fall.to, 'rgba(239, 68, 68, 0.22)')
          return
        }
        // each day's colour runs from that day to the next one; days I wasn't there stay unshaded
        const n = dd.marks.length
        let i = 0
        while (i < n) {
          const mk = dd.marks[i]
          if (!mk) {
            i++
            continue
          }
          let j = i
          while (j + 1 < n && dd.marks[j + 1] === mk) j++
          rect(i, Math.min(j + 1, n - 1), markColors[mk])
          i = j + 1
        }
      },
    }

    const r0 = range(true)
    return new Chart(canvas, {
      type: 'line',
      plugins: [bands],
      data: {
        labels: dd.labels,
        datasets: [
          {
            label: 'Net Balance (€)',
            data: dd.net,
            // Net: green while the balance is above zero, red below. Spent: plain blue.
            borderColor: splitColor(GREEN, RED, () => (modeRef.current !== 'net' ? BLUE : null)),
            backgroundColor: 'rgba(59, 130, 246, 0.12)',
            fill: false,
            tension: 0.2,
            borderWidth: 2,
            pointRadius: 0,
            pointHoverRadius: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (ctx: any) => ' ' + fmt(ctx.parsed.y) } },
        },
        scales: {
          // only the first day of each new year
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
              const yr = (i: number) => dd.labels[i].slice(-4)
              scale.ticks = dd.labels
                .map((_, i) => i)
                .filter((i) => i > 0 && yr(i) !== yr(i - 1))
                .map((value) => ({ value }))
            },
          },
          // 0, plus (Net) the balances at the start/end of the best rise and worst fall, and the extremes
          y: {
            min: r0.min,
            max: r0.max,
            ticks: { font: { size: 10 }, callback: (v: any) => '€' + +Number(v).toFixed(2), color: textColor },
            grid: { color: gridColor },
            afterBuildTicks(scale: any) {
              const net = modeRef.current === 'net'
              const vals: (number | undefined)[] = [0]
              if (net) {
                if (dd.rise) vals.push(dd.net[dd.rise.to], dd.net[dd.rise.from])
                if (dd.fall) vals.push(dd.net[dd.fall.from], dd.net[dd.fall.to])
              }
              vals.push(scale.max, scale.min)
              scale.ticks = pickTicks(scale.min, scale.max, vals)
            },
          },
        },
      },
    } as any)
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 md:p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="font-semibold text-zinc-900 dark:text-white">Running Total</span>
          <span
            className={cx(
              'text-sm font-medium',
              mode === 'net' ? (current >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500') : 'text-zinc-600 dark:text-zinc-300',
            )}
          >
            {fmt(current)}
          </span>
        </div>
        <div className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-700 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setModeBoth('net')}
            className={cx('rounded-md px-3 py-1 font-medium', mode === 'net' ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'text-zinc-500')}
          >
            Net
          </button>
          <button
            type="button"
            onClick={() => setModeBoth('paid')}
            className={cx('rounded-md px-3 py-1 font-medium', mode === 'paid' ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'text-zinc-500')}
          >
            Spent
          </button>
        </div>
      </div>
      <div className="relative flex-1 min-h-48 md:min-h-72">
        <ChartCanvas create={create} chartRef={chartRef} />
      </div>
      {mode === 'paid' ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
          <div className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-red-500 shrink-0"></span> You paid alone</div>
          <div className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-orange-400 shrink-0"></span> You paid with others</div>
          <div className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-emerald-500 shrink-0"></span> You joined, didn't pay</div>
          <div className="flex items-center gap-1.5"><span className="size-2.5 rounded-full border border-zinc-300 dark:border-zinc-600 shrink-0"></span> You weren't there</div>
        </div>
      ) : null}
    </div>
  )
}

// ───────────────────────────────────────────────── monthly / weekly spend ──

function SpendChart({ months, weeks }: { months: { labels: string[]; data: number[] }; weeks: { labels: string[]; data: number[] } }) {
  const [mode, setMode] = useState<'months' | 'weeks'>('months')
  const chartRef = useRef<Chart | null>(null)

  const create = (canvas: HTMLCanvasElement) => {
    const { text: textColor, grid: gridColor } = chartColors()
    return new Chart(canvas, {
      type: 'bar',
      data: {
        labels: months.labels,
        datasets: [{ label: 'Amount Paid (€)', data: months.data, backgroundColor: 'rgba(59, 130, 246, 0.8)', borderRadius: 4 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: legendOptions(textColor),
          tooltip: { callbacks: { label: (ctx: any) => '€' + ctx.parsed.y.toFixed(2) } },
        },
        scales: {
          x: { ticks: { color: textColor, font: { size: 10 } }, grid: { color: gridColor } },
          y: { ticks: { color: textColor, font: { size: 10 }, callback: (v: any) => '€' + v }, grid: { color: gridColor }, beginAtZero: true },
        },
      },
    } as any)
  }

  const change = (m: 'months' | 'weeks') => {
    setMode(m)
    const chart = chartRef.current
    if (!chart) return
    const data = m === 'weeks' ? weeks : months
    const isWeeks = m === 'weeks'
    chart.data.labels = data.labels
    chart.data.datasets[0].data = data.data
    const sc = chart.options.scales as any
    // too many weeks for readable labels: hide them (tooltip still shows the week)
    sc.x.ticks.display = !isWeeks
    // no background grid in the weeks view
    sc.x.grid.display = !isWeeks
    sc.y.grid.display = !isWeeks
    chart.update()
  }

  const tab = (active: boolean) =>
    cx(
      'px-2.5 py-1 rounded-md text-xs font-medium transition-colors',
      active ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900' : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200',
    )

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Heading size="lg">My Spend</Heading>
        <div className="flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 p-1 bg-white dark:bg-zinc-900">
          <button onClick={() => change('months')} className={tab(mode === 'months')}>Months</button>
          <button onClick={() => change('weeks')} className={tab(mode === 'weeks')}>Weeks</button>
        </div>
      </div>
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 md:p-4">
        <div className="relative h-48 md:h-96">
          <ChartCanvas create={create} chartRef={chartRef} />
        </div>
      </div>
    </div>
  )
}

// ───────────────────────────────────────────────────────────── heatmap ──

const cellBg: Record<HeatStatus, string> = {
  paid_alone: 'bg-red-500',
  paid_with: 'bg-orange-400',
  joined: 'bg-emerald-500',
  absent: 'bg-zinc-400 dark:bg-zinc-500',
  none: 'bg-white border border-zinc-200 dark:bg-white/10 dark:border-transparent',
}
const cellLabel: Record<HeatStatus, string> = {
  paid_alone: 'You paid alone',
  paid_with: 'You paid with others',
  joined: "You joined, didn't pay",
  absent: "You weren't there",
  none: 'Nobody played',
}

export function HeatShell({ heatMonths, children, onScroll }: { heatMonths: (string | null)[]; children: ReactNode; onScroll?: () => void }) {
  return (
    <div
      ref={(el) => {
        if (el && !el.dataset.scrolled) {
          el.dataset.scrolled = '1'
          requestAnimationFrame(() => (el.scrollLeft = el.scrollWidth))
        }
      }}
      onScroll={onScroll}
      className="min-w-0 max-w-full overflow-x-auto pb-1"
    >
      <div className="mx-auto flex w-max gap-2">
        {/* weekday labels */}
        <div className="flex flex-col gap-[3px] pt-[17px] text-[10px] leading-3 text-zinc-400">
          {['Mon', '', 'Wed', '', 'Fri', '', ''].map((day, i) => (
            <span key={i} className="h-3">{day}</span>
          ))}
        </div>
        <div className="flex flex-col gap-[5px]">
          {/* month labels */}
          <div className="grid grid-flow-col auto-cols-[12px] gap-[3px] h-3 text-[10px] leading-3 text-zinc-400">
            {heatMonths.map((m, i) => (
              <span key={i} className="whitespace-nowrap">{m}</span>
            ))}
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}

function Heatmap({ heat }: { heat: ReturnType<typeof dashboard>['heatmap'] }) {
  return (
    <div className="flex min-w-0 max-w-full flex-col gap-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 md:p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="font-semibold text-zinc-900 dark:text-white">Coffee Heatmap</span>
      </div>
      <HeatShell heatMonths={heat.months}>
        {/* the grid: one column per week, 7 rows */}
        <div className="grid grid-flow-col grid-rows-7 auto-cols-[12px] gap-[3px]">
          {heat.weeks.map((week, wi) =>
            week.map((cell, ci) =>
              cell ? (
                <span key={`${wi}-${ci}`} className={cx('size-3 rounded-[3px]', cellBg[cell.status])} title={`${cell.date} · ${cellLabel[cell.status]}`} />
              ) : (
                <span key={`${wi}-${ci}`} className="size-3"></span>
              ),
            ),
          )}
        </div>
      </HeatShell>
    </div>
  )
}

export function HeatPopover({ pop, onClose }: { pop: { x: number; y: number; date: string; text: string }; onClose: () => void }) {
  return (
    <div
      className="fixed z-50 -translate-x-1/2 -translate-y-full min-w-40 whitespace-nowrap rounded-lg border border-zinc-200 dark:border-zinc-600 bg-white dark:bg-zinc-800 pl-4 pr-8 py-2 text-center shadow-lg"
      style={{ left: pop.x, top: pop.y }}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-700 dark:hover:text-zinc-200"
      >
        <Icon name="x-mark" variant="micro" className="size-3.5" />
      </button>
      <div className="text-[11px] text-zinc-500 dark:text-zinc-400">{pop.date}</div>
      <div className="text-sm font-semibold text-zinc-900 dark:text-white">{pop.text}</div>
    </div>
  )
}
