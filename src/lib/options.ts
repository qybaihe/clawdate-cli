import type { Command } from 'commander'

export function addProfileOption<T extends Command>(command: T) {
  return command.option('-p, --profile <name>', 'Config profile name')
}

export function addJsonOption<T extends Command>(command: T) {
  return command.option('--json', 'Print JSON output')
}
