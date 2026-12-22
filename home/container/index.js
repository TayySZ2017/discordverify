
require('dotenv').config();
const {
  Client,
  GatewayIntentBits,
  Events,
  SlashCommandBuilder,
  PermissionFlagsBits,
  InteractionContextType,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  REST,
  Routes,
} = require('discord.js');

const token = process.env.DISCORD_TOKEN?.trim();
if (!token || token === 'DEIN_BOT_TOKEN_HIER') {
  console.error('❌ Bitte trage zuerst deinen Bot-Token in die Datei .env bei DISCORD_TOKEN ein.');
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

// Definition des Slash-Commands /verifyon
const commands = [
  new SlashCommandBuilder()
    .setName('verifyon')
    .setDescription('Sendet die Verifizierungs-Nachricht in diesen Kanal.')
    .addRoleOption((option) =>
      option
        .setName('rolle')
        .setDescription('Die Rolle, die Nutzer nach der Verifizierung erhalten.')
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setContexts(InteractionContextType.Guild)
    .toJSON(),
];

// Bot bereit -> Slash-Command automatisch registrieren
client.once(Events.ClientReady, async (readyClient) => {
  console.log(`✅ Eingeloggt als ${readyClient.user.tag}`);

  const rest = new REST({ version: '10' }).setToken(token);
  const guildId = process.env.GUILD_ID?.trim();

  try {
    if (guildId && guildId !== 'DEINE_SERVER_ID_OPTIONAL') {
      // Sofortige Registrierung für einen bestimmten Zielserver
      await rest.put(
        Routes.applicationGuildCommands(readyClient.user.id, guildId),
        { body: commands }
      );
      console.log(`✅ Slash-Command /verifyon auf Server ${guildId} registriert.`);
    } else {
      // Globale Registrierung für alle Server (kann bis zu 1 Stunde dauern)
      await rest.put(Routes.applicationCommands(readyClient.user.id), {
        body: commands,
      });
      console.log('✅ Slash-Command /verifyon global registriert.');
    }
  } catch (error) {
    console.error('❌ Fehler beim Registrieren des Slash-Commands:', error);
  }
});

// Verarbeitung von Slash-Commands und Button-Klicks
client.on(Events.InteractionCreate, async (interaction) => {
  // 1) Slash-Command: /verifyon
  if (interaction.isChatInputCommand() && interaction.commandName === 'verifyon') {
    if (!interaction.inGuild()) return;

    // Zusätzliche Admin-Prüfung zur Sicherheit
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: '❌ Nur Administratoren dürfen diesen Befehl verwenden.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const role = interaction.options.getRole('rolle', true);
    const botMember = interaction.guild.members.me;

    if (role.id === interaction.guild.id) {
      return interaction.reply({
        content: '❌ Die `@everyone`-Rolle kann nicht für die Verifizierung verwendet werden.',
        flags: MessageFlags.Ephemeral,
      });
    }

    if (role.managed) {
      return interaction.reply({
        content: '❌ Diese Rolle wird von einer Integration/einem Bot verwaltet und kann nicht vergeben werden.',
        flags: MessageFlags.Ephemeral,
      });
    }

    if (!botMember.permissions.has(PermissionFlagsBits.ManageRoles)) {
      return interaction.reply({
        content: '❌ Mir fehlt die Berechtigung **Rollen verwalten**.',
        flags: MessageFlags.Ephemeral,
      });
    }

    if (role.position >= botMember.roles.highest.position) {
      return interaction.reply({
        content: `❌ Meine Bot-Rolle muss in den Servereinstellungen **über** der Rolle ${role} stehen.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    // Sauberes Verifizierungs-Embed
    const embed = new EmbedBuilder()
      .setTitle('Verifizierung')
      .setDescription(
        'Klicke auf das Häkchen, um dich zu verifizieren und Zugriff auf den Server zu erhalten.'
      )
      .setColor(0x57f287);

    // Button mit persistenter Rollen-ID in der customId
    const button = new ButtonBuilder()
      .setCustomId(`verify_${role.id}`)
      .setLabel('Verifizieren')
      .setEmoji('✅')
      .setStyle(ButtonStyle.Success);

    const row = new ActionRowBuilder().addComponents(button);

    try {
      await interaction.channel.send({
        embeds: [embed],
        components: [row],
      });

      return interaction.reply({
        content: `✅ Verifizierungs-Nachricht für die Rolle ${role} wurde erstellt.`,
        flags: MessageFlags.Ephemeral,
      });
    } catch (error) {
      console.error('❌ Fehler beim Senden der Verifizierungs-Nachricht:', error);
      return interaction.reply({
        content: '❌ Ich kann in diesem Kanal keine Nachrichten senden. Bitte prüfe meine Kanal-Berechtigungen.',
        flags: MessageFlags.Ephemeral,
      });
    }
  }

  // 2) Button-Klick: Verifizierung durchführen
  if (interaction.isButton() && interaction.customId.startsWith('verify_')) {
    if (!interaction.inGuild()) return;

    const roleId = interaction.customId.slice('verify_'.length);
    const role = await interaction.guild.roles.fetch(roleId).catch(() => null);

    if (!role) {
      return interaction.reply({
        content: '❌ Die eingestellte Verifizierungsrolle existiert nicht mehr. Bitte kontaktiere einen Administrator.',
        flags: MessageFlags.Ephemeral,
      });
    }

    if (interaction.member.roles.cache.has(role.id)) {
      return interaction.reply({
        content: 'ℹ️ Du bist bereits verifiziert.',
        flags: MessageFlags.Ephemeral,
      });
    }

    try {
      await interaction.member.roles.add(role, 'Verifizierung per Button');
      return interaction.reply({
        content: `✅ Du wurdest erfolgreich verifiziert und hast die Rolle **${role.name}** erhalten!`,
        flags: MessageFlags.Ephemeral,
      });
    } catch (error) {
      console.error('❌ Fehler bei der Rollenvergabe:', error);
      return interaction.reply({
        content: '❌ Die Rolle konnte nicht vergeben werden. Bitte informiere einen Administrator (Rollen-Hierarchie prüfen).',
        flags: MessageFlags.Ephemeral,
      });
    }
  }
});

client.login(token);
