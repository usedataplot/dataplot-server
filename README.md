<p align="center">
  <a href="https://github.com/usedataplot/dataplot-server">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/usedataplot/dataplot-server/main/.github/assets/logo-on-dark.png">
      <img alt="DataPlot" src="https://raw.githubusercontent.com/usedataplot/dataplot-server/main/.github/assets/logo-on-light.png" width="260">
    </picture>
  </a>
</p>

<h1 align="center">DataPlot for servers</h1>

<p align="center">Record what happens in your backend, such as payments and jobs. For Node.js and Bun.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@usedataplot/server"><img alt="npm version" src="https://img.shields.io/npm/v/@usedataplot/server?style=flat-square&color=5e6ad2&labelColor=1f2937"></a>
  <a href="https://github.com/usedataplot/dataplot-server/actions/workflows/ci.yml"><img alt="Tests" src="https://img.shields.io/github/actions/workflow/status/usedataplot/dataplot-server/ci.yml?branch=main&style=flat-square&label=tests&labelColor=1f2937"></a>
  <a href="https://www.npmjs.com/package/@usedataplot/server?activeTab=dependencies"><img alt="No dependencies" src="https://img.shields.io/badge/dependencies-0-5e6ad2?style=flat-square&labelColor=1f2937"></a>
  <a href="https://github.com/usedataplot/dataplot-server/blob/main/LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-5e6ad2?style=flat-square&labelColor=1f2937"></a>
</p>

> **Early days.** DataPlot is in development and not open to everybody yet. Until 1.0, a new minor version
> may change the API. The [changelog](https://github.com/usedataplot/dataplot-server/blob/main/CHANGELOG.md) says what to do then.

- **Made for many people at once.** Every event says who it is about, so requests never mix.
- **Out of the way.** Events are sent in batches in the background, and no method throws.
- **Reliable.** Failed requests are retried, and events are never counted twice.
- **No dependencies.** Written in TypeScript. Needs Node.js 24 or later, or Bun.

## Install

```sh
npm install @usedataplot/server
```

## Quick start

The key and the host are on the setup page of your project.

```ts
import { initialize, person, shutdown } from '@usedataplot/server'

initialize({ apiKey: process.env.DATAPLOT_KEY ?? '', host: 'https://…' })

person('user_123').track('invoice_paid', { amount: 49 })

process.on('SIGTERM', async () => {
  await shutdown() // or the last events are lost
  process.exit()
})
```

There is a [small server](https://github.com/usedataplot/dataplot-server/blob/main/example/server.ts) to try it in.

## Who did it

A server works for many people at once, so every event says who it is about.

```ts
const who = person({
  userId: request.user.id,
  ip: request.ip,
  userAgent: request.headers['user-agent'],
})
who.track({ name: 'Checkout completed', description: 'The payment went through' })
```

`ip` and `userAgent` are the person's, not your server's. DataPlot reads the country, browser and
system from them, and stores the address itself only if the project's data policy says so.

**Consent is yours to check here.** A server cannot ask anybody, so track only what you may.
Somebody whose country is not known gets the project's rules for Europe.

## Methods

| Method | Does |
|---|---|
| `person(who)` | Who the next events are about: a user ID, or `{ userId, anonymousId, ip, userAgent }` |
| `.track(event, properties?)` | Records an event, by ID or as `{ id, name, description, properties }` |
| `.identify(userId, traits?)` | Says more about them |
| `.group(groupId, traits?)` | Puts them in a group |
| `flush()` | Sends everything waiting now |
| `shutdown()` | Sends what is left and stops |
| `configure(options)`, `debug(on?)` | Changes options, or logs to the console |

`createClient(options)` gives a client of your own, with the same methods. None of them throws.

## Options

| Option | Default | |
|---|---|---|
| `apiKey` | required | A project's write key. It can only send events |
| `host` | required | The address events are sent to. The setup page in DataPlot shows yours |
| `blocked` | `[]` | Properties with these names never leave your server, at any depth |
| `context` | | Sent with every event, such as `{ app_version: '1.2.0' }` |
| `flushAt` | `20` | Send once this many events are waiting (at most 500) |
| `flushInterval` | `5000` | Send waiting events after this many milliseconds |
| `maxQueueSize` | `1000` | Most events kept while offline; the oldest are dropped first |
| `timeout` | `10000` | Milliseconds before a request is abandoned and retried |
| `debug` | `false` | Log to the console |
| `fetch` | global `fetch` | The function to send with |

## How it sends

- Sends batches of up to 500 events to `POST {host}/v1/events`.
- Retries `5xx`, `408`, `429` (after `Retry-After`) and network errors with exponential
  backoff and jitter, keeping each event's `event_id` so the server can deduplicate.
  `413` splits the batch, `401` stops sending until `configure` gives a new key, `402`
  drops the batch and pauses for five minutes, and other `4xx` drop it.
- Waiting events are only in memory, and its timers do not keep the process alive.

## Other platforms

There are SDKs for [browsers](https://github.com/usedataplot/dataplot-web), [React
Native](https://github.com/usedataplot/dataplot-react-native),
[Swift](https://github.com/usedataplot/dataplot-swift),
[Kotlin](https://github.com/usedataplot/dataplot-kotlin),
[Flutter](https://github.com/usedataplot/dataplot-flutter),
[Python](https://github.com/usedataplot/dataplot-python),
[Go](https://github.com/usedataplot/dataplot-go), [PHP](https://github.com/usedataplot/dataplot-php),
[Ruby](https://github.com/usedataplot/dataplot-ruby),
[Java](https://github.com/usedataplot/dataplot-java),
[.NET](https://github.com/usedataplot/dataplot-dotnet),
[Unity](https://github.com/usedataplot/dataplot-unity) and [Unreal
Engine](https://github.com/usedataplot/dataplot-unreal) too.

## Help and contributing

Found a bug, or missing something? [Open an issue](https://github.com/usedataplot/dataplot-server/issues).
Pull requests are welcome: [how to contribute](https://github.com/usedataplot/dataplot-server/blob/main/CONTRIBUTING.md).
What changed in each version is in the
[changelog](https://github.com/usedataplot/dataplot-server/blob/main/CHANGELOG.md).

## License

[MIT](https://github.com/usedataplot/dataplot-server/blob/main/LICENSE)
