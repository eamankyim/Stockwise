/** @type {import('next').NextConfig} */
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)
const corsOrigin = allowedOrigins[0] || ''

const nextConfig = {
  reactStrictMode: true,
  async headers() {
    const apiHeaders = [
      { key: 'Access-Control-Allow-Methods', value: 'GET,OPTIONS,PATCH,DELETE,POST,PUT' },
      { key: 'Access-Control-Allow-Headers', value: 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version' },
    ]
    if (corsOrigin) {
      apiHeaders.push({ key: 'Access-Control-Allow-Credentials', value: 'true' })
      apiHeaders.push({ key: 'Access-Control-Allow-Origin', value: corsOrigin })
    }
    return [{ source: '/api/:path*', headers: apiHeaders }]
  },
}

module.exports = nextConfig
