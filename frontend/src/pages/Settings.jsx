import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  User,
  Bell,
  Shield,
  Building2,
  X,
  Save,
  Package,
  ShoppingCart,
  CheckCircle2,
} from 'lucide-react'
import { getSettings, updateSettings } from '@/lib/settings'
import { getCurrentUser, changePassword } from '@/lib/auth'

export default function Settings() {
  const [settings, setSettings] = useState(getSettings())
  const [showProfileModal, setShowProfileModal] = useState(false)
  const [showBusinessModal, setShowBusinessModal] = useState(false)
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [profileForm, setProfileForm] = useState({
    displayName: '',
    email: '',
    phone: '',
  })
  const [businessForm, setBusinessForm] = useState({
    businessName: '',
    lowStockThreshold: '',
  })
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [passwordError, setPasswordError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState(false)

  useEffect(() => {
    setSettings(getSettings())
  }, [])

  const handleToggle = (key, value) => {
    const updated = updateSettings({ [key]: value })
    setSettings(updated)
    showSaveFeedback()
  }

  const showSaveFeedback = () => {
    setSaveSuccess(true)
    setTimeout(() => setSaveSuccess(false), 2000)
  }

  const openProfileModal = () => {
    setProfileForm({
      displayName: settings.displayName,
      email: settings.email,
      phone: settings.phone,
    })
    setShowProfileModal(true)
  }

  const saveProfile = (e) => {
    e.preventDefault()
    const updated = updateSettings(profileForm)
    setSettings(updated)
    setShowProfileModal(false)
    showSaveFeedback()
  }

  const openBusinessModal = () => {
    setBusinessForm({
      businessName: settings.businessName,
      lowStockThreshold: String(settings.lowStockThreshold),
    })
    setShowBusinessModal(true)
  }

  const saveBusiness = (e) => {
    e.preventDefault()
    const updated = updateSettings({
      businessName: businessForm.businessName,
      lowStockThreshold: Math.max(1, parseInt(businessForm.lowStockThreshold) || 20),
    })
    setSettings(updated)
    setShowBusinessModal(false)
    showSaveFeedback()
  }

  const openPasswordModal = () => {
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    setPasswordError('')
    setShowPasswordModal(true)
  }

  const savePassword = async (e) => {
    e.preventDefault()
    setPasswordError('')
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New passwords do not match')
      return
    }
    const user = getCurrentUser()
    if (!user?.email) {
      setPasswordError('You must be logged in to change password')
      return
    }
    const result = await changePassword(
      user.email,
      passwordForm.currentPassword,
      passwordForm.newPassword
    )
    if (result.success) {
      setShowPasswordModal(false)
      showSaveFeedback()
    } else {
      setPasswordError(result.error)
    }
  }

  const ToggleSwitch = ({ checked, onChange }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${
        checked ? 'bg-primary-600' : 'bg-slate-200'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white ring-0 transition ${
          checked ? 'translate-x-5' : 'translate-x-1'
        }`}
      />
    </button>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Settings</h1>
          <p className="text-slate-600 mt-2 text-sm sm:text-base">Configure your business preferences and account settings</p>
        </div>
        <AnimatePresence>
          {saveSuccess && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-lg font-medium"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>Settings saved</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Business Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
              <Building2 className="w-5 h-5 text-primary-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Business</h2>
          </div>
          <button
            onClick={openBusinessModal}
            className="text-primary-600 hover:text-primary-700 font-semibold text-sm"
          >
            Edit
          </button>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-slate-200">
            <div>
              <p className="text-sm font-semibold text-slate-700">Business Name</p>
              <p className="text-sm text-slate-500 mt-1">{settings.businessName}</p>
            </div>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-slate-200">
            <div>
              <p className="text-sm font-semibold text-slate-700">Currency</p>
              <p className="text-sm text-slate-500 mt-1">GHS (₵)</p>
            </div>
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-semibold text-slate-700">Low Stock Threshold</p>
              <p className="text-sm text-slate-500 mt-1">Alert when stock falls below {settings.lowStockThreshold} units</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Profile */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
              <User className="w-5 h-5 text-primary-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Profile</h2>
          </div>
          <button
            onClick={openProfileModal}
            className="text-primary-600 hover:text-primary-700 font-semibold text-sm"
          >
            Edit
          </button>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-slate-200">
            <div>
              <p className="text-sm font-semibold text-slate-700">Display Name</p>
              <p className="text-sm text-slate-500 mt-1">{settings.displayName}</p>
            </div>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-slate-200">
            <div>
              <p className="text-sm font-semibold text-slate-700">Email</p>
              <p className="text-sm text-slate-500 mt-1">{settings.email}</p>
            </div>
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-semibold text-slate-700">Phone</p>
              <p className="text-sm text-slate-500 mt-1">{settings.phone}</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Notifications */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card p-6"
      >
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
            <Bell className="w-5 h-5 text-primary-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Notifications</h2>
        </div>
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3 border-b border-slate-200 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Package className="w-4 h-4 text-slate-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-700">Low Stock Alerts</p>
                <p className="text-sm text-slate-500 mt-1">Get notified when products are running low</p>
              </div>
            </div>
            <ToggleSwitch
              checked={settings.lowStockAlerts}
              onChange={(v) => handleToggle('lowStockAlerts', v)}
            />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3 border-b border-slate-200 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <ShoppingCart className="w-4 h-4 text-slate-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-700">New Order Alerts</p>
                <p className="text-sm text-slate-500 mt-1">Notify when a new order is placed</p>
              </div>
            </div>
            <ToggleSwitch
              checked={settings.newOrderAlerts}
              onChange={(v) => handleToggle('newOrderAlerts', v)}
            />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3 border-b border-slate-200 gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-slate-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-700">Order Completion Alerts</p>
                <p className="text-sm text-slate-500 mt-1">Notify when orders are completed</p>
              </div>
            </div>
            <ToggleSwitch
              checked={settings.orderCompletionAlerts}
              onChange={(v) => handleToggle('orderCompletionAlerts', v)}
            />
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-semibold text-slate-700">Email Notifications</p>
              <p className="text-sm text-slate-500 mt-1">Receive alerts via email</p>
            </div>
            <ToggleSwitch
              checked={settings.emailNotifications}
              onChange={(v) => handleToggle('emailNotifications', v)}
            />
          </div>
        </div>
      </motion.div>

      {/* Security (placeholder) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="card p-6"
      >
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
            <Shield className="w-5 h-5 text-primary-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Security</h2>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-slate-200">
            <div>
              <p className="text-sm font-semibold text-slate-700">Password</p>
              <p className="text-sm text-slate-500 mt-1">••••••••</p>
            </div>
            <button
              onClick={openPasswordModal}
              className="text-primary-600 hover:text-primary-700 font-semibold text-sm"
            >
              Change
            </button>
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-semibold text-slate-700">Two-Factor Authentication</p>
              <p className="text-sm text-slate-500 mt-1">Add an extra layer of security</p>
            </div>
            <span className="text-sm text-slate-400">Coming soon</span>
          </div>
        </div>
      </motion.div>

      {/* Profile Edit Modal */}
      <AnimatePresence>
        {showProfileModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowProfileModal(false)}
              className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="card max-w-md w-full p-4 sm:p-6 max-h-[90vh] overflow-y-auto mx-2 sm:mx-4"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-slate-900">Edit Profile</h2>
                  <button
                    onClick={() => setShowProfileModal(false)}
                    className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <X className="w-5 h-5 text-slate-600" />
                  </button>
                </div>
                <form onSubmit={saveProfile} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Display Name</label>
                    <input
                      type="text"
                      value={profileForm.displayName}
                      onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })}
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Email</label>
                    <input
                      type="email"
                      value={profileForm.email}
                      onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Phone</label>
                    <input
                      type="tel"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowProfileModal(false)}
                      className="btn-secondary flex-1"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn-primary flex-1 flex items-center justify-center gap-2">
                      <Save className="w-4 h-4" />
                      Save
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Password Change Modal */}
      <AnimatePresence>
        {showPasswordModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPasswordModal(false)}
              className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="card max-w-md w-full p-4 sm:p-6 max-h-[90vh] overflow-y-auto mx-2 sm:mx-4"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-slate-900">Change Password</h2>
                  <button
                    onClick={() => setShowPasswordModal(false)}
                    className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <X className="w-5 h-5 text-slate-600" />
                  </button>
                </div>
                <form onSubmit={savePassword} className="space-y-4">
                  {passwordError && (
                    <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">
                      {passwordError}
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Current Password</label>
                    <input
                      type="password"
                      value={passwordForm.currentPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                      className="input-field"
                      required
                      autoComplete="current-password"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">New Password</label>
                    <input
                      type="password"
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                      className="input-field"
                      required
                      minLength={6}
                      autoComplete="new-password"
                    />
                    <p className="text-xs text-slate-500 mt-1">At least 6 characters</p>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Confirm New Password</label>
                    <input
                      type="password"
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                      className="input-field"
                      required
                      autoComplete="new-password"
                    />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowPasswordModal(false)}
                      className="btn-secondary flex-1"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn-primary flex-1 flex items-center justify-center gap-2">
                      <Save className="w-4 h-4" />
                      Update Password
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Business Edit Modal */}
      <AnimatePresence>
        {showBusinessModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowBusinessModal(false)}
              className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="card max-w-md w-full p-4 sm:p-6 max-h-[90vh] overflow-y-auto mx-2 sm:mx-4"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-slate-900">Edit Business</h2>
                  <button
                    onClick={() => setShowBusinessModal(false)}
                    className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <X className="w-5 h-5 text-slate-600" />
                  </button>
                </div>
                <form onSubmit={saveBusiness} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Business Name</label>
                    <input
                      type="text"
                      value={businessForm.businessName}
                      onChange={(e) => setBusinessForm({ ...businessForm, businessName: e.target.value })}
                      className="input-field"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Low Stock Threshold</label>
                    <input
                      type="number"
                      min="1"
                      value={businessForm.lowStockThreshold}
                      onChange={(e) => setBusinessForm({ ...businessForm, lowStockThreshold: e.target.value })}
                      className="input-field"
                      placeholder="20"
                    />
                    <p className="text-xs text-slate-500 mt-1">Products below this quantity will trigger low stock alerts</p>
                  </div>
                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowBusinessModal(false)}
                      className="btn-secondary flex-1"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn-primary flex-1 flex items-center justify-center gap-2">
                      <Save className="w-4 h-4" />
                      Save
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
