import { useState, useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard,
  Package,
  FileText,
  Settings,
  Menu,
  X,
  TrendingUp,
  Bell,
  Search,
  User,
  Truck,
  Users,
  ShoppingCart,
  LogOut,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { getSettings } from '@/lib/settings'
import { useAuth } from '@/contexts/AuthContext'
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
} from '@/lib/notifications'

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Products', href: '/products', icon: Package },
  { name: 'Orders', href: '/orders', icon: ShoppingCart },
  { name: 'Customers', href: '/customers', icon: Users },
  { name: 'Suppliers', href: '/suppliers', icon: Truck },
  { name: 'Reports', href: '/reports', icon: FileText },
  { name: 'Settings', href: '/settings', icon: Settings },
]

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isDesktop, setIsDesktop] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [profile, setProfile] = useState({ displayName: '', email: '' })
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const notificationsRef = useRef(null)
  const profileMenuRef = useRef(null)
  const location = useLocation()

  useEffect(() => {
    const settings = getSettings()
    setProfile(user ? { ...settings, displayName: user.displayName, email: user.email } : settings)
    setNotifications(getNotifications())
    setUnreadCount(getUnreadCount())
  }, [location.pathname, user])

  useEffect(() => {
    const handleSettingsUpdate = () => setProfile(getSettings())
    window.addEventListener('stockwise-settings-updated', handleSettingsUpdate)
    return () => window.removeEventListener('stockwise-settings-updated', handleSettingsUpdate)
  }, [])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notificationsRef.current && !notificationsRef.current.contains(e.target)) {
        setNotificationsOpen(false)
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false)
      }
    }
    if (notificationsOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      setNotifications(getNotifications())
      setUnreadCount(getUnreadCount())
    }
    if (profileMenuOpen || notificationsOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [notificationsOpen, profileMenuOpen])

  const handleNotificationClick = (id) => {
    markAsRead(id)
    setNotifications(getNotifications())
    setUnreadCount(getUnreadCount())
  }

  const handleMarkAllRead = () => {
    markAllAsRead()
    setNotifications(getNotifications())
    setUnreadCount(getUnreadCount())
  }

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'order':
        return ShoppingCart
      case 'stock':
        return Package
      default:
        return Bell
    }
  }

  useEffect(() => {
    const checkDesktop = () => {
      setIsDesktop(window.innerWidth >= 1024)
      if (window.innerWidth >= 1024) {
        setSidebarOpen(true) // Auto-open on desktop
      }
    }
    
    checkDesktop()
    window.addEventListener('resize', checkDesktop)
    return () => window.removeEventListener('resize', checkDesktop)
  }, [])

  return (
    <div className="h-screen flex overflow-hidden">
      {/* Mobile sidebar backdrop */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar - full viewport height, non-scrollable */}
      <motion.aside
        initial={false}
        animate={{
          x: isDesktop ? 0 : (sidebarOpen ? 0 : '-100%'),
        }}
        className={cn(
          "fixed lg:static top-0 bottom-0 left-0 z-50 w-64 h-screen lg:h-full",
          "bg-background/95 backdrop-blur-xl border-r border-border",
          "flex flex-col overflow-hidden shrink-0"
        )}
      >
        <div className="flex flex-col h-full min-h-0">
          {/* Logo */}
          <div className="flex items-center justify-between p-4 sm:p-6 border-b border-border">
            <Link to="/" className="flex items-center space-x-3 group">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-primary to-primary-600 bg-clip-text text-transparent">
                StockWISE
              </span>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden h-8 w-8"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          {/* Navigation - flex-1 fills space, overflow-hidden prevents scroll */}
          <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
            <nav className="p-4 space-y-1 flex-1 overflow-hidden">
              {navigation.map((item) => {
                const isActive = location.pathname === item.href
                const Icon = item.icon
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      "flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200",
                      "text-sm font-medium",
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    )}
                  >
                    <Icon className={cn(
                      "w-5 h-5 shrink-0",
                      isActive ? "text-primary" : "text-muted-foreground"
                    )} />
                    <span>{item.name}</span>
                  </Link>
                )
              })}
            </nav>
          </div>

          {/* User section - clickable, links to Settings */}
          <div className="p-4 border-t border-border">
            <Link
              to="/settings"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center space-x-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer group"
            >
              <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-primary-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{profile.displayName}</p>
                <p className="text-xs text-muted-foreground truncate">{profile.email}</p>
              </div>
            </Link>
          </div>
        </div>
      </motion.aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="bg-background/95 backdrop-blur-xl border-b border-border sticky top-0 z-30 safe-area-top">
          <div className="px-3 sm:px-6 lg:px-8 py-3 sm:py-4">
            <div className="flex items-center justify-between gap-2 sm:gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden shrink-0 h-10 w-10"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </Button>

              <div className="flex-1 min-w-0 max-w-xl mx-2 sm:mx-4 lg:mx-8 hidden sm:block">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search products, orders, customers..."
                    className={cn(
                      "w-full pl-10 pr-4 py-2 sm:py-2.5 rounded-lg",
                      "bg-background border border-input",
                      "text-sm placeholder:text-muted-foreground",
                      "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
                      "transition-all"
                    )}
                  />
                </div>
              </div>

              <div className="flex items-center gap-1 sm:gap-2 relative shrink-0" ref={notificationsRef}>
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative"
                  onClick={() => {
                    setNotificationsOpen(!notificationsOpen)
                    setProfileMenuOpen(false)
                  }}
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-bold bg-destructive text-white rounded-full border-2 border-background">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Button>

                <AnimatePresence>
                  {notificationsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-2 w-[calc(100vw-2rem)] max-w-96 sm:w-96 bg-white rounded-xl border border-slate-200 overflow-hidden z-50 shadow-xl"
                    >
                      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                        <h3 className="font-semibold text-slate-900">Notifications</h3>
                        {unreadCount > 0 && (
                          <button
                            onClick={handleMarkAllRead}
                            className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="p-8 text-center text-slate-500 text-sm">
                            No notifications yet
                          </div>
                        ) : (
                          notifications.map((notif) => {
                            const Icon = getNotificationIcon(notif.type)
                            return (
                              <button
                                key={notif.id}
                                onClick={() => handleNotificationClick(notif.id)}
                                className={cn(
                                  'w-full flex items-start gap-3 p-4 text-left hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-0',
                                  !notif.read && 'bg-primary-50/50'
                                )}
                              >
                                <div className={cn(
                                  'w-9 h-9 rounded-lg flex items-center justify-center shrink-0',
                                  notif.type === 'order' && 'bg-blue-100 text-blue-600',
                                  notif.type === 'stock' && 'bg-amber-100 text-amber-600',
                                  !notif.type && 'bg-slate-100 text-slate-600'
                                )}>
                                  <Icon className="w-4 h-4" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className={cn(
                                    'text-sm font-medium',
                                    !notif.read ? 'text-slate-900' : 'text-slate-600'
                                  )}>
                                    {notif.title}
                                  </p>
                                  <p className="text-xs text-slate-500 mt-0.5 truncate">{notif.message}</p>
                                </div>
                                {!notif.read && (
                                  <span className="w-2 h-2 rounded-full bg-primary-500 shrink-0 mt-2" />
                                )}
                              </button>
                            )
                          })
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="relative" ref={profileMenuRef}>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full p-0 hover:ring-2 hover:ring-primary-200 hover:ring-offset-2 transition-all"
                    onClick={() => {
                      setProfileMenuOpen(!profileMenuOpen)
                      setNotificationsOpen(false)
                    }}
                  >
                    <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                      <User className="w-4 h-4 text-primary-foreground" />
                    </div>
                  </Button>

                  <AnimatePresence>
                    {profileMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 top-full mt-2 w-[calc(100vw-2rem)] max-w-64 bg-white rounded-xl border border-slate-200 overflow-hidden z-50 shadow-xl"
                      >
                        <div className="p-4 border-b border-slate-200 bg-slate-50/50">
                          <p className="font-semibold text-slate-900 truncate">{profile.displayName}</p>
                          <p className="text-xs text-slate-500 truncate mt-0.5">{profile.email}</p>
                        </div>
                        <div className="py-2">
                          <Link
                            to="/settings"
                            onClick={() => setProfileMenuOpen(false)}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                          >
                            <Settings className="w-4 h-4 text-slate-500" />
                            <span>Settings</span>
                          </Link>
                          <button
                            onClick={() => {
                              setProfileMenuOpen(false)
                              logout()
                              navigate('/login')
                            }}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors w-full"
                          >
                            <LogOut className="w-4 h-4 text-slate-500" />
                            <span>Log out</span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-6 lg:p-8 pb-safe">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  )
}
