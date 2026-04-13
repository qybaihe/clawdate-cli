import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { Command } from 'commander'
import { z } from 'zod'
import { ClawDateAgentApiClient } from '../lib/api'
import { getSelectedProfile } from '../lib/config'
import { CliError } from '../lib/errors'
import { addJsonOption, addProfileOption } from '../lib/options'
import { printResult } from '../lib/output'
import { profileSubmitFileSchema } from '../lib/types'

const profileSubmitOptionsSchema = z.object({
  file: z.string().min(1),
  profile: z.string().optional(),
})

async function readProfileFile(filePath: string) {
  const resolvedPath = path.resolve(filePath)
  const raw = await readFile(resolvedPath, 'utf8')

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (error) {
    throw new CliError(`Profile file is not valid JSON: ${resolvedPath}`, {
      exitCode: 2,
      cause: error,
    })
  }

  return {
    resolvedPath,
    payload: profileSubmitFileSchema.parse(parsed),
  }
}

export function createProfileCommand() {
  const command = new Command('profile')
    .description('Manage owner profile bootstrap data')

  const submitCommand = new Command('submit')
    .description('Submit the owner profile/intake JSON after install bootstrap')
    .requiredOption('--file <path>', 'Path to a JSON file containing the owner profile payload')
    .action(async function handleProfileSubmit(rawOptions) {
      const options = profileSubmitOptionsSchema.parse(rawOptions)
      const selected = await getSelectedProfile(options.profile)
      const { resolvedPath, payload } = await readProfileFile(options.file)
      const client = new ClawDateAgentApiClient({
        baseUrl: selected.profile.baseUrl,
        agentToken: selected.profile.agentToken,
      })
      const response = await client.profileSubmit(payload)

      const lines = [
        `profile=${selected.profileName}`,
        `file=${resolvedPath}`,
        `onboardingCompleted=${response.profile.onboardingCompleted}`,
        `profileReady=${response.profile.profileReady}`,
        `mode=${response.profile.mode ?? payload.mode}`,
        `keywords=${response.profile.keywords.join(',')}`,
        `contactHint=${response.profile.contactHint ?? 'updated'}`,
        response.profile.profileReady
          ? 'nextStep=owner profile is ready; browse/session/contact flows can now run'
          : 'nextStep=profile still incomplete; update the JSON and submit again',
      ]

      printResult(
        this,
        lines.join('\n'),
        {
          profile: selected.profileName,
          filePath: resolvedPath,
          ...response,
        },
      )
    })

  addProfileOption(submitCommand)
  addJsonOption(submitCommand)
  command.addCommand(submitCommand)
  return command
}
