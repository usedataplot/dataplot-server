import {
  type ConfigurableOptions,
  type DataplotOptions,
  DataplotServer,
  type Person,
  type Who,
} from './client.ts'

export type { EventInfo, Properties } from '@dataplot/sdk-core'
export {
  type ConfigurableOptions,
  type DataplotOptions,
  type DataplotServer,
  type Person,
  VERSION,
  type Who,
} from './client.ts'

/** A client of your own, for when one per app is not enough (several projects, tests). */
export const createClient = (options: DataplotOptions): DataplotServer =>
  new DataplotServer(options)

let shared: DataplotServer | undefined

function client(method: string): DataplotServer | undefined {
  if (!shared) console.warn(`[dataplot] call initialize before ${method}`)
  return shared
}

/** Starts the shared client that `person` and the rest use. Do it once, where your app starts. */
export function initialize(options: DataplotOptions): DataplotServer {
  if (shared) shared.configure(options)
  else shared = createClient(options)
  return shared
}

/** Before `initialize` there is nowhere to send to. Then this one drops everything. */
const nowhere = new DataplotServer({ apiKey: 'none', host: 'none' })
void nowhere.shutdown()

/**
 * Who the next events are about: your own user ID, or everything you know from a request.
 *
 *     person('user_123').track('invoice_paid', { amount: 49 })
 *     person({ userId, ip: request.ip, userAgent: request.headers['user-agent'] })
 */
export const person = (who?: string | Who): Person => (client('person') ?? nowhere).person(who)
/** Send every waiting event now. */
export const flush = async (): Promise<void> => client('flush')?.flush()
/** Send what is left and stop. **Call it before the process exits.** */
export const shutdown = async (): Promise<void> => client('shutdown')?.shutdown()
/** Change options after `initialize`. */
export const configure = (options: ConfigurableOptions): void =>
  client('configure')?.configure(options)
/** Log what the SDK does to the console. */
export const debug = (on?: boolean): void => client('debug')?.debug(on)
