import { describeConformance, fakeServer } from '@dataplot/sdk-core/testing'
import { describe, expect, it, vi } from 'vitest'
import pkg from '../package.json' with { type: 'json' }
import { createClient, person, VERSION } from './index.ts'

const setup = (options = {}) => {
  const server = fakeServer()
  const dataplot = createClient({
    apiKey: 'dp_test',
    host: 'http://ingest.test',
    fetch: server.fetch,
    ...options,
  })
  return { server, dataplot }
}

describeConformance(
  { library: 'dataplot-server', version: VERSION, publishedVersion: pkg.version },
  (options) => {
    const dataplot = createClient(options)
    return Object.assign(dataplot.person(), { flush: () => dataplot.flush() })
  },
  // Whether to record somebody is for your own code to know: a server has no device to ask.
  ['optOut'],
)

describe('the server SDK', () => {
  it('keeps people apart, also when their requests overlap', async () => {
    const { server, dataplot } = setup()
    const ada = dataplot.person({ userId: 'ada', ip: '203.0.113.7', userAgent: 'Firefox' })
    const bob = dataplot.person('bob')
    ada.group('acme')
    bob.track('b')
    ada.track({ name: 'Invoice paid' }, { amount: 49 })
    await dataplot.shutdown()
    expect(server.events()).toMatchObject([
      { event: '$group', user_id: 'ada' },
      { event: 'b', user_id: 'bob' },
      {
        event: 'invoice_paid',
        user_id: 'ada',
        properties: { amount: 49 },
        context: {
          group_id: 'acme',
          event_name: 'Invoice paid',
          ip: '203.0.113.7',
          user_agent: 'Firefox',
          platform: 'server',
        },
      },
    ])
    expect(server.events()[1]?.context).not.toHaveProperty('group_id')
    expect(server.events()[1]).not.toHaveProperty('anonymous_id')
    expect(server.asked()).toBe(0)
  })

  it('does not let blocked properties leave', async () => {
    const { server, dataplot } = setup({ blocked: ['email'] })
    dataplot.person('ada').identify('ada', { email: 'ada@example.com', plan: 'pro' })
    await dataplot.flush()
    expect(server.events()[0]?.properties).toEqual({ plan: 'pro' })
  })

  it('never throws', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { server, dataplot } = setup()
    const somebody = dataplot.person(null as unknown as string)
    somebody.track(undefined as unknown as string)
    somebody.track('bigint', { n: 1n })
    somebody.identify(7 as unknown as string)
    person('before-initialize').track('a')
    await dataplot.shutdown()
    somebody.track('late')
    await dataplot.flush()
    expect(server.requests).toHaveLength(0)
  })
})
