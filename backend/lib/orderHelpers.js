const VALID_QUANTITY_UNITS = ['single', 'pack']
const VALID_FULFILLMENT_TYPES = ['pickup', 'delivery']
const VALID_ORDER_CHANNELS = ['in_person', 'online_call']
const VALID_PAYMENT_METHODS = ['cash', 'mobile_money', 'bank', 'credit', 'other']
const VALID_PAYMENT_STATUSES = ['unpaid', 'paid', 'partial', 'on_credit']

function normalizeUnit(unit) {
  return VALID_QUANTITY_UNITS.includes(unit) ? unit : 'single'
}

function normalizeSinglesPerPack(value, fallback = 1) {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}

function getQuantityEntered(item) {
  return item.quantityEntered ?? item.quantity
}

function getStockStatus(stockSingles) {
  if (stockSingles === 0) return 'out-of-stock'
  if (stockSingles < 20) return 'low-stock'
  return 'in-stock'
}

function getCustomerMaxCredit(customer) {
  return Number(customer?.maxCreditAmount ?? customer?.creditLimit ?? 0)
}

function usesCustomerCredit(paymentMethod, paymentStatus) {
  return paymentMethod === 'credit' || paymentStatus === 'on_credit'
}

function getUsedCredit(orders, customerId, excludeOrderId = null) {
  return (orders || []).reduce((sum, order) => {
    if (String(order.customerId) !== String(customerId)) return sum
    if (excludeOrderId != null && String(order.id) === String(excludeOrderId)) return sum
    if (order.status === 'cancelled') return sum
    if (!usesCustomerCredit(order.paymentMethod, order.paymentStatus)) return sum
    return sum + Number(order.totalAmount || 0)
  }, 0)
}

function assertCreditAllowed(customer, orderTotal, paymentMethod, paymentStatus, usedCredit = 0) {
  if (!usesCustomerCredit(paymentMethod, paymentStatus)) return null

  const maxCredit = getCustomerMaxCredit(customer)
  if (maxCredit <= 0) {
    return 'Customer has no credit limit configured. Set max credit before placing credit orders.'
  }

  const projected = Number(usedCredit) + Number(orderTotal)
  if (projected > maxCredit) {
    const available = Math.max(0, maxCredit - Number(usedCredit))
    return `Order total exceeds customer credit. Max: ₵${maxCredit.toFixed(2)}, available: ₵${available.toFixed(2)}, order: ₵${Number(orderTotal).toFixed(2)}`
  }
  return null
}

module.exports = {
  VALID_QUANTITY_UNITS,
  VALID_FULFILLMENT_TYPES,
  VALID_ORDER_CHANNELS,
  VALID_PAYMENT_METHODS,
  VALID_PAYMENT_STATUSES,
  normalizeUnit,
  normalizeSinglesPerPack,
  getQuantityEntered,
  getStockStatus,
  getCustomerMaxCredit,
  usesCustomerCredit,
  getUsedCredit,
  assertCreditAllowed,
}
