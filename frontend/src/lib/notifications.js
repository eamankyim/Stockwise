/**
 * Notifications storage and helpers
 */

const NOTIFICATIONS_KEY = 'stockwise-notifications'

const getStoredNotifications = () => {
  try {
    const stored = localStorage.getItem(NOTIFICATIONS_KEY)
    return stored ? JSON.parse(stored) : []
  } catch (e) {
    return []
  }
}

export const getNotifications = () => {
  const notifications = getStoredNotifications()
  return notifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
}

export const getUnreadCount = () => {
  return getStoredNotifications().filter((n) => !n.read).length
}

export const markAsRead = (id) => {
  const notifications = getStoredNotifications().map((n) =>
    n.id === id ? { ...n, read: true } : n
  )
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications))
}

export const markAllAsRead = () => {
  const notifications = getStoredNotifications().map((n) => ({ ...n, read: true }))
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications))
}

export const addNotification = (notification) => {
  const notifications = getStoredNotifications()
  const newNotif = {
    id: Date.now(),
    read: false,
    createdAt: new Date().toISOString(),
    ...notification,
  }
  notifications.unshift(newNotif)
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications.slice(0, 50)))
  return newNotif
}

