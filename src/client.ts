import { withoutBlocked } from '@dataplot/protocol/policy'
import {
  copyProperties,
  type EventInfo,
  LIMITS,
  makeEvent,
  type Properties,
  readEvent,
  Sender,
  type SenderOptions,
  uuid,
} from '@dataplot/sdk-core'

export const LIBRARY = 'dataplot-server'
/** Kept equal to `version` in package.json by a test. */
export const VERSION = '0.1.1'

export interface DataplotOptions extends SenderOptions {
  /** Properties with these names never leave your server, at any depth. */
  blocked?: string[]
  /** Sent with every event, such as `{ app_version: '1.2.0' }`. */
  context?: Properties
}
export type ConfigurableOptions = Partial<DataplotOptions>

/** Who an event is about. */
export interface Who {
  /** Your own ID for them. */
  userId?: string | undefined
  /** For people who are not signed in: any ID you can repeat, such as one from your session. */
  anonymousId?: string | undefined
  /**
   * Their address, not your server's, to look up their country. DataPlot keeps the address itself
   * only if the project's data policy says so.
   */
  ip?: string | undefined
  /** The `User-Agent` of their request, to know their browser and system. */
  userAgent?: string | undefined
}

type Emit = (who: Who, event: string, properties: unknown, context: Properties) => void

const isId = (id: unknown): id is string =>
  typeof id === 'string' && id !== '' && id.length <= LIMITS.nameLength

/** One person, for as long as you need them: usually one request. */
export class Person {
  readonly #emit: Emit
  #who: Who
  #group: Properties = {}

  /** Use `dataplot.person(…)` instead. */
  constructor(emit: Emit, who: Who) {
    this.#emit = emit
    this.#who = who
  }

  /**
   * Record that they did something. Give it an ID, or a name and description for your team too:
   *
   *     person.track('invoice_paid', { amount: 49 })
   *     person.track({ name: 'Invoice paid', description: 'The bank confirmed it' })
   */
  track(event: string | EventInfo, properties?: Properties): void {
    const read = readEvent(event, properties)
    this.#emit(this.#who, read?.id ?? '', read?.properties, { ...this.#group, ...read?.context })
  }

  /** Say who they are. What they did with this anonymous ID becomes theirs. */
  identify(userId: string, traits?: Properties): void {
    if (!isId(userId)) return
    // An anonymous ID belongs to one person.
    if (this.#who.userId && this.#who.userId !== userId) this.reset()
    this.#who = { ...this.#who, userId }
    this.#emit(this.#who, '$identify', traits, this.#group)
  }

  /** Put them in a group, such as a company. Later events of this person carry it. */
  group(groupId: string, traits?: Properties): void {
    if (!isId(groupId)) return
    this.#group = { group_id: groupId }
    this.#emit(this.#who, '$group', { ...traits, group_id: groupId }, this.#group)
  }

  /** Forget them and start a new anonymous ID. */
  reset(): void {
    this.#who = { ip: this.#who.ip, userAgent: this.#who.userAgent, anonymousId: uuid() }
    this.#group = {}
  }
}

/**
 * Sends events from a server, for many people at once. No method throws or rejects: analytics must
 * never break or slow down the app that uses it.
 */
export class DataplotServer {
  readonly #sender: Sender
  #blocked: string[]
  #context: Properties
  #closed = false

  constructor(options: DataplotOptions) {
    this.#sender = new Sender(options)
    this.#blocked = options.blocked ?? []
    this.#context = options.context ?? {}
  }

  /**
   * Who the next events are about: your own user ID, or everything you know from a request.
   *
   *     dataplot.person('user_123').track('invoice_paid', { amount: 49 })
   *     dataplot.person({ userId, ip: request.ip, userAgent: request.headers['user-agent'] })
   *
   * Without any ID it is somebody new.
   */
  person(who: string | Who = {}): Person {
    const known = typeof who === 'string' ? { userId: who } : { ...who }
    if (!isId(known.userId) && !isId(known.anonymousId)) known.anonymousId = uuid()
    return new Person((...event) => this.#emit(...event), known)
  }

  /** Send every waiting event now. */
  flush(): Promise<void> {
    return this.#sender.flush()
  }

  /** Send what is left and stop. **Call it before the process exits.** */
  async shutdown(): Promise<void> {
    this.#closed = true
    await this.#sender.close()
  }

  /** Change options later. */
  configure(options: ConfigurableOptions): void {
    this.#sender.configure(options)
    if (options.blocked) this.#blocked = options.blocked
    if (options.context) this.#context = options.context
  }

  /** Turn console logging on or off. */
  debug(on = true): void {
    this.#sender.configure({ debug: on })
  }

  #emit(who: Who, name: string, properties: unknown, context: Properties): void {
    const { log } = this.#sender
    try {
      if (!name || this.#closed) {
        log(name ? `dropped ${name}: the client was shut down` : 'dropped an event without a name')
        return
      }
      const copy = copyProperties(name, properties, log)
      if (copy === undefined) return
      const event = makeEvent(
        {
          event: name,
          userId: isId(who.userId) ? who.userId : undefined,
          anonymousId: isId(who.anonymousId) ? who.anonymousId : undefined,
          timestamp: new Date().toISOString(),
          properties: copy && withoutBlocked(copy, this.#blocked),
          context: {
            // The ingestion service turns these into a country and a browser, and then only keeps
            // what the project's data policy allows.
            ...(who.ip ? { ip: who.ip } : {}),
            ...(who.userAgent ? { user_agent: who.userAgent } : {}),
            ...this.#context,
            ...context,
            library: LIBRARY,
            library_version: VERSION,
            platform: 'server',
          },
        },
        log,
      )
      if (event) this.#sender.add(event)
    } catch (error) {
      log(error)
    }
  }
}
