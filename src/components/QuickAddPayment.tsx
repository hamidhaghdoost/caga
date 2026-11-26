import { useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from './icons'
import { Modal } from './ui'
import { PaymentForm } from './PaymentForm'

/** Draggable "+" button that opens the new-payment form from anywhere (position resets on page load). */
export function QuickAddPayment() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ dx: 0, dy: 0 })
  const drag = useRef({ dragging: false, moved: false, sx: 0, sy: 0, ox: 0, oy: 0 })
  const btn = useRef<HTMLButtonElement>(null)

  const start = (e: RPointerEvent<HTMLButtonElement>) => {
    const s = drag.current
    s.dragging = true
    s.moved = false
    s.sx = e.clientX
    s.sy = e.clientY
    s.ox = pos.dx
    s.oy = pos.dy
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: RPointerEvent<HTMLButtonElement>) => {
    const s = drag.current
    if (!s.dragging) return
    const mx = e.clientX - s.sx
    const my = e.clientY - s.sy
    if (!s.moved && Math.hypot(mx, my) < 6) return
    s.moved = true
    // keep the button fully inside the viewport
    const r = e.currentTarget.getBoundingClientRect()
    const nx = s.ox + mx
    const ny = s.oy + my
    const left = r.left + (nx - pos.dx)
    const top = r.top + (ny - pos.dy)
    setPos((p) => ({
      dx: left >= 0 && left + r.width <= window.innerWidth ? nx : p.dx,
      dy: top >= 0 && top + r.height <= window.innerHeight ? ny : p.dy,
    }))
  }

  return (
    <div>
      <button
        ref={btn}
        type="button"
        style={{ translate: `${pos.dx}px ${pos.dy}px` }}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={() => (drag.current.dragging = false)}
        onPointerCancel={() => (drag.current.dragging = false)}
        onClickCapture={(e) => {
          if (drag.current.moved) {
            e.stopPropagation()
            e.preventDefault()
            drag.current.moved = false
          }
        }}
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 size-14 rounded-full shadow-lg flex items-center justify-center hover:scale-110 active:scale-95 touch-none select-none cursor-grab active:cursor-grabbing bg-[var(--color-accent)] text-[var(--color-accent-foreground)]"
        title="New Payment (drag to move)"
      >
        <Icon name="plus" variant="outline" className="size-6" />
      </button>

      <Modal open={open} onClose={() => setOpen(false)} className="w-full max-w-lg">
        <PaymentForm
          onCancel={() => setOpen(false)}
          onSaved={() => {
            setOpen(false)
            navigate('/stats')
          }}
        />
      </Modal>
    </div>
  )
}
