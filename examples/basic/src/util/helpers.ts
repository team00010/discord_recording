import { Readable } from 'node:stream';
import {
	AudioPlayerStatus,
	StreamType,
	VoiceConnectionStatus,
	createAudioResource,
	entersState,
	joinVoiceChannel,
	type AudioPlayer,
} from '@discordjs/voice';
import type { VoiceBasedChannel } from 'discord.js';

export async function connectToChannel(channel: VoiceBasedChannel) {
	const connection = joinVoiceChannel({
		channelId: channel.id,
		guildId: channel.guild.id,
		adapterCreator: channel.guild.voiceAdapterCreator,
		selfDeaf: false,
		selfMute: false,
	});

	connection.on('stateChange', (oldState, newState) => {
		console.log(`[connection] ${oldState.status} -> ${newState.status}`);
	});

	connection.on('error', (error) => {
		console.error('[connection error]', error);
	});

	try {
		await entersState(connection, VoiceConnectionStatus.Ready, 30_000);
		return connection;
	} catch (error) {
		console.error('[connection timeout]', connection.state);
		connection.destroy();
		throw error;
	}
}

export async function playSong(player: AudioPlayer, songUrl: string) {
	const response = await fetch(songUrl);

	if (!response.ok || !response.body) {
		throw new Error(`Failed to fetch audio: ${response.status} ${response.statusText}`);
	}

	const stream = Readable.fromWeb(response.body as any);

	const resource = createAudioResource(stream, {
		inputType: StreamType.Arbitrary,
	});

	player.play(resource);

	return entersState(player, AudioPlayerStatus.Playing, 10_000);
}
