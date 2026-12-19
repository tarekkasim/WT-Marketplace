// Read-only WorkTasker Connect sandbox smoke check. No charges, transfers or payouts.
const assert = require('node:assert/strict')
const PLATFORM = 'acct_1UoHW9C8Q9M2HmEg'
const RUNNER = 'acct_1UoHgLC8Q9n4KNWe'
async function check(env = process.env, fetcher = fetch) {
  const key = env.WT_STRIPE_TEST_SECRET_KEY
  if (env.WT_STRIPE_TEST_ENABLED !== 'true' || typeof key !== 'string' || !/^(sk|rk)_test_[A-Za-z0-9_]+$/.test(key)) {
    throw new Error('Stripe sandbox disabled or test key invalid')
  }
  async function get(path) {
    const response = await fetcher('https://api.stripe.com/v1/' + path, {
      method: 'GET', headers: { Authorization: 'Bearer ' + key },
      redirect: 'error', signal: AbortSignal.timeout(15000)
    })
    if (!response.ok) throw new Error('Stripe sandbox read failed')
    return response.json()
  }
  const balance = await get('balance')
  if (balance.object !== 'balance' || balance.livemode !== false) throw new Error('Unexpected non-sandbox balance')
  const platform = await get('account')
  if (platform.object !== 'account' || platform.id !== PLATFORM) throw new Error('Wrong Stripe platform')
  const runner = await get('accounts/' + RUNNER)
  if (runner.object !== 'account' || runner.id !== RUNNER || runner.country !== 'SE') throw new Error('Wrong Stripe test runner')
  return {
    ready: true, mode: 'stripe_test', platformMatches: true, runnerMatches: true,
    runnerPayoutsEnabled: runner.payouts_enabled === true,
    runnerChargesEnabled: runner.charges_enabled === true,
    runnerTransfersActive: runner.capabilities?.transfers === 'active'
  }
}
async function selfTest() {
  const env = { WT_STRIPE_TEST_ENABLED: 'true', WT_STRIPE_TEST_SECRET_KEY: 'sk_test_fake' }
  let calls = []
  const mock = async (url, opts) => {
    calls.push(url)
    assert.equal(opts.method, 'GET')
    assert.equal(opts.redirect, 'error')
    const data = url.endsWith('/balance') ? { object: 'balance', livemode: false }
      : url.endsWith('/account') ? { object: 'account', id: PLATFORM }
      : { object: 'account', id: RUNNER, country: 'SE', payouts_enabled: false, capabilities: { transfers: 'pending' } }
    return { ok: true, json: async () => data }
  }
  for (const key of [undefined, 'sk_live_fake', 'rk_live_fake', 'pk_test_fake']) {
    await assert.rejects(check({ ...env, WT_STRIPE_TEST_SECRET_KEY: key }, mock))
  }
  await assert.rejects(check({ ...env, WT_STRIPE_TEST_ENABLED: 'false' }, mock))
  assert.equal(calls.length, 0)
  const result = await check(env, mock)
  assert.equal(calls.length, 3)
  assert.equal(result.ready, true)
  assert.equal(result.runnerPayoutsEnabled, false)
  assert.equal(result.runnerTransfersActive, false)
  assert.equal(JSON.stringify(result).includes('sk_test_fake'), false)
  await assert.rejects(check(env, async () => ({ ok: true, json: async () => ({ object: 'balance', livemode: true }) })))
  await assert.rejects(check(env, async (url, opts) => url.endsWith('/account')
    ? { ok: true, json: async () => ({ object: 'account', id: 'acct_other' }) } : mock(url, opts)))
  await assert.rejects(check(env, async () => ({ ok: false })))
  console.log('WorkTasker Stripe read-only sandbox smoke self-test passed')
}
if (require.main === module) {
  (process.argv.includes('--self-test') ? selfTest() : check().then(result => console.log(JSON.stringify(result))))
    .catch(() => { console.error('WorkTasker Stripe sandbox check failed'); process.exitCode = 1 })
}
module.exports = { check }
