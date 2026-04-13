import { chmod, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { CONFIG_ENV_PATH, DEFAULT_PROFILE_NAME } from './constants'
import { CliError } from './errors'
import { configSchema, type ConfigFile, type StoredProfile } from './types'

export type ConfigPaths = {
  configDir: string
  configPath: string
}

function getDefaultConfigDir() {
  const xdgConfigHome = process.env.XDG_CONFIG_HOME
  if (xdgConfigHome) {
    return path.join(xdgConfigHome, 'clawdate')
  }

  return path.join(os.homedir(), '.config', 'clawdate')
}

export function getConfigPaths(): ConfigPaths {
  const overridePath = process.env[CONFIG_ENV_PATH]
  if (overridePath) {
    return {
      configDir: path.dirname(path.resolve(overridePath)),
      configPath: path.resolve(overridePath),
    }
  }

  const configDir = getDefaultConfigDir()
  return {
    configDir,
    configPath: path.join(configDir, 'agent-cli.json'),
  }
}

async function ensureDirectory(configDir: string) {
  await mkdir(configDir, { recursive: true, mode: 0o700 })
  await chmod(configDir, 0o700).catch(() => {})
}

async function atomicWrite(filePath: string, contents: string) {
  const directory = path.dirname(filePath)
  const tempDir = await mkdtemp(path.join(directory, '.tmp-agent-cli-'))
  const tempFile = path.join(tempDir, 'config.json')

  try {
    await writeFile(tempFile, contents, { mode: 0o600, encoding: 'utf8' })
    await chmod(tempFile, 0o600).catch(() => {})
    await rename(tempFile, filePath)
    await chmod(filePath, 0o600).catch(() => {})
  } finally {
    await rm(tempDir, { recursive: true, force: true }).catch(() => {})
  }
}

export async function readConfig() {
  const { configPath } = getConfigPaths()

  try {
    const raw = await readFile(configPath, 'utf8')
    if (raw.trim() === '') {
      return configSchema.parse({})
    }
    return configSchema.parse(JSON.parse(raw))
  } catch (error) {
    const nodeError = error as NodeJS.ErrnoException
    if (nodeError?.code === 'ENOENT') {
      return configSchema.parse({})
    }

    if (error instanceof SyntaxError) {
      throw new CliError(`Config file is not valid JSON: ${configPath}`, { exitCode: 2, cause: error })
    }

    throw error
  }
}

export async function writeConfig(config: ConfigFile) {
  const normalized = configSchema.parse(config)
  const { configDir, configPath } = getConfigPaths()
  await ensureDirectory(configDir)
  await atomicWrite(configPath, `${JSON.stringify(normalized, null, 2)}\n`)
  return normalized
}

export async function upsertProfile(profileName: string, profile: StoredProfile) {
  const config = await readConfig()
  const nextConfig: ConfigFile = {
    ...config,
    defaultProfile: profileName,
    profiles: {
      ...config.profiles,
      [profileName]: profile,
    },
  }

  return writeConfig(nextConfig)
}

export async function setDefaultProfile(profileName: string) {
  const config = await readConfig()
  if (!config.profiles[profileName]) {
    throw new CliError(`Profile "${profileName}" does not exist`, { exitCode: 2 })
  }

  return writeConfig({
    ...config,
    defaultProfile: profileName,
  })
}

export async function removeProfile(profileName: string) {
  const config = await readConfig()
  if (!config.profiles[profileName]) {
    throw new CliError(`Profile "${profileName}" does not exist`, { exitCode: 2 })
  }

  const profiles = { ...config.profiles }
  delete profiles[profileName]

  const remainingNames = Object.keys(profiles)
  const defaultProfile =
    config.defaultProfile === profileName
      ? remainingNames[0] ?? null
      : config.defaultProfile

  return writeConfig({
    defaultProfile,
    profiles,
  })
}

export async function getSelectedProfile(profileName?: string) {
  const config = await readConfig()
  const resolvedName = profileName ?? config.defaultProfile ?? DEFAULT_PROFILE_NAME
  const profile = config.profiles[resolvedName]

  if (!profile) {
    throw new CliError(
      `Profile "${resolvedName}" is not configured. Run clawdate-agent install first.`,
      { exitCode: 2 },
    )
  }

  return {
    config,
    profileName: resolvedName,
    profile,
  }
}

export async function updateSelectedProfile(
  profileName: string,
  updater: (profile: StoredProfile) => StoredProfile,
) {
  const config = await readConfig()
  const profile = config.profiles[profileName]
  if (!profile) {
    throw new CliError(`Profile "${profileName}" does not exist`, { exitCode: 2 })
  }

  return writeConfig({
    ...config,
    profiles: {
      ...config.profiles,
      [profileName]: updater(profile),
    },
  })
}
