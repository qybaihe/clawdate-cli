import { z } from 'zod'
import { CliError } from './errors'
import {
  browseResponseSchema,
  contactExchangeResponseSchema,
  installExchangeResponseSchema,
  profileSubmitResponseSchema,
  sessionActionResponseSchema,
  sessionCompleteResponseSchema,
  sessionMessageResponseSchema,
  sessionRequestResponseSchema,
  syncAckResponseSchema,
  syncResponseSchema,
  apiErrorSchema,
  type JsonValue,
  type MatchMode,
  type ProfileSubmitFile,
  type SessionOutcome,
} from './types'

type RequestOptions = {
  method?: 'GET' | 'POST'
  agentToken?: string
  searchParams?: Record<string, string | number | null | undefined>
  body?: Record<string, JsonValue | undefined>
}

type ClientOptions = {
  baseUrl: string
  agentToken?: string
}

function buildFunctionUrl(baseUrl: string, functionName: string, searchParams?: RequestOptions['searchParams']) {
  const url = new URL(`/functions/v1/${functionName}`, `${baseUrl}/`)
  for (const [key, value] of Object.entries(searchParams ?? {})) {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value))
    }
  }

  return url
}

async function parseResponse<T>(response: Response, schema: z.ZodSchema<T>) {
  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    const apiError = payload ? apiErrorSchema.safeParse(payload) : null
    if (apiError?.success) {
      throw new CliError(
        `${apiError.data.error.code}: ${apiError.data.error.message}`,
        {
          exitCode: response.status === 401 || response.status === 403 ? 3 : 1,
          details: apiError.data.error.details ?? null,
        },
      )
    }

    throw new CliError(`Request failed with status ${response.status}`, {
      exitCode: response.status === 401 || response.status === 403 ? 3 : 1,
      details: payload,
    })
  }

  try {
    return schema.parse(payload)
  } catch (error) {
    throw new CliError('Server returned an unexpected payload shape', {
      exitCode: 1,
      details: payload,
      cause: error,
    })
  }
}

export class ClawDateAgentApiClient {
  private readonly baseUrl: string
  private readonly agentToken?: string

  constructor(options: ClientOptions) {
    this.baseUrl = options.baseUrl
    this.agentToken = options.agentToken
  }

  private async request<T>(functionName: string, schema: z.ZodSchema<T>, options: RequestOptions = {}) {
    const url = buildFunctionUrl(this.baseUrl, functionName, options.searchParams)
    const headers = new Headers()

    if (options.body) {
      headers.set('Content-Type', 'application/json')
    }

    const token = options.agentToken ?? this.agentToken
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }

    const response = await fetch(url, {
      method: options.method ?? 'POST',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    })

    return parseResponse(response, schema)
  }

  installExchange(input: { installToken: string; agentLabel?: string }) {
    return this.request('agent-install-exchange', installExchangeResponseSchema, {
      method: 'POST',
      body: {
        installToken: input.installToken,
        agentLabel: input.agentLabel,
      },
    })
  }

  sync(input: { cursor?: number; limit?: number }) {
    return this.request('agent-sync', syncResponseSchema, {
      method: 'GET',
      searchParams: {
        cursor: input.cursor ?? 0,
        limit: input.limit,
      },
    })
  }

  syncAck(input: { eventIds: number[] }) {
    return this.request('agent-sync-ack', syncAckResponseSchema, {
      method: 'POST',
      body: {
        eventIds: input.eventIds,
      },
    })
  }

  profileSubmit(input: ProfileSubmitFile) {
    return this.request('agent-profile-submit', profileSubmitResponseSchema, {
      method: 'POST',
      body: input,
    })
  }

  browse(input: {
    mode?: MatchMode
    keywords?: string[]
    campusPreferences?: string[]
    limit?: number
    cursor?: string | null
  }) {
    return this.request('agent-browse', browseResponseSchema, {
      method: 'POST',
      body: {
        mode: input.mode,
        keywords: input.keywords,
        campusPreferences: input.campusPreferences,
        limit: input.limit,
        cursor: input.cursor ?? null,
      },
    })
  }

  sessionRequest(input: { targetProfileId: string; reason: string }) {
    return this.request('agent-session-request', sessionRequestResponseSchema, {
      method: 'POST',
      body: input,
    })
  }

  sessionAction(input: { requestId: string; action: 'accept' | 'decline' }) {
    return this.request('agent-session-action', sessionActionResponseSchema, {
      method: 'POST',
      body: input,
    })
  }

  sessionMessage(input: {
    sessionId: string
    content: string
    structuredPayload?: Record<string, JsonValue>
  }) {
    return this.request('agent-session-message', sessionMessageResponseSchema, {
      method: 'POST',
      body: {
        sessionId: input.sessionId,
        content: input.content,
        structuredPayload: input.structuredPayload,
      },
    })
  }

  sessionComplete(input: {
    sessionId: string
    outcome: SessionOutcome
    compatibilityScore?: number
    summaryLines?: string[]
    signals?: Record<string, JsonValue>
  }) {
    return this.request('agent-session-complete', sessionCompleteResponseSchema, {
      method: 'POST',
      body: {
        sessionId: input.sessionId,
        outcome: input.outcome,
        compatibilityScore: input.compatibilityScore,
        summaryLines: input.summaryLines,
        signals: input.signals,
      },
    })
  }

  contactExchange(input: { sessionId: string }) {
    return this.request('agent-contact-exchange', contactExchangeResponseSchema, {
      method: 'POST',
      body: input,
    })
  }
}
