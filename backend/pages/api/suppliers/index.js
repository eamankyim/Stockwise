const { getSuppliers, createSupplier } = require('../../../lib/db')
const { cors, handleError, sendSuccess, rateLimit, requestLogger, logger } = require('../../../lib/middleware')

const SUPPLIER_CATEGORIES = ['wholesaler', 'distributor', 'manufacturer', 'broker', 'other']

async function handler(req, res) {
  // Wrap everything in try-catch to ensure we always return a JSON response
  try {
    logger.debug('Suppliers API handler started', {
      method: req.method,
      url: req.url,
      hasBody: !!req.body,
      bodyKeys: req.body ? Object.keys(req.body) : []
    })

    // Ensure response is always JSON, even on unexpected errors
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'application/json')
    }

    requestLogger(req, res)
    
    // Handle CORS preflight
    if (cors(req, res)) {
      logger.debug('CORS preflight handled, returning early')
      return
    }
    
    // Handle rate limiting
    if (rateLimit(req, res)) {
      logger.debug('Rate limit exceeded, returning early')
      return
    }

    // Handle method routing
    logger.debug('Routing request', { method: req.method })
    switch (req.method) {
      case 'GET':
        logger.debug('Handling GET request')
        await handleGet(req, res)
        break
      case 'POST':
        logger.debug('Handling POST request')
        await handlePost(req, res)
        break
      default:
        logger.warn('Method not allowed', { method: req.method })
        if (!res.headersSent) {
          res.setHeader('Allow', ['GET', 'POST'])
          res.status(405).json({ success: false, error: `Method ${req.method} not allowed` })
        }
    }
    
    logger.debug('Suppliers API handler completed', { method: req.method })
  } catch (error) {
    // Ensure we always send an error response, even if something went wrong
    logger.error('Unhandled error in suppliers handler', {
      error: error.message,
      stack: error.stack,
      code: error.code,
      method: req.method
    })
    
    if (!res.headersSent) {
      handleError(res, error)
    } else {
      // If headers were already sent, log the error but can't send response
      logger.error('Error after response sent', {
        error: error.message,
        method: req.method
      })
    }
  }
}

// Export for Next.js API routes
module.exports = handler
module.exports.default = handler

async function handleGet(req, res) {
  if (res.headersSent) {
    logger.warn('handleGet: Response already sent, skipping')
    return
  }
  
  try {
    logger.debug('Fetching suppliers from database')
    const suppliers = await getSuppliers()
    logger.debug('Suppliers fetched successfully', { count: suppliers?.length || 0 })
    sendSuccess(res, suppliers)
  } catch (error) {
    logger.error('Error in handleGet', {
      error: error.message,
      code: error.code,
      stack: error.stack
    })
    handleError(res, error)
  }
}

async function handlePost(req, res) {
  if (res.headersSent) {
    logger.warn('handlePost: Response already sent, skipping')
    return
  }
  
  try {
    logger.debug('Processing POST request', {
      body: req.body,
      contentType: req.headers['content-type']
    })

    const { name, contactPerson, phone, email, address, supplierCategory, region, location, market, religion } = req.body

    // Validation
    const missingFields = []
    if (!name) missingFields.push('name')
    if (!contactPerson) missingFields.push('contactPerson')
    if (!phone) missingFields.push('phone')
    if (!email) missingFields.push('email')
    if (!address) missingFields.push('address')

    if (missingFields.length > 0) {
      logger.warn('Validation failed: Missing required fields', { missingFields })
      if (!res.headersSent) {
        return res.status(400).json({
          success: false,
          error: 'Missing required fields',
          missingFields
        })
      }
      return
    }

    if (supplierCategory && !SUPPLIER_CATEGORIES.includes(supplierCategory)) {
      return res.status(400).json({
        success: false,
        error: `Invalid supplierCategory. Must be one of: ${SUPPLIER_CATEGORIES.join(', ')}`,
      })
    }

    const newSupplier = {
      name,
      supplierCategory: supplierCategory || 'wholesaler',
      contactPerson,
      phone,
      email,
      address,
      region: region || '',
      location: location || '',
      market: market || '',
      religion: religion || '',
    }

    logger.debug('Creating supplier', {
      name,
      email,
      phone: phone.substring(0, 3) + '***' // Partial phone for logging
    })

    const createdSupplier = await createSupplier(newSupplier)
    
    logger.debug('Supplier created successfully', {
      id: createdSupplier?.id,
      name: createdSupplier?.name
    })

    if (!res.headersSent) {
      sendSuccess(res, createdSupplier, 201)
    }
  } catch (error) {
    logger.error('Error in handlePost', {
      error: error.message,
      code: error.code,
      stack: error.stack,
      body: req.body
    })
    handleError(res, error)
  }
}
