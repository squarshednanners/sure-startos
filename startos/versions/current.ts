import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '2026.12.9:1',
  releaseNotes: {
    en_US:
      'Adds actions to reset two-factor login, control sign-ups and connect local AI through Ollama. Reset Password now works for any account. The Open button uses the primary URL, usage reporting is off, and Yahoo Finance is the default market data source.',
    es_ES:
      'Añade acciones para restablecer el inicio en dos pasos, controlar los registros y conectar IA local con Ollama. Restablecer contraseña sirve ahora para cualquier cuenta. El botón Abrir usa la URL principal, el envío de datos de uso está desactivado y Yahoo Finance es la fuente de datos de mercado predeterminada.',
    de_DE:
      'Neue Aktionen zum Zurücksetzen der Zwei-Faktor-Anmeldung, zur Steuerung der Registrierung und zum Anbinden lokaler KI über Ollama. Passwort zurücksetzen gilt jetzt für jedes Konto. Die Schaltfläche Öffnen nutzt die primäre URL, Nutzungsmeldungen sind aus und Yahoo Finance ist die Standardquelle für Marktdaten.',
    pl_PL:
      'Nowe akcje: reset logowania dwuskładnikowego, kontrola rejestracji i lokalne AI przez Ollama. Resetowanie hasła działa teraz dla każdego konta. Przycisk Otwórz używa głównego adresu URL, raportowanie użycia jest wyłączone, a domyślnym źródłem danych rynkowych jest Yahoo Finance.',
    fr_FR:
      "Nouvelles actions pour réinitialiser la double authentification, contrôler les inscriptions et connecter une IA locale via Ollama. La réinitialisation du mot de passe fonctionne pour tout compte. Le bouton Ouvrir utilise l'URL principale, l'envoi de statistiques d'usage est désactivé et Yahoo Finance est la source de marché par défaut.",
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
