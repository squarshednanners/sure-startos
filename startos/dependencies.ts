import { storeJson } from './fileModels/store.json'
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

export const dependencies = sdk.Dependencies.of().addDependency(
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
