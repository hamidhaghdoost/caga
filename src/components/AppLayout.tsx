import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { initials } from '../lib/format'
import { Icon, type IconName } from './icons'
import { AppLogoIcon } from './AppLogoIcon'
import { Avatar, Button, Dropdown, Heading, MenuItem, Text, cx } from './ui'
import { QuickAddPayment } from './QuickAddPayment'

function NavItem({ to, icon, children, onNavigate }: { to: string; icon: IconName; children: ReactNode; onNavigate: () => void }) {
  return (
    <NavLink
      to={to}
      onClick={onNavigate}
      className={({ isActive }) =>
        cx(
          'h-10 lg:h-8 relative flex items-center gap-3 rounded-lg py-0 text-start w-full px-3 my-px border text-sm font-medium',
          isActive
            ? 'text-(--color-accent-content) bg-white dark:bg-white/[7%] border-zinc-200 dark:border-transparent'
            : 'border-transparent text-zinc-500 dark:text-white/80 hover:text-zinc-800 dark:hover:text-white dark:hover:bg-white/[7%] hover:bg-zinc-800/5',
        )
      }
    >
      <Icon name={icon} variant="outline" className="size-4" />
      {children}
    </NavLink>
  )
}

function NavGroup({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <div className="grid space-y-[2px]">
      <div className="px-3 py-2">
        <div className="text-sm text-zinc-400 font-medium leading-none">{heading}</div>
      </div>
      {children}
    </div>
  )
}

function ImpersonateBanner() {
  const { impersonating, profile, stopImpersonating } = useAuth()
  const navigate = useNavigate()
  if (!impersonating) return null
  return (
    <div className="fixed top-0 inset-x-0 z-50 bg-amber-400 dark:bg-amber-500 text-amber-900 text-sm px-4 py-2 flex items-center justify-between shadow-md">
      <span>
        Logged in as <strong>{profile?.name}</strong>
      </span>
      <button
        onClick={async () => {
          await stopImpersonating()
          navigate('/users')
        }}
        className="font-semibold underline underline-offset-2 cursor-pointer hover:opacity-75 transition-opacity"
      >
        Return to admin
      </button>
    </div>
  )
}

export function AppLayout() {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)

  useEffect(() => setOpen(false), [location.pathname])

  const name = profile?.name ?? ''
  const logout = async () => {
    await signOut()
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-800 lg:flex">
      {open ? <div className="fixed inset-0 z-10 bg-black/30 lg:hidden" onClick={() => setOpen(false)} /> : null}

      <aside
        className={cx(
          'z-20 flex flex-col gap-4 w-64 p-4 shrink-0 border-e border-zinc-200 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900',
          'max-lg:fixed max-lg:top-0 max-lg:start-0 max-lg:h-dvh max-lg:overflow-y-auto max-lg:transition-transform',
          open ? 'max-lg:translate-x-0' : 'max-lg:-translate-x-full',
          'lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto overscroll-contain',
        )}
      >
        <div className="flex items-center justify-between gap-2 min-h-10">
          <Link to="/" className="h-10 flex items-center px-2 gap-2">
            <div className="flex items-center justify-center h-6 min-w-6 rounded-sm overflow-hidden shrink-0">
              <div className="flex aspect-square size-8 items-center justify-center rounded-md bg-accent-content text-accent-foreground">
                <AppLogoIcon className="size-5 fill-current text-white dark:text-black" />
              </div>
            </div>
            <div className="text-sm font-medium truncate [:where(&)]:text-zinc-800 dark:[:where(&)]:text-zinc-100">Cagatori</div>
          </Link>
          <Button variant="subtle" size="sm" icon="x-mark" className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close sidebar" />
        </div>

        <nav className="flex flex-col gap-4 overflow-visible min-h-auto">
          <NavGroup heading="General">
            <NavItem to="/dashboard" icon="home" onNavigate={() => setOpen(false)}>My Dashboard</NavItem>
            <NavItem to="/payments" icon="banknotes" onNavigate={() => setOpen(false)}>Payments</NavItem>
            <NavItem to="/stats" icon="chart-bar" onNavigate={() => setOpen(false)}>Stats</NavItem>
            <NavItem to="/facts" icon="face-smile" onNavigate={() => setOpen(false)}>Facts</NavItem>
          </NavGroup>
          <NavGroup heading="Manage">
            <NavItem to="/users" icon="users" onNavigate={() => setOpen(false)}>Users</NavItem>
            <NavItem to="/bars" icon="building-storefront" onNavigate={() => setOpen(false)}>Bars</NavItem>
          </NavGroup>
        </nav>

        <div className="flex-1" />

        <Dropdown
          className="hidden lg:block"
          position="top"
          trigger={({ toggle }) => (
            <button type="button" onClick={toggle} className="group flex items-center rounded-lg w-full p-1 hover:bg-zinc-800/5 dark:hover:bg-white/10" data-test="sidebar-menu-button">
              <div className="shrink-0">
                <Avatar name={name} initials={initials(name)} size="sm" />
              </div>
              <span className="mx-2 text-sm text-zinc-500 dark:text-white/80 group-hover:text-zinc-800 dark:group-hover:text-white font-medium truncate">{name}</span>
              <div className="shrink-0 ms-auto size-8 flex justify-center items-center">
                <Icon name="chevrons-up-down" variant="micro" className="text-zinc-400 dark:text-white/80 group-hover:text-zinc-800 dark:group-hover:text-white" />
              </div>
            </button>
          )}
        >
          {(close) => <UserMenu close={close} logout={logout} />}
        </Dropdown>
      </aside>

      <div className="flex-1 min-w-0">
        <header className="lg:hidden sticky top-0 z-30 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-700 min-h-14 px-4 flex items-center gap-4">
          <Button variant="subtle" size="sm" icon="bars-2" className="-ms-2" onClick={() => setOpen(true)} aria-label="Toggle sidebar" />
          <div className="flex-1" />
          <Dropdown
            position="bottom"
            align="end"
            trigger={({ toggle }) => (
              <button type="button" onClick={toggle} className="group flex items-center rounded-lg p-1 hover:bg-zinc-800/5 dark:hover:bg-white/10">
                <Avatar name={name} initials={initials(name)} size="sm" />
                <Icon name="chevron-down" variant="micro" className="ms-1 text-zinc-400 dark:text-white/80" />
              </button>
            )}
          >
            {(close) => <UserMenu close={close} logout={logout} />}
          </Dropdown>
        </header>

        <main>
          <Outlet />
        </main>
      </div>

      <QuickAddPayment />
      <ImpersonateBanner />
    </div>
  )
}

function UserMenu({ close, logout }: { close: () => void; logout: () => void }) {
  const { profile } = useAuth()
  const name = profile?.name ?? ''
  return (
    <>
      <div className="flex items-center gap-2 px-1 py-1.5 text-start text-sm">
        <Avatar name={name} initials={initials(name)} />
        <div className="grid flex-1 text-start text-sm leading-tight min-w-0">
          <Heading className="truncate">{name}</Heading>
          <Text className="truncate">{profile?.email}</Text>
        </div>
      </div>
      <div className="my-[.3125rem] border-t border-zinc-800/10 dark:border-white/20" />
      <MenuItem to="/settings/profile" icon="cog" onClick={close}>Settings</MenuItem>
      <MenuItem icon="arrow-right-start-on-rectangle" onClick={logout} className="cursor-pointer">Log out</MenuItem>
    </>
  )
}
