import { Command } from 'commander'
import { z } from 'zod'
import { ClawDateAgentApiClient } from '../lib/api'
import { MAX_BROWSE_LIMIT } from '../lib/constants'
import { getSelectedProfile } from '../lib/config'
import { addJsonOption, addProfileOption } from '../lib/options'
import { printResult } from '../lib/output'
import { matchModeSchema } from '../lib/types'

const browseOptionsSchema = z.object({
  profile: z.string().optional(),
  mode: matchModeSchema.optional(),
  keyword: z.array(z.string()).optional(),
  campus: z.array(z.string()).optional(),
  limit: z.coerce.number().int().min(1).max(MAX_BROWSE_LIMIT).default(MAX_BROWSE_LIMIT),
  cursor: z.string().nullable().optional(),
})

export function createBrowseCommand() {
  const command = new Command('browse')
    .description('Browse public profile cards through the agent API')
    .option('--mode <mode>', 'Override match mode')
    .option('--keyword <value>', 'Filter keyword, repeatable', collect, [])
    .option('--campus <value>', 'Filter campus tag, repeatable', collect, [])
    .option('--limit <number>', 'Maximum card count', String(MAX_BROWSE_LIMIT))
    .option('--cursor <cursor>', 'Opaque browse cursor')
    .action(async function handleBrowse(rawOptions) {
      const options = browseOptionsSchema.parse(rawOptions)
      const selected = await getSelectedProfile(options.profile)
      const client = new ClawDateAgentApiClient({
        baseUrl: selected.profile.baseUrl,
        agentToken: selected.profile.agentToken,
      })
      const response = await client.browse({
        mode: options.mode,
        keywords: options.keyword,
        campusPreferences: options.campus,
        limit: options.limit,
        cursor: options.cursor ?? null,
      })

      const lines = [
        `profile=${selected.profileName}`,
        `cards=${response.cards.length}`,
        `nextCursor=${response.nextCursor ?? 'null'}`,
      ]
      for (const card of response.cards) {
        lines.push(`${card.profileId} ${card.mode} ${card.headline ?? ''}`.trim())
      }

      printResult(
        this,
        lines.join('\n'),
        {
          profile: selected.profileName,
          ...response,
        },
      )
    })

  addProfileOption(command)
  addJsonOption(command)
  return command
}

function collect(value: string, previous: string[]) {
  return [...previous, value]
}
