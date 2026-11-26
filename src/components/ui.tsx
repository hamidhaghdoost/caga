import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { Icon, type IconName } from './icons'
import { avatarInitials } from '../lib/format'

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')

// ───────────────────────────────────────────────────────────────── Button ──

type ButtonVariant = 'primary' | 'filled' | 'outline' | 'danger' | 'ghost' | 'subtle'
type ButtonSize = 'base' | 'sm' | 'xs'

interface ButtonOwnProps {
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: IconName
  iconTrailing?: IconName
  loading?: boolean
  children?: ReactNode
}

function buttonClasses(variant: ButtonVariant, size: ButtonSize, square: boolean, hasIcon: boolean, hasTrailing: boolean) {
  return cx(
    'relative items-center font-medium justify-center gap-2 whitespace-nowrap',
    'disabled:opacity-75 dark:disabled:opacity-75 disabled:cursor-default disabled:pointer-events-none',
    'justify-center',
    size === 'base' && 'h-10 text-sm rounded-lg',
    size === 'base' && (square ? 'w-10' : cx(hasIcon ? 'ps-3' : 'ps-4', hasTrailing ? 'pe-3' : 'pe-4')),
    size === 'sm' && cx('h-8 text-sm rounded-md', square ? 'w-8' : 'px-3'),
    size === 'xs' && cx('h-6 text-xs rounded-md', square ? 'w-6' : 'px-2'),
    'inline-flex',
    {
      primary: 'bg-[var(--color-accent)] hover:bg-[color-mix(in_oklab,_var(--color-accent),_transparent_10%)]',
      filled: 'bg-zinc-800/5 hover:bg-zinc-800/10 dark:bg-white/10 dark:hover:bg-white/20',
      outline: 'bg-white hover:bg-zinc-50 dark:bg-zinc-700 dark:hover:bg-zinc-600/75',
      danger: 'bg-red-500 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-500',
      ghost: 'bg-transparent hover:bg-zinc-800/5 dark:hover:bg-white/15',
      subtle: 'bg-transparent hover:bg-zinc-800/5 dark:hover:bg-white/15',
    }[variant],
    {
      primary: 'text-[var(--color-accent-foreground)]',
      filled: 'text-zinc-800 dark:text-white',
      outline: 'text-zinc-800 dark:text-white',
      danger: 'text-white',
      ghost: 'text-zinc-800 dark:text-white',
      subtle: 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-white',
    }[variant],
    variant === 'primary' && 'border border-black/10 dark:border-0',
    variant === 'outline' && 'border border-zinc-200 hover:border-zinc-200 border-b-zinc-300/80 dark:border-zinc-600 dark:hover:border-zinc-600',
    variant === 'primary' && 'shadow-[inset_0px_1px_--theme(--color-white/.2)]',
    variant === 'danger' && 'shadow-[inset_0px_1px_var(--color-red-500),inset_0px_2px_--theme(--color-white/.15)] dark:shadow-none',
    variant === 'outline' && size !== 'xs' && 'shadow-xs',
  )
}

function Spinner({ className = 'size-4' }: { className?: string }) {
  return (
    <svg className={cx('animate-spin', className)} fill="none" viewBox="0 0 24 24" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  )
}
export { Spinner }

export const Button = forwardRef<HTMLButtonElement, ButtonOwnProps & ButtonHTMLAttributes<HTMLButtonElement>>(function Button(
  { variant = 'outline', size = 'base', icon, iconTrailing, loading, children, className, type = 'button', ...rest },
  ref,
) {
  const square = children === undefined || children === null || children === false
  const iconVariant = size === 'xs' ? 'micro' : square ? 'mini' : 'micro'
  return (
    <button
      ref={ref}
      type={type}
      {...rest}
      disabled={rest.disabled || loading}
      className={cx(buttonClasses(variant, size, square, Boolean(icon), Boolean(iconTrailing)), className)}
    >
      {loading ? (
        <span className="absolute inset-0 flex items-center justify-center">
          <Spinner />
        </span>
      ) : null}
      {icon ? <Icon name={icon} variant={iconVariant} className={loading ? 'opacity-0' : ''} /> : null}
      {!square ? <span className={loading ? 'opacity-0' : ''}>{children}</span> : null}
      {iconTrailing ? <Icon name={iconTrailing} variant={iconVariant} className={loading ? 'opacity-0' : ''} /> : null}
    </button>
  )
})

