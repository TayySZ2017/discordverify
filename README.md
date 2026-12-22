# Discord Verifizierungs-Bot

Ein einfacher Discord-Bot (`discord.js` v14) mit `/verifyon` und persistentem Verifizierungs-Button.

## Einrichtung

1. **Bot-Token eintragen:**
   Öffne die Datei `.env` und ersetze `DEIN_BOT_TOKEN_HIER` durch deinen Bot-Token aus dem [Discord Developer Portal](https://discord.com/developers/applications).
   Optional kannst du bei `GUILD_ID` deine Server-ID eintragen, damit `/verifyon` sofort auf diesem Server verfügbar ist.

2. **Intents:**
   Es müssen im Developer Portal **keine Privileged Gateway Intents** aktiviert werden.

3. **Bot einladen (OAuth2 → URL Generator):**
   - **Scopes:** `bot`, `applications.commands`
   - **Bot Permissions:** `View Channels`, `Send Messages`, `Embed Links`, `Manage Roles`
   - **Wichtig:** Ziehe die Bot-Rolle in den Servereinstellungen unter *Rollen* **über** die gewünschte Verifizierungsrolle.

4. **Bot starten:**
   ```bash
   npm start
   ```

5. **Auf dem Server einrichten:**
   Als Administrator im gewünschten Kanal ausführen:
   ```text
   /verifyon rolle:@DeineRolle
   ```
