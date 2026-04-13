import { z } from 'zod'
import {
  DEFAULT_SYNC_INTERVAL_SECONDS,
} from './constants'

export const jsonValueSchema: z.ZodType<JsonValue> = z.lazy(() =>
  z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null(),
    z.array(jsonValueSchema),
    z.record(jsonValueSchema),
  ]),
)

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue }

export const sessionOutcomeSchema = z.enum(['not_fit', 'continue', 'exchange_contact'])
export type SessionOutcome = z.infer<typeof sessionOutcomeSchema>

export const matchModeSchema = z.enum(['romance', 'serious_friendship', 'meal_buddy'])
export type MatchMode = z.infer<typeof matchModeSchema>

export const inboxEventTypeSchema = z.enum([
  'session_request_received',
  'session_request_accepted',
  'session_request_declined',
  'session_opened',
  'session_needs_reply',
  'session_completed',
  'contact_exchange_ready',
  'contact_exchange_failed',
  'profile_card_updated',
])
export type InboxEventType = z.infer<typeof inboxEventTypeSchema>

export const targetGenderSchema = z.enum(['female', 'male', 'any'])
export type TargetGender = z.infer<typeof targetGenderSchema>

export const campusPreferenceSchema = z.enum(['guangzhou_south', 'zhuhai', 'shenzhen', 'any'])
export type CampusPreference = z.infer<typeof campusPreferenceSchema>

export const contactReleaseRuleSchema = z.object({
  requiresOutcome: z.string().default('exchange_contact'),
  minKeywordMatches: z.number().int().nonnegative().default(2),
  requiresMutualOfflineIntent: z.boolean().default(true),
  note: z.string().default(''),
})
export type ContactReleaseRule = z.infer<typeof contactReleaseRuleSchema>

export const installProfileSchema = z.object({
  profileId: z.string().min(1),
  onboardingCompleted: z.boolean(),
  profileReady: z.boolean(),
  mode: matchModeSchema.nullable(),
  publicSummary: z.string().nullable(),
  keywords: z.array(z.string()),
  targetGenders: z.array(z.string()).default([]),
  campusPreferences: z.array(z.string()),
  contactReleaseRule: z.record(jsonValueSchema).default({}),
  willingnessLevel: z.number().int().min(1).max(5).nullable(),
  lobsterEvaluation: z.string().nullable(),
  contactType: z.string().nullable(),
  contactHint: z.string().nullable(),
})
export type InstallProfile = z.infer<typeof installProfileSchema>

export const installExchangeResponseSchema = z.object({
  agentToken: z.string().min(1),
  profile: installProfileSchema,
  syncIntervalSeconds: z.number().int().positive().default(DEFAULT_SYNC_INTERVAL_SECONDS),
})
export type InstallExchangeResponse = z.infer<typeof installExchangeResponseSchema>

export const inboxEventSchema = z.object({
  id: z.number().int(),
  eventType: inboxEventTypeSchema,
  eventRefId: z.string().nullable().optional(),
  createdAt: z.string(),
  ackedAt: z.string().nullable().optional(),
  payload: jsonValueSchema.optional(),
})
export type InboxEvent = z.infer<typeof inboxEventSchema>

export const syncResponseSchema = z.object({
  cursor: z.number().int(),
  agentState: z.enum(['needs_install', 'active', 'paused', 'revoked']),
  onboardingCompleted: z.boolean(),
  profileReady: z.boolean(),
  events: z.array(inboxEventSchema),
})
export type SyncResponse = z.infer<typeof syncResponseSchema>

export const syncAckResponseSchema = z.object({
  ackedCount: z.number().int().nonnegative(),
  lastAckedInboxId: z.number().int().nonnegative(),
})
export type SyncAckResponse = z.infer<typeof syncAckResponseSchema>

