import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { IconGrid, IconSettings } from './icons'
import { useInstall } from '../lib/install'
import { isFocusRoute, PRACTICE, STUDY, YOU, type NavItem } from './nav'

function SideLink({ to, label, icon: Icon, end }: NavItem) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors duration-200 ${
          isActive ? 'bg-raised text-fg' : 'text-muted hover:text-fg'
        }`
      }
    >
      <Icon size={18} />
      {label}
    </NavLink>
  )
}

function Group({ title, items }: { title: string; items: NavItem[] }) {
  return (
    <div className="mb-6">
      <p className="eyebrow mb-2 px-3 !text-[10px] !text-faint">{title}</p>
      <div className="flex flex-col gap-0.5">
        {items.map((i) => (
          <SideLink key={i.to} {...i} />
        ))}
      </div>
    </div>
  )
}

const MOBILE: NavItem[] = [...STUDY, { to: '/practicar', label: 'Practicar', icon: IconGrid }, YOU[1]]

export function Layout() {
  const { pathname } = useLocation()

  if (isFocusRoute(pathname)) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-5 pb-10 pt-6 sm:px-10">
        <Outlet />
      </main>
    )
  }

  const practiceActive = PRACTICE.some((p) => pathname.startsWith(p.to)) || pathname === '/practicar' || pathname.startsWith('/biblioteca')

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-line px-4 py-7 lg:flex">
        <NavLink to="/" className="mb-9 flex items-baseline gap-2 px-3">
          <span className="display text-[26px] italic">English</span>
          <span className="eyebrow !text-accent">Lab</span>
        </NavLink>
        <nav aria-label="Principal">
          <Group title="Estudio" items={STUDY} />
          <Group title="Práctica" items={PRACTICE} />
          <Group title="Tú" items={YOU} />
        </nav>
        <div className="mt-auto">
          <InstallLink />
          <SideLink to="/ajustes" label="Ajustes" icon={IconSettings} />
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col">
        <header className="flex items-center justify-between px-5 pt-5 lg:hidden">
          <NavLink to="/" className="flex items-baseline gap-2">
            <span className="display text-2xl italic">English</span>
            <span className="eyebrow !text-accent">Lab</span>
          </NavLink>
          <NavLink to="/ajustes" aria-label="Ajustes" className="flex size-10 items-center justify-center rounded-full text-muted hover:text-fg">
            <IconSettings />
          </NavLink>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-28 pt-8 sm:px-8 lg:pb-16 lg:pt-14">
          <Outlet />
        </main>
      </div>

      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        {MOBILE.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex h-16 flex-col items-center justify-center gap-1 text-[10.5px] transition-colors ${
                isActive || (to === '/practicar' && practiceActive) ? 'text-fg' : 'text-faint'
              }`
            }
          >
            <Icon size={19} />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

/** Botón para instalar la app en el escritorio (solo si el navegador lo ofrece). */
function InstallLink() {
  const { canInstall, installed, install } = useInstall()
  if (!canInstall || installed) return null
  return (
    <button
      type="button"
      onClick={() => void install()}
      className="mb-2 flex w-full items-center gap-3 rounded-xl border border-accent/30 bg-accent-soft px-3 py-2.5 text-left text-sm text-fg transition-colors hover:border-accent/60"
    >
      <span className="text-accent">↓</span> Instalar en el escritorio
    </button>
  )
}
