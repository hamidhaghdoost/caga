import { useEffect, useRef, type MutableRefObject } from 'react'
import { Chart, registerables } from 'chart.js'

Chart.register(...registerables)

export const isDark = () => document.documentElement.classList.contains('dark')
export const chartColors = () => ({
  text: isDark() ? '#a1a1aa' : '#71717a',
  grid: isDark() ? '#3f3f46' : '#e4e4e7',
})

export const legendOptions = (text: string) => ({
  position: 'bottom' as const,
  labels: { color: text, font: { size: 11 }, usePointStyle: true, pointStyle: 'circle' as const, boxWidth: 6, boxHeight: 6, padding: 12 },
})

/** Builds a Chart.js chart once on mount (like the original x-init) and tears it down on unmount. */
export function ChartCanvas({
  create,
  chartRef,
  className = 'h-full!',
}: {
  create: (canvas: HTMLCanvasElement) => Chart
  chartRef?: MutableRefObject<Chart | null>
  className?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const chart = create(ref.current!)
    if (chartRef) chartRef.current = chart
    return () => {
      chart.destroy()
      if (chartRef) chartRef.current = null
    }
    // the chart is built once per mount, exactly like the Alpine version
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <canvas ref={ref} className={className} />
}

/** the green-above-zero / red-below-zero line colour used by the balance charts */
export function splitColor(GREEN: string, RED: string, blue?: () => string | null) {
  return (ctx: any) => {
    const b = blue?.()
    if (b) return b
    const { chart } = ctx
    const { chartArea, scales } = chart
    if (!chartArea) return GREEN
    const off = Math.min(1, Math.max(0, (scales.y.getPixelForValue(0) - chartArea.top) / (chartArea.bottom - chartArea.top)))
    const g = chart.ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom)
    g.addColorStop(0, GREEN)
    g.addColorStop(off, GREEN)
    g.addColorStop(off, RED)
    g.addColorStop(1, RED)
    return g
  }
}

/** y ticks at 0, the start/end of the best rise & worst fall, and the extremes (when there is room) */
export function pickTicks(scaleMin: number, scaleMax: number, values: (number | undefined)[]) {
  const gap = (scaleMax - scaleMin) * 0.07
  const picked: number[] = []
  const add = (v: number | undefined) => {
    if (v === undefined || picked.some((p) => Math.abs(p - v) < gap)) return
    picked.push(v)
  }
  values.forEach(add)
  return picked.sort((a, b) => a - b).map((value) => ({ value }))
}