export function LinkButton({
  variant = 'outline',
  size = 'base',
  icon,
  children,
  className,
  ...rest
}: ButtonOwnProps & LinkProps) {
  const square = !children
  return (
    <Link {...rest} className={cx(buttonClasses(variant, size, square, Boolean(icon), false), className)}>
      {icon ? <Icon name={icon} variant={square ? 'mini' : 'micro'} /> : null}
      {children ? <span>{children}</span> : null}
    </Link>
  )
}

// ──────────────────────────────────────────────────────── Heading / Text ──

export function Heading({
  size = 'base',
  className,
  children,
  as: As = 'div',
}: {
  size?: 'base' | 'lg' | 'xl'
  className?: string
  children: ReactNode
  as?: 'div' | 'h1' | 'h2' | 'h3'
}) {
  return (
    <As
      className={cx(
        'font-medium [:where(&)]:text-zinc-800 [:where(&)]:dark:text-white',
        size === 'xl' && 'text-2xl',
        size === 'lg' && 'text-base',
        size === 'base' && 'text-sm',
        className,
      )}
    >
      {children}
    </As>
  )
}

export function Text({ className, children, inline }: { className?: string; children: ReactNode; inline?: boolean }) {
  const Tag = inline ? 'span' : 'p'
  return (
    <Tag className={cx('[:where(&)]:font-normal [:where(&)]:text-sm [:where(&)]:text-zinc-500 [:where(&)]:dark:text-white/70', className)}>
      {children}
    </Tag>
  )
}

export function Label({ children, className, htmlFor }: { children: ReactNode; className?: string; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className={cx('inline-flex items-center text-sm font-medium [:where(&)]:text-zinc-800 [:where(&)]:dark:text-white cursor-default', className)}>
      {children}
    </label>
  )
}

// ──────────────────────────────────────────────────────────────── Badge ──

const badgeColors: Record<string, string> = {
  zinc: 'text-zinc-700 dark:text-zinc-200 bg-zinc-400/15 dark:bg-zinc-400/40',
  red: 'text-red-700 dark:text-red-200 bg-red-400/20 dark:bg-red-400/40',
  green: 'text-green-800 dark:text-green-200 bg-green-400/20 dark:bg-green-400/40',
  amber: 'text-amber-700 dark:text-amber-200 bg-amber-400/25 dark:bg-amber-400/40',
}

export function Badge({
  color = 'zinc',
  size,
  icon,
  className,
  children,
}: {
  color?: keyof typeof badgeColors | string
  size?: 'sm'
  icon?: IconName
  className?: string
  children: ReactNode
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center font-medium whitespace-nowrap rounded-md px-2',
        size === 'sm' ? 'text-xs py-1' : 'text-sm py-1',
        badgeColors[color] ?? badgeColors.zinc,
        className,
      )}
    >
      {icon ? <Icon name={icon} variant="micro" className={cx(size === 'sm' ? 'size-3 me-1' : 'me-1.5')} /> : null}
      {children}
    </span>
  )
}

// ─────────────────────────────────────────────────────────────── Avatar ──

export function Avatar({ name, initials, size = 'md' }: { name: string; initials?: string; size?: 'sm' | 'md' }) {
  return (
    <div
      className={cx(
        'relative flex-none isolate flex items-center justify-center font-medium bg-zinc-200 dark:bg-zinc-600 text-zinc-800 dark:text-white',
        size === 'sm' ? 'size-8 text-sm rounded-md' : 'size-10 text-sm rounded-lg',
      )}
    >
      {initials ?? avatarInitials(name)}
    </div>
  )
}

// ────────────────────────────────────────────────────────────────── Form ──

