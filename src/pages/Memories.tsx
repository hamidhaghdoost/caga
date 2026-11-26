import { Heading, Text } from '../components/ui'

export default function Memories() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <Heading size="xl">Memories</Heading>
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-6 py-16 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-amber-50 dark:bg-amber-950/30 text-2xl">📸</span>
        <Heading size="lg">Coming soon</Heading>
        <Text className="max-w-sm">The best coffee moments will live here. Stay tuned!</Text>
      </div>
    </div>
  )
}
