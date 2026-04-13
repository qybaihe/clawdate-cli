import { Command } from 'commander'
import { getConfigPaths, readConfig, removeProfile, setDefaultProfile } from '../lib/config'
import { addJsonOption } from '../lib/options'
import { printResult } from '../lib/output'

export function createConfigCommand() {
  const command = new Command('config').description('Inspect or manage local profile config')

  command
    .command('list')
    .description('List all saved profiles')
    .action(async function handleList() {
      const config = await readConfig()
      const { configPath } = getConfigPaths()

      const lines = [`config=${configPath}`, `defaultProfile=${config.defaultProfile ?? 'null'}`]
      for (const [name, profile] of Object.entries(config.profiles)) {
        lines.push(
          [
            name === config.defaultProfile ? '*' : '-',
            name,
            profile.ownerProfileId,
            profile.baseUrl,
            `cursor=${profile.lastCursor}`,
          ].join(' '),
        )
      }

      printResult(
        this,
        lines.join('\n'),
        {
          configPath,
          ...config,
        },
      )
    })

  command
    .command('use')
    .description('Switch the default profile')
    .argument('<profileName>', 'Profile name to make default')
    .action(async function handleUse(profileName: string) {
      const config = await setDefaultProfile(profileName)
      printResult(
        this,
        `defaultProfile=${config.defaultProfile}`,
        {
          defaultProfile: config.defaultProfile,
        },
      )
    })

  command
    .command('remove')
    .description('Delete a stored profile')
    .argument('<profileName>', 'Profile name to delete')
    .action(async function handleRemove(profileName: string) {
      const config = await removeProfile(profileName)
      printResult(
        this,
        [
          `removed=${profileName}`,
          `defaultProfile=${config.defaultProfile ?? 'null'}`,
        ].join('\n'),
        {
          removed: profileName,
          defaultProfile: config.defaultProfile,
        },
      )
    })

  for (const subcommand of command.commands) {
    addJsonOption(subcommand)
  }

  return command
}