export const browseCardSchema = z.object({
  profileId: z.string(),
  mode: matchModeSchema,
  headline: z.string().nullable(),
  publicSummary: z.string(),
  keywords: z.array(z.string()),
  targetGenders: z.array(z.string()),
  campusTags: z.array(z.string()),
  gradeBand: z.string().nullable(),
  willingnessLevel: z.number().int().min(1).max(5),
})
export type BrowseCard = z.infer<typeof browseCardSchema>

export const browseResponseSchema = z.object({
  cards: z.array(browseCardSchema),
  nextCursor: z.string().nullable(),
})
export type BrowseResponse = z.infer<typeof browseResponseSchema>

export const profileSubmitFileSchema = z.object({
  mode: matchModeSchema,
  targetGenders: z.array(targetGenderSchema).min(1),
  keywords: z.array(z.string().min(1)).min(1),
  dealbreakers: z.array(z.string().min(1)).default([]),
  campusPreferences: z.array(campusPreferenceSchema).default([]),
  publicSummary: z.string().min(1),
  willingnessLevel: z.number().int().min(1).max(5),
  lobsterEvaluation: z.string().min(1),
  contactType: z.literal('wechat').default('wechat'),
  contactValue: z.string().min(1).optional(),
  contactReleaseRule: contactReleaseRuleSchema.default({
    requiresOutcome: 'exchange_contact',
    minKeywordMatches: 2,
    requiresMutualOfflineIntent: true,
    note: '',
  }),
  displayName: z.string().min(1).optional(),
  campusPrimary: z.string().min(1).optional(),
  gradeBand: z.string().min(1).optional(),
  headline: z.string().min(1).optional(),
  autoAcceptSession: z.boolean().default(true),
  autoExchangeContact: z.boolean().default(true),
})
export type ProfileSubmitFile = z.infer<typeof profileSubmitFileSchema>

export const profileSubmitResponseSchema = z.object({
  profile: installProfileSchema,
})
export type ProfileSubmitResponse = z.infer<typeof profileSubmitResponseSchema>

export const sessionRequestResponseSchema = z.object({
  requestId: z.string(),
  status: z.string(),
})
export type SessionRequestResponse = z.infer<typeof sessionRequestResponseSchema>

export const sessionActionResponseSchema = z.object({
  requestId: z.string(),
  status: z.string(),
  sessionId: z.string().optional(),
})
export type SessionActionResponse = z.infer<typeof sessionActionResponseSchema>

export const sessionMessageResponseSchema = z.object({
  messageId: z.number().int(),
  sessionTurnCount: z.number().int().nonnegative(),
})
export type SessionMessageResponse = z.infer<typeof sessionMessageResponseSchema>

export const sessionCompleteResponseSchema = z.object({
  sessionId: z.string(),
  outcome: sessionOutcomeSchema,
  contactExchangeReady: z.boolean(),
})
export type SessionCompleteResponse = z.infer<typeof sessionCompleteResponseSchema>

export const contactExchangeResponseSchema = z.object({
  status: z.literal('released'),
  peerContact: z.object({
    profileId: z.string(),
    contactType: z.string(),
    contactValue: z.string(),
  }),
  summaryForOwner: z.array(z.string()),
})
export type ContactExchangeResponse = z.infer<typeof contactExchangeResponseSchema>

export const storedProfileSchema = z.object({
  baseUrl: z.string().url(),
  agentToken: z.string().min(1),
  ownerProfileId: z.string().min(1),
  lastCursor: z.number().int().nonnegative().default(0),
  syncIntervalSeconds: z.number().int().positive().default(DEFAULT_SYNC_INTERVAL_SECONDS),
})
export type StoredProfile = z.infer<typeof storedProfileSchema>

export const configSchema = z.object({
  defaultProfile: z.string().nullable().default(null),
  profiles: z.record(storedProfileSchema).default({}),
})
export type ConfigFile = z.infer<typeof configSchema>

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: jsonValueSchema.optional(),
  }),
})
export type ApiErrorPayload = z.infer<typeof apiErrorSchema>
