import type { Command } from 'commander'
import { CliError } from './errors'

export function isJsonOutput(command: Command) {
  return Boolean(command.optsWithGlobals().json)
}

export function printResult(command: Command, text: string, data: unknown) {
  if (isJsonOutput(command)) {
    process.stdout.write(`${JSON.stringify(data, null, 2)}\n`)
    return
  }

  process.stdout.write(`${text}\n`)
}

export function printError(command: Command | undefined, error: unknown) {
  const payload =
    error instanceof CliError
      ? {
          error: {
            message: error.message,
            details: error.details ?? null,
            exitCode: error.exitCode,
          },
        }
      : {
          error: {
            message: error instanceof Error ? error.message : String(error),
            details: null,
            exitCode: 1,
          },
        }

  if ((command && isJsonOutput(command)) || process.argv.includes('--json')) {
    process.stderr.write(`${JSON.stringify(payload, null, 2)}\n`)
    return
  }

  process.stderr.write(`Error: ${payload.error.message}\n`)
}
