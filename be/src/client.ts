import { hc } from 'hono/client'
import type { AppType } from './index'

// Pre-compute the client type inside `be` using `be`'s own `hono` package
const client = hc<AppType>('')
export type Client = typeof client

export const hcWithType = (...args: Parameters<typeof hc>): Client =>
  hc<AppType>(...args)
