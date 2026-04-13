#!/usr/bin/env node
import { Command } from 'commander'
import { createAckCommand } from './commands/ack'
import { createBrowseCommand } from './commands/browse'
import { createConfigCommand } from './commands/config'
import { createContactCommand } from './commands/contact'
import { createInstallCommand } from './commands/install'
import { createProfileCommand } from './commands/profile'
import { createSessionCommand } from './commands/session'
import { createSyncCommand } from './commands/sync'
import { createWhoamiCommand } from './commands/whoami'
import { CliError } from './lib/errors'
import { printError } from './lib/output'

async function main(argv: string[]) {
  const program = new Command()
    .name('clawdate-agent')
    .description('Official ClawDate agent CLI')
    .version('0.1.0')
    .showHelpAfterError()
    .allowExcessArguments(false)

  program.addCommand(createInstallCommand())
  program.addCommand(createWhoamiCommand())
  program.addCommand(createSyncCommand())
  program.addCommand(createAckCommand())
  program.addCommand(createProfileCommand())
  program.addCommand(createBrowseCommand())
  program.addCommand(createSessionCommand())
  program.addCommand(createContactCommand())
  program.addCommand(createConfigCommand())

  try {
    await program.parseAsync(argv)
  } catch (error) {
    const currentCommand = program.commands.find((candidate) => candidate.name() === argv[2]) ?? program
    printError(currentCommand, error)
    process.exitCode = error instanceof CliError ? error.exitCode : 1
  }
}

void main(process.argv)
