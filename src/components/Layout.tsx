import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { IconBook, IconChart, IconHeadphones, IconKeyboard, IconReview, IconSettings, IconToday } from './icons'

const NAV = [
  { to: '/', label: 'Hoy', icon: IconToday, end: true },
  { to: '/repaso', label: 'Repaso', icon: IconReview },
  { to: '/escritura', label: 'Escritura', icon: IconKeyboard },
  { to: '/dictado', label: 'Dictado', icon: IconHeadphones },
  { to: '/biblioteca', label: 'Biblioteca', icon: IconBook },
  { to: '/progreso', label: 'Progreso', icon: IconChart },
]

/** Rutas de sesión a pantalla completa, sin navegación que distraiga. */
const FOCUS_ROUTES = ['/repaso/sesion', '/escritura/sesion', '/dictado/sesion']

export function Layout() {
  const { pathname } = useLocation()
  const focus = FOCUS_ROUTES.some((r) => pathname.startsWith(r))

  if (focus) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-5 pb-10 pt-6 sm:px-10">
        <Outlet />
      </main>
    )
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line px-4 py-7 lg:flex">
        <NavLink to="/" className="mb-10 flex items-baseline gap-2 px-3">
          <span className="display text-[26px] italic">English</span>
          <span className="eyebrow !text-accent">Lab</span>
        </NavLink>
        <nav className="flex flex-col gap-0.5" aria-label="Principal">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors duration-200 ${
                  isActive ? 'bg-raised text-fg' : 'text-muted hover:text-fg'
                }`
              }
            >
              <Icon />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto">
          <NavLink
            to="/ajustes"
            className={({ isActive }) =>
              `flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors duration-200 ${
                isActive ? 'bg-raised text-fg' : 'text-muted hover:text-fg'
              }`
            }
          >
            <IconSettings />
            Ajustes
          </NavLink>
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
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-6 border-t border-line bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex h-16 flex-col items-center justify-center gap-1 text-[10.5px] transition-colors ${isActive ? 'text-fg' : 'text-faint'}`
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
