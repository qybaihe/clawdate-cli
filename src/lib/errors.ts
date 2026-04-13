type CliErrorOptions = {
  exitCode?: number
  details?: unknown
  cause?: unknown
}

export class CliError extends Error {
  readonly exitCode: number
  readonly details?: unknown

  constructor(message: string, options: CliErrorOptions = {}) {
    super(message, { cause: options.cause })
    this.name = 'CliError'
    this.exitCode = options.exitCode ?? 1
    this.details = options.details
  }
}

export function asError(error: unknown) {
  if (error instanceof Error) {
    return error
  }

  return new Error(typeof error === 'string' ? error : 'Unknown error')
}
