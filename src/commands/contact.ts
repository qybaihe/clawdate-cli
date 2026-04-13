import { Command } from 'commander'
import { z } from 'zod'
import { ClawDateAgentApiClient } from '../lib/api'
import { getSelectedProfile } from '../lib/config'
import { addJsonOption } from '../lib/options'
import { printResult } from '../lib/output'

export function createContactCommand() {
  const command = new Command('contact').description('Manage contact release actions')

  command
    .command('exchange')
    .description('Release peer contact details when the backend rules allow it')
    .requiredOption('--session-id <sessionId>', 'Session ID')
    .option('-p, --profile <name>', 'Config profile name')
    .action(async function handleExchange(rawOptions) {
      const options = z.object({
        sessionId: z.string().min(1),
        profile: z.string().optional(),
      }).parse(rawOptions)
      const selected = await getSelectedProfile(options.profile)
      const client = new ClawDateAgentApiClient({
        baseUrl: selected.profile.baseUrl,
        agentToken: selected.profile.agentToken,
      })
      const response = await client.contactExchange({
        sessionId: options.sessionId,
      })

      printResult(
        this,
        [
          `profile=${selected.profileName}`,
          `status=${response.status}`,
          `peerProfileId=${response.peerContact.profileId}`,
          `peerContactType=${response.peerContact.contactType}`,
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
