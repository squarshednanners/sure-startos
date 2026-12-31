import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { choicePatch, normalizeMempoolUrl } from '../mempool'
import { sdk } from '../sdk'

const { InputSpec, Value, Variants } = sdk

const inputSpec = InputSpec.of({
  source: Value.union({
    name: i18n('Bitcoin address lookups'),
    description: null,
    default: 'auto',
    variants: Variants.of({
      auto: {
        name: i18n(
          "Automatic: this server's Mempool (mempool.space software), if installed",
        ),
        spec: InputSpec.of({}),
      },
      custom: {
        name: i18n('Another server running mempool.space software'),
        spec: InputSpec.of({
          url: Value.text({
            name: i18n('Mempool web address'),
            description: i18n(
              'The web interface of a server running Mempool, the software behind mempool.space. An Electrum server or Bitcoin node will not work. For example http://192.168.1.10:8080. An https address needs a publicly trusted certificate.',
            ),
            default: null,
            required: true,
            masked: false,
            placeholder: null,
          }),
        }),
      },
      public: {
        name: i18n('The public mempool.space'),
        spec: InputSpec.of({}),
      },
    }),
  }),
})

export const useMempool = sdk.Action.withInput(
  'use-mempool',
  async () => ({
    name: i18n('Bitcoin Lookups'),
    description: i18n(
      'Choose the mempool.space-compatible server that Sure asks about your Bitcoin addresses',
    ),
    warning: i18n(
      'Changing this restarts Sure. Whoever runs that Mempool can see the addresses you track.',
    ),
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),
  inputSpec,
  async () => {
    const store = await storeJson.read().once()
    const mode = store?.mempoolMode ?? 'auto'
    return {
      source:
        mode === 'custom'
          ? {
              selection: mode,
              value: { url: store?.mempoolCustomUrl ?? undefined },
            }
          : { selection: mode, value: {} },
    }
  },
  async ({ effects, input }) => {
    const { selection, value } = input.source
    let url: string | null = null
    if (selection === 'custom') {
      url = normalizeMempoolUrl(value.url)
      if (!url) {
        throw new Error(i18n('The address must start with http:// or https://'))
      }
    }
    await storeJson.merge(effects, choicePatch(selection, url))
  },
)
