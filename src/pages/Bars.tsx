import { useMemo, useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { supabase } from '../lib/supabase'
import { nf, plural, round2 } from '../lib/format'
import { Button, Heading, Input, Loading, Modal, Table, Td, Text, Th, confirmAction, useToast } from '../components/ui'

export default function Bars() {
  const { model, loading, refresh } = useData()
  const { isAdmin } = useAuth()
  const toast = useToast()

  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [editId, setEditId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editPrice, setEditPrice] = useState('')
  const [busy, setBusy] = useState(false)

  const bars = useMemo(() => {
    if (!model) return []
    return [...model.bars]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((bar) => {
        const sessions = model.sessions.filter((s) => s.bar_id === bar.id)
        let coffees = 0
        let total = 0
        for (const s of sessions) {
          coffees += (model.attendeesBySession.get(s.id) ?? []).length
          total += (model.paymentsBySession.get(s.id) ?? []).reduce((sum, p) => sum + p.count * bar.price, 0)
        }
        return { ...bar, session_count: sessions.length, coffee_count: coffees, total_amount: round2(total) }
      })
  }, [model])

  if (loading || !model) return <Loading />

  const topBar = bars.length ? bars.reduce((best, b) => (b.total_amount > best.total_amount ? b : best), bars[0]) : null

  const create = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const { error } = await supabase.from('bars').insert({ name: name.trim(), price: Number(price) })
    setBusy(false)
    if (error) return toast(error.message, 'danger')
    setName('')
    setPrice('')
    setCreateOpen(false)
    await refresh()
  }

  const update = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const { error } = await supabase.from('bars').update({ name: editName.trim(), price: Number(editPrice) }).eq('id', editId!)
    setBusy(false)
    if (error) return toast(error.message, 'danger')
    setEditId(null)
    await refresh()
  }

  const remove = async (id: number, barName: string) => {
    if (!confirmAction(`Permanently delete ${barName}? This cannot be undone.`)) return
    const { error } = await supabase.from('bars').delete().eq('id', id)
    if (error) return toast(error.message, 'danger')
    await refresh()
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <Heading size="xl">Bars</Heading>
        {isAdmin ? (
          <Button icon="plus" variant="primary" onClick={() => setCreateOpen(true)}>
            Add Bar
          </Button>
        ) : null}
      </div>

      <Table>
        <thead>
          <tr>
            <Th>#</Th>
            <Th>Name</Th>
            <Th>Price</Th>
            <Th>Times</Th>
            <Th>Coffees</Th>
            <Th>Total Paid</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {bars.length === 0 ? (
            <tr>
              <Td colSpan={7} className="text-center text-zinc-400">
                No bars yet.
              </Td>
            </tr>
          ) : (
            bars.map((bar) => (
              <tr key={bar.id}>
                <Td className="text-zinc-400">{bar.id}</Td>
                <Td className="font-medium">{bar.name}</Td>
                <Td>€{nf(bar.price)}</Td>
                <Td>{nf(bar.session_count, 0)}</Td>
                <Td>{nf(bar.coffee_count, 0)}</Td>
                <Td>€{nf(bar.total_amount)}</Td>
                <Td>
                  {isAdmin ? (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        icon="pencil-square"
                        onClick={() => {
                          setEditId(bar.id)
                          setEditName(bar.name)
                          setEditPrice(String(bar.price))
                        }}
                      >
                        Edit
                      </Button>
                      <Button size="sm" icon="trash" variant="danger" onClick={() => remove(bar.id, bar.name)} />
                    </div>
                  ) : null}
                </Td>
              </tr>
            ))
          )}
        </tbody>
      </Table>

      {topBar && topBar.total_amount > 0 ? (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-sm">
          <span className="text-lg leading-none">☕</span>
          <p className="text-amber-700 dark:text-amber-300 leading-relaxed">
            <span className="font-semibold">{topBar.name}</span> has quietly extracted <span className="font-semibold">€{nf(topBar.total_amount)}</span> from your wallets across{' '}
            <span className="font-semibold">{nf(topBar.session_count, 0)}</span> {plural('visit', topBar.session_count)}. It doesn't even know your names.
          </p>
        </div>
      ) : null}

      {/* Create Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} className="w-full max-w-md">
        <form onSubmit={create} className="flex flex-col gap-6">
          <div>
            <Heading size="lg">Add Bar</Heading>
            <Text className="mt-1">Create a new bar.</Text>
          </div>
          <Input value={name} onChange={(e) => setName(e.target.value)} label="Name" placeholder="Bar name" required />
          <Input value={price} onChange={(e) => setPrice(e.target.value)} label="Price" type="number" step="0.01" min="0" placeholder="0.00" required />
          <div className="flex gap-2 justify-end">
            <Button type="button" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={busy}>Create</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal open={editId !== null} onClose={() => setEditId(null)} className="w-full max-w-md">
        <form onSubmit={update} className="flex flex-col gap-6">
          <div>
            <Heading size="lg">Edit Bar</Heading>
            <Text className="mt-1">Update bar details.</Text>
          </div>
          <Input value={editName} onChange={(e) => setEditName(e.target.value)} label="Name" placeholder="Bar name" required />
          <Input value={editPrice} onChange={(e) => setEditPrice(e.target.value)} label="Price" type="number" step="0.01" min="0" placeholder="0.00" required />
          <div className="flex gap-2 justify-end">
            <Button type="button" onClick={() => setEditId(null)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={busy}>Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
