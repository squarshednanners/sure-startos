import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'sure',
  title: 'Sure',
  license: 'AGPL-3.0',
  packageRepo: 'https://github.com/squarshednanners/sure-startos',
  upstreamRepo: 'https://github.com/we-promise/sure',
  marketingUrl: 'https://sure.am',
  donationUrl: null,
  description: { short, long },
  volumes: ['main', 'db', 'redis', 'startos'],
  images: {
    sure: {
      source: { dockerTag: 'ghcr.io/we-promise/sure:2026.12.9' },
      arch: ['x86_64', 'aarch64'],
    },
    postgres: {
      source: { dockerTag: 'postgres:16.16-bookworm' },
      arch: ['x86_64', 'aarch64'],
    },
    valkey: {
      source: { dockerTag: 'valkey/valkey:8.1.13-alpine' },
      arch: ['x86_64', 'aarch64'],
    },
  },
})
