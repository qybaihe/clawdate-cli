import { afterEach, describe, expect, it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { CONFIG_ENV_PATH } from '../src/lib/constants'
import { getConfigPaths, readConfig, writeConfig } from '../src/lib/config'

describe('config storage', () => {
  let tempDir: string | null = null

  afterEach(async () => {
    delete process.env[CONFIG_ENV_PATH]
    if (tempDir) {
      await rm(tempDir, { recursive: true, force: true })
      tempDir = null
    }
  })

  it('writes config with restrictive file permissions', async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'clawdate-agent-cli-'))
    process.env[CONFIG_ENV_PATH] = path.join(tempDir, 'agent-cli.json')

    await writeConfig({
      defaultProfile: 'default',
      profiles: {
        default: {
          baseUrl: 'https://example.supabase.co',
          agentToken: 'agt_test',
          ownerProfileId: 'profile_123',
          lastCursor: 12,
          syncIntervalSeconds: 300,
        },
      },
    })

    const { configPath } = getConfigPaths()
    const fileStat = await stat(configPath)
    const fileContents = await readFile(configPath, 'utf8')

    expect(fileContents).toContain('"defaultProfile": "default"')
    expect(fileStat.mode & 0o777).toBe(0o600)
    await expect(readConfig()).resolves.toEqual({
      defaultProfile: 'default',
      profiles: {
        default: {
          baseUrl: 'https://example.supabase.co',
          agentToken: 'agt_test',
          ownerProfileId: 'profile_123',
          lastCursor: 12,
          syncIntervalSeconds: 300,
        },
      },
    })
  })

  it('treats an empty config file as an uninitialized config', async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'clawdate-agent-cli-'))
    process.env[CONFIG_ENV_PATH] = path.join(tempDir, 'agent-cli.json')

    await writeFile(process.env[CONFIG_ENV_PATH]!, '', 'utf8')

    await expect(readConfig()).resolves.toEqual({
      defaultProfile: null,
      profiles: {},
    })
  })
})
