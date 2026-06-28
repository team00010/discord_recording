import process from 'node:process';
import { Client, Events, GatewayIntentBits, type Snowflake, REST, Routes, SlashCommandBuilder } from 'discord.js';
import { interactionHandlers } from './util/interactions.js';

const client = new Client({
	intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.GuildVoiceStates],
});

client.once(Events.ClientReady, () => console.log('Ready!'));

const commands = [
	new SlashCommandBuilder()
		.setName('record')
		.setDescription('Start recording')
		.addUserOption((option) =>
			option.setName('speaker').setDescription('The user who can be recorded').setRequired(true),
		),
	new SlashCommandBuilder().setName('join').setDescription('Start recording'),
	new SlashCommandBuilder().setName('leave').setDescription('Start recording'),
].map((command) => command.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN!);

await rest.put(Routes.applicationGuildCommands(process.env.APPLICATION_ID!, process.env.GUILD_ID!), { body: commands });
/**
 * The ids of the users that can be recorded by the bot.
 */
const recordable = new Set<Snowflake>();

client.on(Events.InteractionCreate, async (interaction) => {
	console.log(Events);
	if (!interaction.inCachedGuild() || !interaction.isChatInputCommand()) return;

	const handleInteraction = interactionHandlers.get(interaction.commandName);

	try {
		if (!handleInteraction) {
			await interaction.reply('Unknown command');

			return;
		}

		await handleInteraction(interaction, recordable);
	} catch (error) {
		console.warn(error);
	}
});

client.on(Events.Error, console.error);

await client.login(process.env.TOKEN);
