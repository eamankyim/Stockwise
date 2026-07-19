const { getCustomers, createCustomer } = require('../../../lib/db')
const { cors, handleError, sendSuccess, rateLimit, requestLogger, logger } = require('../../../lib/middleware')

async function handler(req, res) {
  try {
    logger.debug('Customers API handler started', {
      method: req.method,
      url: req.url,
      hasBody: !!req.body
    })

    requestLogger(req, res)
    if (cors(req, res)) return
    if (rateLimit(req, res)) return

    logger.debug('Routing request', { method: req.method })
    switch (req.method) {
      case 'GET':
        await handleGet(req, res)
        break
      case 'POST':
        await handlePost(req, res)
        break
      default:
        logger.warn('Method not allowed', { method: req.method })
        if (!res.headersSent) {
          res.setHeader('Allow', ['GET', 'POST'])
          res.status(405).json({ success: false, error: `Method ${req.method} not allowed` })
        }
    }
  } catch (error) {
    logger.error('Unhandled error in customers handler', {
      error: error.message,
      stack: error.stack,
      method: req.method
    })
    handleError(res, error)
  }
}

module.exports = handler
module.exports.default = handler

async function handleGet(req, res) {
  if (res.headersSent) return
  try {
    logger.debug('Fetching customers')
    const customers = await getCustomers()
    logger.debug('Customers fetched', { count: customers?.length || 0 })
    sendSuccess(res, customers)
  } catch (error) {
    logger.error('Error in handleGet', { error: error.message })
    handleError(res, error)
  }
}

async function handlePost(req, res) {
  if (res.headersSent) return
  
  try {
    logger.debug('Processing customer creation', {
      body: req.body,
      hasBusinessName: !!req.body?.businessName
    })

    const {
      businessName,
      contactPerson,
      phone,
      email,
      address,
      creditLimit,
      customerType,
      region,
      location,
      market,
      minCreditAmount,
      maxCreditAmount,
      status,
    } = req.body

    // Validation
    const missingFields = []
    if (!businessName) missingFields.push('businessName')
    if (!contactPerson) missingFields.push('contactPerson')
    if (!phone) missingFields.push('phone')
    if (!email) missingFields.push('email')
    if (!address) missingFields.push('address')
    if (maxCreditAmount === undefined && creditLimit === undefined) missingFields.push('maxCreditAmount')

    if (missingFields.length > 0) {
      logger.warn('Validation failed', { missingFields })
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        missingFields
      })
    }

    const creditMax = maxCreditAmount !== undefined ? Number(maxCreditAmount) : Number(creditLimit)
    const creditMin = minCreditAmount !== undefined ? Number(minCreditAmount) : 0

    if (!['local', 'international', undefined].includes(customerType)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid customerType. Must be: local or international',
      })
    }

    if (creditMin < 0 || creditMax < creditMin) {
      return res.status(400).json({
        success: false,
        error: 'Credit range must be non-negative and maxCreditAmount must be greater than or equal to minCreditAmount',
      })
    }

    const newCustomer = {
      businessName,
      contactPerson,
      phone,
      email,
      address,
      creditLimit: creditMax,
      customerType: customerType || 'local',
      region: region || '',
      location: location || '',
      market: market || '',
      minCreditAmount: creditMin,
      maxCreditAmount: creditMax,
      status: status || 'active',
    }

    logger.debug('Creating customer', { businessName, email })
    const createdCustomer = await createCustomer(newCustomer)
    logger.debug('Customer created', { id: createdCustomer?.id })
    sendSuccess(res, createdCustomer, 201)
  } catch (error) {
    logger.error('Error in handlePost', {
      error: error.message,
      code: error.code,
      body: req.body
    })
    handleError(res, error)
  }
}
