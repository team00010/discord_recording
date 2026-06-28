import process from 'node:process';
import { AudioPlayerStatus, createAudioPlayer, entersState, generateDependencyReport } from '@discordjs/voice';
import { Client, Events, GatewayIntentBits } from 'discord.js';
import { connectToChannel, playSong } from './util/helpers.js';

const player = createAudioPlayer();

player.on('stateChange', (oldState, newState) => {
	console.log(`[player] ${oldState.status} -> ${newState.status}`);
});

player.on('error', (error) => {
	console.error('[player error]', error);
});

const client = new Client({
	intents: [
		GatewayIntentBits.Guilds,
		GatewayIntentBits.GuildMessages,
		GatewayIntentBits.MessageContent,
		GatewayIntentBits.GuildVoiceStates,
	],
});

client.once(Events.ClientReady, async () => {
	console.log(`Ready as ${client.user?.tag}`);
	console.log(generateDependencyReport());
});

client.on(Events.MessageCreate, async (message) => {
	if (message.author.bot || !message.inGuild()) return;
	if (!message.content.includes('join')) return;

	const channel = message.member?.voice.channel;

	if (!channel) {
		await message.reply('Join a voice channel then try again!');
		return;
	}

	const permissions = channel.permissionsFor(message.client.user);

	if (!permissions?.has('Connect') || !permissions?.has('Speak')) {
		await message.reply('I need Connect and Speak permissions in that voice channel.');
		return;
	}

	try {
		const connection = await connectToChannel(channel);

		connection.subscribe(player);

		await playSong(player, 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3');

		await entersState(player, AudioPlayerStatus.Playing, 10_000);

		await message.reply('Playing now!');
	} catch (error) {
		console.error('[join/play failed]', error);
		await message.reply('Failed to join or play audio.');
	}
});

await client.login(process.env.TOKEN);
