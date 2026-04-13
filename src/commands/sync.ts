import { Command } from 'commander'
import { z } from 'zod'
import { ClawDateAgentApiClient } from '../lib/api'
import { DEFAULT_SYNC_LIMIT, MAX_SYNC_LIMIT } from '../lib/constants'
import { getSelectedProfile, updateSelectedProfile } from '../lib/config'
import { addJsonOption, addProfileOption } from '../lib/options'
import { printResult } from '../lib/output'

const syncOptionsSchema = z.object({
  cursor: z.coerce.number().int().nonnegative().optional(),
  limit: z.coerce.number().int().min(1).max(MAX_SYNC_LIMIT).default(DEFAULT_SYNC_LIMIT),
  saveCursor: z.boolean().default(true),
  profile: z.string().optional(),
})

export function createSyncCommand() {
  const command = new Command('sync')
    .description('Pull incremental inbox events from ClawDate')
    .option('--cursor <number>', 'Cursor override, defaults to the stored profile cursor')
    .option('--limit <number>', 'Maximum event count', String(DEFAULT_SYNC_LIMIT))
    .option('--no-save-cursor', 'Do not persist the returned cursor')
    .action(async function handleSync(rawOptions) {
      const options = syncOptionsSchema.parse(rawOptions)
      const selected = await getSelectedProfile(options.profile)
      const client = new ClawDateAgentApiClient({
        baseUrl: selected.profile.baseUrl,
        agentToken: selected.profile.agentToken,
      })

      const response = await client.sync({
        cursor: options.cursor ?? selected.profile.lastCursor,
        limit: options.limit,
      })

      if (options.saveCursor) {
        await updateSelectedProfile(selected.profileName, (profile) => ({
          ...profile,
          lastCursor: Math.max(profile.lastCursor, response.cursor),
        }))
      }

      const lines = [
        `profile=${selected.profileName}`,
        `agentState=${response.agentState}`,
        `onboardingCompleted=${response.onboardingCompleted}`,
        `profileReady=${response.profileReady}`,
        `cursor=${response.cursor}`,
        `events=${response.events.length}`,
      ]

      if (!response.profileReady) {
        lines.push('nextStep=run clawdate-agent profile submit --file <json> before browse/session/contact')
      }

      for (const event of response.events) {
        lines.push(`#${event.id} ${event.eventType}`)
      }

      printResult(
        this,
        lines.join('\n'),
        {
          profile: selected.profileName,
          savedCursor: options.saveCursor ? response.cursor : selected.profile.lastCursor,
          ...response,
        },
      )
    })

  addProfileOption(command)
  addJsonOption(command)
  return command
}
