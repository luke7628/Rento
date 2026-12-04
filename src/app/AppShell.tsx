import { Link, Outlet, useLocation, useMatch } from 'react-router-dom'
import { Icon } from '../ui'

const TABS = [
  { to: '/home', label: 'Home', icon: 'home' },
  { to: '/collect', label: 'Collect', icon: 'payments' },
  { to: '/bills', label: 'Bills', icon: 'receipt_long' },
  { to: '/maintenance', label: 'Maintenance', icon: 'build' },
] as const

export function AppShell() {
  const location = useLocation()
  const isSignIn = useMatch('/sign-in')
  const isLayoutEditor = useMatch('/settings/properties/:propertyId/layout')
  const isData = useMatch('/settings/data')
  const hideTabBar = Boolean(isSignIn || isLayoutEditor || isData)

  return (
    <div className={`${isData ? 'max-w-6xl' : 'max-w-[430px]'} mx-auto min-h-dvh flex flex-col bg-light-surface`}>
      <div className={`flex-1 flex flex-col ${hideTabBar ? '' : 'pb-24'}`}>
        <Outlet />
      </div>

      {!hideTabBar ? (
        <nav
          aria-label="Main navigation"
          className="fixed bottom-0 inset-x-0 z-30 max-w-[430px] mx-auto"
        >
          <div
            role="tablist"
            aria-label="Main navigation"
            className="grid grid-cols-4 bg-light-surface-container-lowest/85 backdrop-blur-md border-t border-light-outline-variant pt-gutter-sm pb-[max(8px,env(safe-area-inset-bottom))] px-gutter-xs"
          >
            {TABS.map((tab) => {
              const active =
                location.pathname === tab.to ||
                location.pathname.startsWith(`${tab.to}/`)
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  role="tab"
                  aria-selected={active}
                  className={`flex flex-col items-center gap-gutter-xs ${
                    active ? 'text-primary' : 'text-light-on-surface-variant'
                  }`}
                >
                  <Icon name={tab.icon} filled={active} className="text-title-lg" />
                  <span className="font-label text-label-sm">{tab.label}</span>
                </Link>
              )
            })}
          </div>
        </nav>
      ) : null}
    </div>
  )
}