const inputClasses =
  'w-full border rounded-lg block appearance-none text-base sm:text-sm py-2 h-10 leading-[1.375rem] ps-3 pe-3 bg-white dark:bg-white/10 dark:disabled:bg-white/[7%] text-zinc-700 disabled:text-zinc-500 placeholder-zinc-400 disabled:placeholder-zinc-400/70 dark:text-zinc-300 dark:disabled:text-zinc-400 dark:placeholder-zinc-400 dark:disabled:placeholder-zinc-500 shadow-xs border-zinc-200 border-b-zinc-300/80 disabled:shadow-none dark:border-white/10 dark:disabled:border-white/5'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string; viewable?: boolean; labelTrailing?: ReactNode }>(
  function Input({ label, error, viewable, labelTrailing, className, type = 'text', id, ...rest }, ref) {
    const [shown, setShown] = useState(false)
    const autoId = useRef(`in-${Math.random().toString(36).slice(2, 8)}`).current
    const fid = id ?? autoId
    const isPassword = type === 'password'
    const input = (
      <div className="relative block w-full">
        <input
          ref={ref}
          id={fid}
          data-flux-control
          type={isPassword && viewable && shown ? 'text' : type}
          className={cx(inputClasses, isPassword && viewable && 'pe-10', className)}
          {...rest}
        />
        {isPassword && viewable ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShown((s) => !s)}
            className="absolute top-0 bottom-0 end-0 flex items-center justify-center size-10 text-xs text-zinc-400 hover:text-zinc-800 dark:text-white/60 dark:hover:text-white"
            aria-label="Toggle password visibility"
          >
            <Icon name={shown ? 'eye-slash' : 'eye'} variant="mini" />
          </button>
        ) : null}
      </div>
    )
    if (!label && !error) return input
    return (
      <div className="grid gap-2">
        {label ? (
          <div className="flex items-center justify-between">
            <Label htmlFor={fid} className="!mb-0 !leading-tight">{label}</Label>
            {labelTrailing}
          </div>
        ) : null}
        {input}
        {error ? <p className="text-sm text-red-500 dark:text-red-400">{error}</p> : null}
      </div>
    )
  },
)

/** Same look as the original (plain native select, no chevron). */
export const PlainSelect = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function PlainSelect({ className, ...rest }, ref) {
  return (
    <select
      ref={ref}
      data-flux-control
      className={cx(
        'appearance-none w-full ps-3 pe-10 block h-10 py-2 text-base sm:text-sm leading-[1.375rem] rounded-lg shadow-xs border bg-white dark:bg-white/10 text-zinc-700 dark:text-zinc-300 border-zinc-200 border-b-zinc-300/80 dark:border-white/10 dark:[&>option]:bg-zinc-700 dark:[&>option]:text-white',
        className,
      )}
      {...rest}
    />
  )
})

