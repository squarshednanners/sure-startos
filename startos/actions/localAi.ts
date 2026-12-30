import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { createSureModel, listModels } from '../ollama'
import { ollamaUrl } from '../ollamaUrl'
import { sdk } from '../sdk'

const { InputSpec, Value } = sdk

/** Not a model name: Ollama names cannot contain spaces. */
const off = 'turn off'

const inputSpec = InputSpec.of({
  model: Value.dynamicSelect(async ({ effects }) => {
    const url = await ollamaUrl(effects, 'once')
    const models = url ? await listModels(url).catch(() => []) : []
    return {
      name: i18n('Model'),
      description: i18n(
        'Start Ollama and download a model that supports tools to list it here',
      ),
      default: off,
      values: {
        [off]: i18n('No local AI'),
        ...Object.fromEntries(models.map((m) => [m, m])),
      },
    }
  }),
})

export const localAi = sdk.Action.withInput(
  'connect-local-ai',
  async () => ({
    name: i18n('Connect Local AI'),
    description: i18n("Use a model from this server's Ollama service"),
    warning: i18n(
      'This restarts Sure. Without a capable graphics card, answers can take minutes.',
    ),
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),
  inputSpec,
  async () => ({
    model: ((await storeJson.read((s) => s.localAiSource).once()) ||
      off) as typeof off,
  }),
  async ({ effects, input }) => {
    if (input.model === off) {
      await storeJson.merge(effects, {
        localAiModel: null,
        localAiSource: null,
      })
      return
    }
    const url = await ollamaUrl(effects, 'once')
    if (!url) throw new Error(i18n('Ollama is not installed'))
    const name = await createSureModel(url, input.model)
    await storeJson.merge(effects, {
      localAiModel: name,
      localAiSource: input.model,
    })
  },
)
