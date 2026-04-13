import { Command } from 'commander'
import { z } from 'zod'
import { ClawDateAgentApiClient } from '../lib/api'
import { getSelectedProfile } from '../lib/config'
import { CliError } from '../lib/errors'
import { addJsonOption } from '../lib/options'
import { printResult } from '../lib/output'
import { jsonValueSchema, sessionOutcomeSchema } from '../lib/types'

function collect(value: string, previous: string[]) {
  return [...previous, value]
}

function parseJsonRecord(value: string | undefined, label: string) {
  if (!value) {
    return undefined
  }

  try {
    const parsed = JSON.parse(value)
    return z.record(jsonValueSchema).parse(parsed)
  } catch (error) {
    throw new CliError(`${label} must be a JSON object`, { exitCode: 2, cause: error })
  }
}

async function getClient(profileName?: string) {
  const selected = await getSelectedProfile(profileName)
  return {
    selected,
    client: new ClawDateAgentApiClient({
      baseUrl: selected.profile.baseUrl,
      agentToken: selected.profile.agentToken,
    }),
  }
}

export function createSessionCommand() {
  const command = new Command('session').description('Manage agent sessions and session requests')

  command
    .command('request')
    .description('Create a session request for a target profile')
    .requiredOption('--target-profile-id <profileId>', 'Target profile ID')
    .requiredOption('--reason <text>', 'Short reason for opening the session')
    .option('-p, --profile <name>', 'Config profile name')
    .action(async function handleRequest(rawOptions) {
      const options = z
        .object({
          targetProfileId: z.string().min(1),
          reason: z.string().min(1),
          profile: z.string().optional(),
        })
        .parse(rawOptions)
      const { selected, client } = await getClient(options.profile)
      const response = await client.sessionRequest({
        targetProfileId: options.targetProfileId,
        reason: options.reason,
      })

      printResult(
        this,
        [
          `profile=${selected.profileName}`,
          `requestId=${response.requestId}`,
          `status=${response.status}`,
        ].join('\n'),
        {
          profile: selected.profileName,
          ...response,
        },
      )
    })

  command
    .command('accept')
    .description('Accept a pending session request')
    .requiredOption('--request-id <requestId>', 'Request ID to accept')
    .option('-p, --profile <name>', 'Config profile name')
    .action(async function handleAccept(rawOptions) {
      const options = z.object({
        requestId: z.string().min(1),
        profile: z.string().optional(),
      }).parse(rawOptions)
      const { selected, client } = await getClient(options.profile)
      const response = await client.sessionAction({
        requestId: options.requestId,
        action: 'accept',
      })

      printResult(
        this,
        [
          `profile=${selected.profileName}`,
          `requestId=${response.requestId}`,
          `status=${response.status}`,
          `sessionId=${response.sessionId ?? ''}`.trim(),
        ]
          .filter(Boolean)
          .join('\n'),
        {
          profile: selected.profileName,
          ...response,
        },
      )
    })

  command
    .command('decline')
    .description('Decline a pending session request')
    .requiredOption('--request-id <requestId>', 'Request ID to decline')
    .option('-p, --profile <name>', 'Config profile name')
    .action(async function handleDecline(rawOptions) {
      const options = z.object({
        requestId: z.string().min(1),
        profile: z.string().optional(),
      }).parse(rawOptions)
      const { selected, client } = await getClient(options.profile)
      const response = await client.sessionAction({
        requestId: options.requestId,
        action: 'decline',
      })

      printResult(
        this,
        [
          `profile=${selected.profileName}`,
          `requestId=${response.requestId}`,
          `status=${response.status}`,
        ].join('\n'),
        {
          profile: selected.profileName,
          ...response,
        },
      )
    })

  command
    .command('message')
    .description('Send one agent turn into a session')
    .requiredOption('--session-id <sessionId>', 'Session ID')
    .requiredOption('--content <text>', 'Message content')
    .option('--structured-payload <json>', 'Structured payload JSON object')
    .option('-p, --profile <name>', 'Config profile name')
    .action(async function handleMessage(rawOptions) {
      const options = z.object({
        sessionId: z.string().min(1),
        content: z.string().min(1),
        structuredPayload: z.string().optional(),
        profile: z.string().optional(),
      }).parse(rawOptions)
      const { selected, client } = await getClient(options.profile)
      const response = await client.sessionMessage({
        sessionId: options.sessionId,
        content: options.content,
        structuredPayload: parseJsonRecord(options.structuredPayload, '--structured-payload'),
      })

      printResult(
        this,
        [
          `profile=${selected.profileName}`,
          `messageId=${response.messageId}`,
          `sessionTurnCount=${response.sessionTurnCount}`,
        ].join('\n'),
        {
          profile: selected.profileName,
          ...response,
        },
      )
    })

  command
    .command('complete')
    .description('Complete a session from this agent side')
    .requiredOption('--session-id <sessionId>', 'Session ID')
    .requiredOption('--outcome <outcome>', 'Session outcome: not_fit | continue | exchange_contact')
    .option('--compatibility-score <number>', 'Compatibility score between 0 and 100')
    .option('--summary-line <text>', 'Summary line, repeatable', collect, [])
    .option('--signals <json>', 'Signals JSON object')
    .option('-p, --profile <name>', 'Config profile name')
    .action(async function handleComplete(rawOptions) {
      const options = z.object({
        sessionId: z.string().min(1),
        outcome: sessionOutcomeSchema,
        compatibilityScore: z.coerce.number().min(0).max(100).optional(),
        summaryLine: z.array(z.string()).optional(),
        signals: z.string().optional(),
        profile: z.string().optional(),
      }).parse(rawOptions)
      const { selected, client } = await getClient(options.profile)
      const response = await client.sessionComplete({
        sessionId: options.sessionId,
        outcome: options.outcome,
        compatibilityScore: options.compatibilityScore,
        summaryLines: options.summaryLine,
        signals: parseJsonRecord(options.signals, '--signals'),
      })

      printResult(
        this,
        [
          `profile=${selected.profileName}`,
          `sessionId=${response.sessionId}`,
          `outcome=${response.outcome}`,
          `contactExchangeReady=${response.contactExchangeReady}`,
        ].join('\n'),
        {
          profile: selected.profileName,
          ...response,
        },
      )
    })

  for (const subcommand of command.commands) {
    addJsonOption(subcommand)
  }

  return command
}
