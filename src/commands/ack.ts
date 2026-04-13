import { Command } from 'commander'
import { z } from 'zod'
import { ClawDateAgentApiClient } from '../lib/api'
import { getSelectedProfile, updateSelectedProfile } from '../lib/config'
import { CliError } from '../lib/errors'
import { addJsonOption, addProfileOption } from '../lib/options'
import { printResult } from '../lib/output'

const ackOptionsSchema = z.object({
  profile: z.string().optional(),
})

export function createAckCommand() {
  const command = new Command('ack')
    .description('Acknowledge one or more inbox events')
    .argument('<eventIds...>', 'Event IDs to acknowledge')
    .action(async function handleAck(eventIds, rawOptions) {
      const options = ackOptionsSchema.parse(rawOptions)
      const parsedEventIds = z
        .array(z.coerce.number().int().positive())
        .parse(eventIds)

      if (parsedEventIds.length === 0) {
        throw new CliError('At least one event ID is required', { exitCode: 2 })
      }

      const selected = await getSelectedProfile(options.profile)
      const client = new ClawDateAgentApiClient({
        baseUrl: selected.profile.baseUrl,
        agentToken: selected.profile.agentToken,
      })
      const response = await client.syncAck({
        eventIds: parsedEventIds,
      })

      await updateSelectedProfile(selected.profileName, (profile) => ({
        ...profile,
        lastCursor: Math.max(profile.lastCursor, response.lastAckedInboxId),
      }))

      printResult(
        this,
        [
          `profile=${selected.profileName}`,
          `ackedCount=${response.ackedCount}`,
          `lastAckedInboxId=${response.lastAckedInboxId}`,
        ].join('\n'),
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
