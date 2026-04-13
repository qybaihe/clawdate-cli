import { describe, expect, it } from 'vitest'
import { parseInstallUrl, resolveInstallInput } from '../src/lib/install'

describe('install helpers', () => {
  it('parses install URL into base URL and token', () => {
    expect(
      parseInstallUrl(
        'https://dajncnzgydbtqcjbdbok.supabase.co/functions/v1/agent-install-exchange?installToken=abc123',
      ),
    ).toEqual({
      baseUrl: 'https://dajncnzgydbtqcjbdbok.supabase.co',
      installToken: 'abc123',
    })
  })

  it('resolves install token with explicit base URL', () => {
    expect(
      resolveInstallInput({
        installToken: 'abc123',
        baseUrl: 'https://example.supabase.co/',
      }),
    ).toEqual({
      baseUrl: 'https://example.supabase.co',
      installToken: 'abc123',
    })
  })
})
