import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Calendar, Plus, Clock, Package, AlertCircle, CheckCircle2, X } from 'lucide-react'

const typeConfig = {
  restock: { icon: Package, color: 'from-blue-500 to-cyan-600', bg: 'bg-blue-50', text: 'text-blue-700' },
  review: { icon: AlertCircle, color: 'from-yellow-500 to-orange-600', bg: 'bg-yellow-50', text: 'text-yellow-700' },
  meeting: { icon: Clock, color: 'from-purple-500 to-pink-600', bg: 'bg-purple-50', text: 'text-purple-700' },
  report: { icon: CheckCircle2, color: 'from-green-500 to-emerald-600', bg: 'bg-green-50', text: 'text-green-700' },
}

export default function Planner() {
  const [plans, setPlans] = useState([])
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [showAddModal, setShowAddModal] = useState(false)
  const [newPlan, setNewPlan] = useState({
    title: '',
    type: 'restock',
    date: selectedDate,
    time: '10:00',
    priority: 'medium',
    description: '',
  })

  const handleAddPlan = () => {
    if (!newPlan.title.trim()) return
    
    const plan = {
      id: Date.now(),
      ...newPlan,
      status: 'pending',
    }
    setPlans([...plans, plan])
    setNewPlan({
      title: '',
      type: 'restock',
      date: selectedDate,
      time: '10:00',
      priority: 'medium',
      description: '',
    })
    setShowAddModal(false)
  }

  const handleDeletePlan = (id) => {
    setPlans(plans.filter(plan => plan.id !== id))
  }

  const handleToggleStatus = (id) => {
    setPlans(plans.map(plan => 
      plan.id === id 
        ? { ...plan, status: plan.status === 'pending' ? 'completed' : 'pending' }
        : plan
    ))
  }

  const filteredPlans = plans.filter(plan => plan.date === selectedDate)
  const upcomingPlans = plans
    .filter(plan => plan.status === 'pending' && new Date(plan.date) >= new Date())
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 5)

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'border-l-red-500 bg-red-50'
      case 'medium': return 'border-l-yellow-500 bg-yellow-50'
      case 'low': return 'border-l-green-500 bg-green-50'
      default: return 'border-l-slate-500 bg-slate-50'
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Planner</h1>
          <p className="text-slate-600 mt-2">Manage your inventory planning and schedules</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowAddModal(true)}
          className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-lg transition-all duration-200"
        >
          <Plus className="w-5 h-5" />
          <span>Add Plan</span>
        </motion.button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar & Upcoming Plans */}
        <div className="lg:col-span-2 space-y-6">
          {/* Calendar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-6"
          >
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center">
                <Calendar className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">Select Date</h2>
            </div>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border-2 border-slate-200 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200 transition-all"
            />
          </motion.div>

          {/* Plans for Selected Date */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card p-6"
          >
            <h2 className="text-xl font-bold text-slate-900 mb-6">
              Plans for {new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </h2>
            {filteredPlans.length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500">No plans scheduled for this date</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredPlans.map((plan, index) => {
                  const config = typeConfig[plan.type]
                  const Icon = config.icon
                  return (
                    <motion.div
                      key={plan.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className={`border-l-4 ${getPriorityColor(plan.priority)} rounded-r-lg p-4 transition-all`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-4 flex-1">
                          <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${config.color} flex items-center justify-center flex-shrink-0`}>
                            <Icon className="w-6 h-6 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2 mb-1">
                              <h3 className="text-lg font-semibold text-slate-900">{plan.title}</h3>
                              <span className={`px-2 py-1 text-xs font-semibold rounded ${
                                plan.status === 'completed' 
                                  ? 'bg-green-100 text-green-700' 
                                  : 'bg-slate-100 text-slate-700'
                              }`}>
                                {plan.status}
                              </span>
                            </div>
                            <p className="text-sm text-slate-600 mb-2">{plan.description}</p>
                            <div className="flex items-center space-x-4 text-xs text-slate-500">
                              <span className="flex items-center space-x-1">
                                <Clock className="w-3 h-3" />
                                <span>{plan.time}</span>
                              </span>
                              <span className="capitalize">{plan.priority} priority</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2 ml-4">
                          <button
                            onClick={() => handleToggleStatus(plan.id)}
                            className={`p-2 rounded-lg transition-colors ${
                              plan.status === 'completed'
                                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeletePlan(plan.id)}
                            className="p-2 rounded-lg bg-red-100 text-red-700 hover:bg-red-200 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            )}
          </motion.div>
        </div>

        {/* Upcoming Plans Sidebar */}
        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="card p-6"
          >
            <h2 className="text-xl font-bold text-slate-900 mb-6">Upcoming Plans</h2>
            {upcomingPlans.length === 0 ? (
              <p className="text-slate-500 text-sm">No upcoming plans</p>
            ) : (
              <div className="space-y-3">
                {upcomingPlans.map((plan, index) => {
                  const config = typeConfig[plan.type]
                  const Icon = config.icon
                  return (
                    <motion.div
                      key={plan.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 + index * 0.1 }}
                      className="p-3 rounded-lg border border-slate-200 hover:border-primary-300 hover:bg-primary-50 transition-all cursor-pointer"
                      onClick={() => setSelectedDate(plan.date)}
                    >
                      <div className="flex items-start space-x-3">
                        <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${config.color} flex items-center justify-center flex-shrink-0`}>
                          <Icon className="w-4 h-4 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">{plan.title}</p>
                          <p className="text-xs text-slate-500 mt-1">
                            {new Date(plan.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} • {plan.time}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            )}
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="card p-6"
          >
            <h2 className="text-xl font-bold text-slate-900 mb-6">Statistics</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
                <span className="text-sm text-slate-600">Total Plans</span>
                <span className="text-lg font-bold text-slate-900">{plans.length}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-green-50">
                <span className="text-sm text-green-700">Completed</span>
                <span className="text-lg font-bold text-green-700">
                  {plans.filter(p => p.status === 'completed').length}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-yellow-50">
                <span className="text-sm text-yellow-700">Pending</span>
                <span className="text-lg font-bold text-yellow-700">
                  {plans.filter(p => p.status === 'pending').length}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-red-50">
                <span className="text-sm text-red-700">High Priority</span>
                <span className="text-lg font-bold text-red-700">
                  {plans.filter(p => p.priority === 'high' && p.status === 'pending').length}
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Add Plan Modal */}
      <AnimatePresence>
        {showAddModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="fixed inset-0 bg-black/50 z-50"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
              <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6 border-b border-slate-200">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold text-slate-900">Add New Plan</h2>
                    <button
                      onClick={() => setShowAddModal(false)}
                      className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                    >
                      <X className="w-5 h-5 text-slate-600" />
                    </button>
                  </div>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Title</label>
                    <input
                      type="text"
                      value={newPlan.title}
                      onChange={(e) => setNewPlan({ ...newPlan, title: e.target.value })}
                      placeholder="Enter plan title"
                      className="w-full px-4 py-2.5 rounded-lg border-2 border-slate-200 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Type</label>
                    <select
                      value={newPlan.type}
                      onChange={(e) => setNewPlan({ ...newPlan, type: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-lg border-2 border-slate-200 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200 transition-all"
                    >
                      <option value="restock">Restock</option>
                      <option value="review">Review</option>
                      <option value="meeting">Meeting</option>
                      <option value="report">Report</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Date</label>
                      <input
                        type="date"
                        value={newPlan.date}
                        onChange={(e) => setNewPlan({ ...newPlan, date: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-lg border-2 border-slate-200 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Time</label>
                      <input
                        type="time"
                        value={newPlan.time}
                        onChange={(e) => setNewPlan({ ...newPlan, time: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-lg border-2 border-slate-200 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200 transition-all"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Priority</label>
                    <select
                      value={newPlan.priority}
                      onChange={(e) => setNewPlan({ ...newPlan, priority: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-lg border-2 border-slate-200 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200 transition-all"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Description</label>
                    <textarea
                      value={newPlan.description}
                      onChange={(e) => setNewPlan({ ...newPlan, description: e.target.value })}
                      placeholder="Enter plan description"
                      rows="3"
                      className="w-full px-4 py-2.5 rounded-lg border-2 border-slate-200 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-200 transition-all resize-none"
                    />
                  </div>
                </div>
                <div className="p-6 border-t border-slate-200 flex justify-end space-x-3">
                  <button
                    onClick={() => setShowAddModal(false)}
                    className="px-6 py-2.5 rounded-lg border-2 border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddPlan}
                    className="px-6 py-2.5 rounded-lg bg-gradient-to-r from-primary-600 to-primary-700 text-white transition-all font-medium"
                  >
                    Add Plan
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
