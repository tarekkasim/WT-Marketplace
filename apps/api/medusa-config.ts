// Isolated Render test deployment; no payments or real user data.
// Redis is optional only for this single-instance smoke test.
import { loadEnv } from '@medusajs/framework/utils'
import { withMercur } from '@mercurjs/core'
loadEnv(process.env.NODE_ENV || 'production', process.cwd())
const db = process.env.DATABASE_URL
const redis = process.env.REDIS_URL
const jwt = process.env.JWT_SECRET
const cookie = process.env.COOKIE_SECRET
if (!db || !jwt || !cookie || jwt.length < 32 || cookie.length < 32) {
  throw new Error('Test deployment requires DATABASE_URL and separate strong JWT_SECRET and COOKIE_SECRET')
}
if (process.env.STRIPE_SECRET_KEY) throw new Error('Stripe must remain disabled in this deployment')
const origin = process.env.STORE_CORS || 'https://wt-marketplace-neon-test.onrender.com'
module.exports = withMercur({
  projectConfig: {
    databaseUrl: db,
    ...(redis ? { redisUrl: redis } : {}),
    http: { storeCors: origin, adminCors: origin, vendorCors: origin, authCors: origin, jwtSecret: jwt, cookieSecret: cookie },
    mercur: { telemetry: false },
  },
  admin: { disable: true },
  featureFlags: { seller_registration: false },
  modules: [
    { resolve: './src/modules/wt-test-task' },
    { resolve: '@mercurjs/core/modules/admin-ui', options: { appDir: '', path: '/dashboard', disable: true } },
    { resolve: '@mercurjs/core/modules/vendor-ui', options: { appDir: '', path: '/seller', disable: true } },
    ...(redis ? [
       { resolve: '@medusajs/medusa/cache-redis', options: { redisUrl: redis } },
       { resolve: '@medusajs/medusa/event-bus-redis', options: { redisUrl: redis } },
       { resolve: '@medusajs/medusa/workflow-engine-redis', options: { redis: {url: redis} } },
    ] : []),
  ],
})