/** flux:select — native select with the up/down chevron. */
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { label?: string }>(function Select(
  { label, className, children, ...rest },
  ref,
) {
  const select = (
    <select
      ref={ref}
      data-flux-control
      data-flux-select-native
      className={cx(
        'w-full appearance-none ps-3 pe-10 block h-10 py-2 text-base sm:text-sm leading-[1.375rem] rounded-lg shadow-xs border bg-white dark:bg-white/10 text-zinc-700 dark:text-zinc-300 border-zinc-200 border-b-zinc-300/80 dark:border-white/10 dark:[&>option]:bg-zinc-700 dark:[&>option]:text-white',
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  )
  if (!label) return select
  return (
    <div className="grid gap-2">
      <Label className="!mb-0 !leading-tight">{label}</Label>
      {select}
    </div>
  )
})

export function Checkbox({ checked, onChange, label, className }: { checked: boolean; onChange: (v: boolean) => void; label?: string; className?: string }) {
  return (
    <label className={cx('inline-flex items-center gap-3 text-sm font-medium text-zinc-800 dark:text-white select-none cursor-pointer', className)}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 rounded-[.3rem] border border-zinc-300 dark:border-white/10 bg-white dark:bg-white/10 accent-[var(--color-accent)]"
      />
      {label}
    </label>
  )
}

/** flux:radio.group variant="segmented" */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string }[]
  className?: string
}) {
  return (
    <div role="radiogroup" className={cx('inline-flex p-[4px] rounded-lg bg-zinc-800/5 dark:bg-white/10', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'h-8 px-3 text-sm font-medium rounded-md whitespace-nowrap',
            value === o.value
              ? 'bg-white dark:bg-zinc-600 text-zinc-800 dark:text-white shadow-xs'
              : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-300 dark:hover:text-white',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

// ───────────────────────────────────────────────────────────────── Modal ──

export function Modal({
  open,
  onClose,
  className,
  children,
  closable = true,
}: {
  open: boolean
  onClose: () => void
  className?: string
  children: ReactNode
  closable?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  return (
    <div data-flux-modal>
      <dialog
        ref={ref}
        onClose={onClose}
        onCancel={(e) => {
          e.preventDefault()
          onClose()
        }}
        onMouseDown={(e) => {
          // click outside the dialog box closes it
          const r = e.currentTarget.getBoundingClientRect()
          const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
          if (!inside) onClose()
        }}
        className={cx(
          'm-auto p-6 [:where(&)]:max-w-xl [:where(&)]:min-w-xs shadow-lg rounded-xl bg-white dark:bg-zinc-800 ring ring-black/5 dark:ring-zinc-700 text-zinc-800 dark:text-white max-h-[calc(100dvh-2rem)] overflow-y-auto',
          className,
        )}
      >
        {open ? children : null}
        {open && closable ? (
          <div className="absolute top-0 end-0 mt-4 me-4">
            <Button
              variant="ghost"
              icon="x-mark"
              size="sm"
              aria-label="Close modal"
              onClick={onClose}
              className="text-zinc-400! hover:text-zinc-800! dark:text-zinc-500! dark:hover:text-white!"
            />
          </div>
        ) : null}
      </dialog>
    </div>
  )
}

/** window.confirm replacement for wire:confirm: uses the browser's dialog, like the original */
export const confirmAction = (message: string) => window.confirm(message)

// ──────────────────────────────────────────────────────────────── Table ──

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col">
      <div className="overflow-auto">
        <table className="[:where(&)]:min-w-full table-fixed border-separate border-spacing-0 isolate text-zinc-800 whitespace-nowrap">{children}</table>
      </div>
    </div>
  )
}
export const Th = ({ children }: { children?: ReactNode }) => (
  <th className="py-3 px-3 first:ps-0 last:pe-0 text-start text-sm font-medium text-zinc-800 dark:text-white border-b border-zinc-800/10 dark:border-white/20">
    <div className="flex">{children}</div>
  </th>
)
export const Td = ({ children, className, colSpan }: { children?: ReactNode; className?: string; colSpan?: number }) => (
  <td colSpan={colSpan} className={cx('py-3 px-3 first:ps-0 last:pe-0 text-sm text-zinc-500 dark:text-zinc-300 not-in-[tr:first-child]:border-t border-zinc-800/10 dark:border-white/20', className)}>
    {children}
  </td>
)

// ─────────────────────────────────────────────────────────────── Dropdown ──

export function Dropdown({
  trigger,
  children,
  position = 'bottom',
  align = 'start',
  className,
}: {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode
  children: (close: () => void) => ReactNode
  position?: 'top' | 'bottom'
  align?: 'start' | 'end'
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  return (
    <div ref={ref} className={cx('relative', className)}>
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      {open ? (
        <div
          className={cx(
            'absolute z-50 min-w-48 rounded-lg border border-zinc-200 dark:border-zinc-600 bg-white dark:bg-zinc-700 shadow-xs p-[.3125rem]',
            position === 'top' ? 'bottom-full mb-1' : 'top-full mt-1',
            align === 'end' ? 'end-0' : 'start-0',
          )}
        >
          {children(() => setOpen(false))}
        </div>
      ) : null}
    </div>
  )
}

export function MenuItem({
  icon,
  children,
  onClick,
  to,
  className,
}: {
  icon?: IconName
  children: ReactNode
  onClick?: () => void
  to?: string
  className?: string
}) {
  const cls = cx(
    'group flex items-center px-2 py-0 h-10 lg:h-8 w-full gap-2 rounded-md text-start text-sm font-medium text-zinc-800 dark:text-white hover:bg-zinc-50 dark:hover:bg-zinc-600',
    className,
  )
  const inner = (
    <>
      {icon ? <Icon name={icon} variant="micro" className="text-zinc-400 dark:text-white/60 group-hover:text-current" /> : null}
      {children}
    </>
  )
  return to ? (
    <Link to={to} onClick={onClick} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  )
}

// ──────────────────────────────────────────────────────────────── Toasts ──

interface ToastItem {
  id: number
  text: string
  variant: 'success' | 'danger' | 'default'
}
const ToastCtx = createContext<(text: string, variant?: ToastItem['variant']) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const toast = useCallback((text: string, variant: ToastItem['variant'] = 'default') => {
    const id = Date.now() + Math.random()
    setItems((x) => [...x, { id, text, variant }])
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 5000)
  }, [])
  const value = useMemo(() => toast, [toast])
  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div className="fixed bottom-4 end-4 z-[100] flex flex-col gap-2 pointer-events-none">
        {items.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-3 min-w-72 max-w-sm rounded-xl border border-zinc-200 dark:border-zinc-600 bg-white dark:bg-zinc-700 shadow-lg p-4 text-sm text-zinc-800 dark:text-white"
          >
            <Icon
              name={t.variant === 'success' ? 'check-circle' : t.variant === 'danger' ? 'exclamation-triangle' : 'check-circle'}
              variant="mini"
              className={t.variant === 'success' ? 'text-green-500' : t.variant === 'danger' ? 'text-red-500' : 'text-zinc-400'}
            />
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

// ──────────────────────────────────────────────────────────────── Cards ──

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900', className)}>{children}</div>
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 p-10 text-sm text-zinc-400">
      <Spinner /> {label}
    </div>
  )
}
