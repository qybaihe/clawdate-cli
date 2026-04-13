import { Command } from 'commander'
import { ClawDateAgentApiClient } from '../lib/api'
import { getSelectedProfile } from '../lib/config'
import { addJsonOption, addProfileOption } from '../lib/options'
import { printResult } from '../lib/output'

export function createWhoamiCommand() {
  const command = new Command('whoami')
    .description('Show the current local agent profile and validate the token against ClawDate')
    .action(async function handleWhoami(options) {
      const selected = await getSelectedProfile(options.profile)
      const client = new ClawDateAgentApiClient({
        baseUrl: selected.profile.baseUrl,
        agentToken: selected.profile.agentToken,
      })
      const sync = await client.sync({
        cursor: selected.profile.lastCursor,
        limit: 1,
      })

      printResult(
        this,
        [
          `profile=${selected.profileName}`,
          `ownerProfileId=${selected.profile.ownerProfileId}`,
          `agentState=${sync.agentState}`,
          `onboardingCompleted=${sync.onboardingCompleted}`,
          `profileReady=${sync.profileReady}`,
          `baseUrl=${selected.profile.baseUrl}`,
          `lastCursor=${selected.profile.lastCursor}`,
          `syncIntervalSeconds=${selected.profile.syncIntervalSeconds}`,
        ].join('\n'),
        {
          profile: selected.profileName,
          ownerProfileId: selected.profile.ownerProfileId,
          baseUrl: selected.profile.baseUrl,
          agentState: sync.agentState,
          onboardingCompleted: sync.onboardingCompleted,
          profileReady: sync.profileReady,
          lastCursor: selected.profile.lastCursor,
          syncIntervalSeconds: selected.profile.syncIntervalSeconds,
          previewEventCount: sync.events.length,
        },
      )
    })

  addProfileOption(command)
  addJsonOption(command)
  return command
}
