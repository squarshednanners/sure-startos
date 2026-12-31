import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '2026.12.9:2',
  releaseNotes: {
    en_US: `**Features**

- Look up Bitcoin addresses on your own Mempool, used automatically when installed. Mempool needs Fulcrum or Electrs as its indexer to answer
- Connect AI running on your own server through Ollama
- New actions to reset two-factor login and control sign-ups

**Changes**

- Reset Password works for any account
- The Open button uses the primary URL
- Usage reporting is off
- Yahoo Finance is the default market data source

[Sure release notes](https://github.com/we-promise/sure/releases/tag/v2026.12.9)`,
    es_ES: `**Funciones**

- Consulte direcciones de Bitcoin en su propio Mempool, usado automáticamente si está instalado. Mempool necesita Fulcrum o Electrs como indexador para responder
- Conecte IA de su propio servidor mediante Ollama
- Nuevas acciones para restablecer el inicio en dos pasos y controlar los registros

**Cambios**

- Restablecer contraseña sirve para cualquier cuenta
- El botón Abrir usa la URL principal
- El envío de datos de uso está desactivado
- Yahoo Finance es la fuente de datos de mercado predeterminada

[Notas de la versión de Sure](https://github.com/we-promise/sure/releases/tag/v2026.12.9)`,
    de_DE: `**Funktionen**

- Bitcoin-Adressen über das eigene Mempool abfragen, automatisch genutzt, wenn installiert. Mempool braucht Fulcrum oder Electrs als Indexer, um zu antworten
- KI auf dem eigenen Server über Ollama anbinden
- Neue Aktionen zum Zurücksetzen der Zwei-Faktor-Anmeldung und zum Steuern der Registrierung

**Änderungen**

- Passwort zurücksetzen funktioniert für jedes Konto
- Die Schaltfläche Öffnen nutzt die primäre URL
- Die Nutzungsstatistik ist aus
- Yahoo Finance ist die Standardquelle für Marktdaten

[Versionshinweise von Sure](https://github.com/we-promise/sure/releases/tag/v2026.12.9)`,
    pl_PL: `**Funkcje**

- Sprawdzanie adresów Bitcoin we własnym Mempool, używanym automatycznie, gdy jest zainstalowany. Mempool potrzebuje indeksera Fulcrum lub Electrs, aby odpowiadać
- Podłączanie AI z własnego serwera przez Ollama
- Nowe akcje do resetowania logowania dwuskładnikowego i sterowania rejestracją

**Zmiany**

- Resetowanie hasła działa dla każdego konta
- Przycisk Otwórz używa głównego adresu URL
- Wysyłanie danych o użyciu jest wyłączone
- Yahoo Finance to domyślne źródło danych rynkowych

[Informacje o wydaniu Sure](https://github.com/we-promise/sure/releases/tag/v2026.12.9)`,
    fr_FR: `**Fonctionnalités**

- Consultez les adresses Bitcoin sur votre propre Mempool, utilisé automatiquement s'il est installé. Mempool a besoin de Fulcrum ou d'Electrs comme indexeur pour répondre
- Connectez une IA de votre propre serveur via Ollama
- Nouvelles actions pour réinitialiser la connexion à deux facteurs et gérer les inscriptions

**Changements**

- La réinitialisation du mot de passe fonctionne pour tous les comptes
- Le bouton Ouvrir utilise l'URL principale
- L'envoi de données d'utilisation est désactivé
- Yahoo Finance est la source de données de marché par défaut

[Notes de version de Sure](https://github.com/we-promise/sure/releases/tag/v2026.12.9)`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
