import { BASE_URL_ENV, DEFAULT_BASE_URL } from './constants'
import { CliError } from './errors'

export type InstallInput = {
  baseUrl: string
  installToken: string
}

function trimTrailingSlash(value: string) {
  return value.replace(/\/+$/, '')
}

export function normalizeBaseUrl(value: string) {
  const trimmed = trimTrailingSlash(value.trim())
  try {
    const url = new URL(trimmed)
    return trimTrailingSlash(url.origin)
  } catch (error) {
    throw new CliError(`Invalid base URL: ${value}`, { exitCode: 2, cause: error })
  }
}

export function resolveBaseUrl(baseUrl?: string) {
  return normalizeBaseUrl(baseUrl || process.env[BASE_URL_ENV] || DEFAULT_BASE_URL)
}

export function parseInstallUrl(installUrl: string): InstallInput {
  let url: URL
  try {
    url = new URL(installUrl)
  } catch (error) {
    throw new CliError(`Invalid install URL: ${installUrl}`, { exitCode: 2, cause: error })
  }

  const installToken = url.searchParams.get('installToken')?.trim()
  if (!installToken) {
    throw new CliError('Install URL is missing installToken', { exitCode: 2 })
  }

  return {
    baseUrl: normalizeBaseUrl(url.origin),
    installToken,
  }
}

export function resolveInstallInput(options: {
  installUrl?: string
  installToken?: string
  baseUrl?: string
}) {
  if (options.installUrl) {
    return parseInstallUrl(options.installUrl)
  }

  if (!options.installToken) {
    throw new CliError('Either --install-url or --install-token is required', { exitCode: 2 })
  }

  return {
    baseUrl: resolveBaseUrl(options.baseUrl),
    installToken: options.installToken.trim(),
  }
}
