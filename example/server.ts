// DATAPLOT_KEY=dp_… DATAPLOT_HOST=https://… bun run example
import { createServer } from 'node:http'
import { initialize, person, shutdown } from '@usedataplot/server'

const { DATAPLOT_KEY, DATAPLOT_HOST, PORT = '3000' } = process.env
if (!DATAPLOT_KEY || !DATAPLOT_HOST) throw new Error('Set DATAPLOT_KEY and DATAPLOT_HOST')

initialize({ apiKey: DATAPLOT_KEY, host: DATAPLOT_HOST, debug: true })

const server = createServer((request, response) => {
  // Use the ID of whoever is signed in here.
  const visitor = person({
    userId: 'user_123',
    ip: request.socket.remoteAddress,
    userAgent: request.headers['user-agent'],
  })
  visitor.track({ name: 'Invoice opened', properties: { path: request.url } })
  response.end('Recorded. The console shows when it is sent.\n')
})

server.listen(Number(PORT), () => console.log(`Open http://localhost:${PORT}`))

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, async () => {
    server.close()
    await shutdown() // or the last events are lost
    process.exit()
  })
}
