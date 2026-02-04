/**
 * Settings storage - persists to localStorage
 */

const SETTINGS_KEY = 'stockwise-settings'

const defaultSettings = {
  businessName: '',
  currency: 'GHS',
  lowStockThreshold: 20,
  displayName: '',
  email: '',
  phone: '',
  lowStockAlerts: true,
  newOrderAlerts: true,
  orderCompletionAlerts: true,
  emailNotifications: true,
  dateFormat: 'DD/MM/YYYY',
  itemsPerPage: 10,
}

export const getSettings = () => {
  try {
    const stored = localStorage.getItem(SETTINGS_KEY)
    if (stored) {
      return { ...defaultSettings, ...JSON.parse(stored) }
    }
  } catch (e) {
    console.warn('Failed to load settings:', e)
  }
  return { ...defaultSettings }
}

export const saveSettings = (settings) => {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    window.dispatchEvent(new CustomEvent('stockwise-settings-updated'))
    return true
  } catch (e) {
    console.warn('Failed to save settings:', e)
    return false
  }
}

export const updateSettings = (updates) => {
  const current = getSettings()
  const updated = { ...current, ...updates }
  saveSettings(updated)
  return updated
}
