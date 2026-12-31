import { storeJson } from './fileModels/store.json'
import { localMempool } from './mempoolLocal'
import { sdk } from './sdk'

const description = {
  en_US:
    'Optional: run AI models on your own server. Connect it with the Connect Local AI action.',
  es_ES:
    'Opcional: ejecute modelos de IA en su propio servidor. Conéctelo con la acción Conectar IA local.',
  de_DE:
    'Optional: KI-Modelle auf dem eigenen Server ausführen. Über die Aktion „Lokale KI verbinden“ anbinden.',
  pl_PL:
    'Opcjonalnie: uruchamiaj modele AI na własnym serwerze. Połącz akcją Połącz lokalne AI.',
  fr_FR:
    "Optionnel : exécutez des modèles d'IA sur votre propre serveur. Connectez-le avec l'action Connecter l'IA locale.",
}

const mempoolDescription = {
  en_US:
    'Optional: look up your Bitcoin addresses on your own server instead of mempool.space.',
  es_ES:
    'Opcional: consulte sus direcciones de Bitcoin en su propio servidor en lugar de mempool.space.',
  de_DE:
    'Optional: Bitcoin-Adressen auf dem eigenen Server statt bei mempool.space abfragen.',
  pl_PL:
    'Opcjonalnie: sprawdzaj adresy Bitcoin na własnym serwerze zamiast w mempool.space.',
  fr_FR:
    'Optionnel : consultez vos adresses Bitcoin sur votre propre serveur plutôt que sur mempool.space.',
}

export const dependencies = sdk.Dependencies.of()
  .addDependency(
    sdk.Dependency.optional('mempool', {
      description: mempoolDescription,
      metadata: {
        title: 'Mempool',
        icon: 'https://raw.githubusercontent.com/Start9Labs/mempool-startos/master/icon.svg',
      },
      versionRange: '>=3.3.1:0',
      kind: 'running',
      healthChecks: ['api', 'webui'],
      enabled: async ({ effects }) => {
        const store = await storeJson
          .read((s) => ({ mode: s.mempoolMode, used: s.mempoolUsed }))
          .const(effects)
        if ((store?.mode ?? 'auto') !== 'auto') return false
        return !!store?.used || !!(await localMempool(effects, 'const'))
      },
    }),
  )
  .addDependency(
    sdk.Dependency.optional('ollama', {
      description,
      metadata: {
        title: 'Ollama',
        icon: 'https://raw.githubusercontent.com/Start9Labs/ollama-startos/master/icon.svg',
      },
      versionRange: '>=0.31.2:2',
      kind: 'running',
      healthChecks: ['primary'],
      enabled: async ({ effects }) =>
        !!(await storeJson.read((s) => s.localAiModel).const(effects)),
    }),
  )
