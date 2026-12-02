const {
    ContextMenuCommandBuilder,
    ApplicationCommandType,
    ApplicationIntegrationType,
    InteractionContextType,
    MessageFlags,
    EmbedBuilder
} = require('discord.js');
const { ElevenLabsClient } = require('@elevenlabs/elevenlabs-js');
require('dotenv').config();

const transcriptions = new Map();

function splitText(text, maxLength = 4096) {
    if (text.length <= maxLength) return [text];

    const chunks = [];
    let remaining = text;

    while (remaining.length > maxLength) {
        let splitIndex = remaining.lastIndexOf('\n', maxLength);
        if (splitIndex <= 0) splitIndex = remaining.lastIndexOf(' ', maxLength);
        if (splitIndex <= 0) splitIndex = maxLength;

        chunks.push(remaining.slice(0, splitIndex).trimEnd());
        remaining = remaining.slice(splitIndex).trimStart();
    }

    if (remaining.length > 0) chunks.push(remaining);
    return chunks;
}

function createEmbed(message, description, includeAuthor) {
    const embed = new EmbedBuilder()
        .setDescription(description)
        .setColor('Blurple');

    if (includeAuthor) {
        embed.setAuthor({
            name: message.author.username,
            iconURL: message.author.displayAvatarURL(),
        });
    }

    return embed;
}

module.exports = {
    data: new ContextMenuCommandBuilder()
        .setName('Transcribe Audio')
        .setType(ApplicationCommandType.Message)
        .setIntegrationTypes(
            ApplicationIntegrationType.GuildInstall,
            ApplicationIntegrationType.UserInstall
        )
        .setContexts(
            InteractionContextType.Guild,
            InteractionContextType.BotDM,
            InteractionContextType.PrivateChannel
        ),

    async execute(interaction) {
        const message = interaction.targetMessage;
        if (!message.flags.has(MessageFlags.IsVoiceMessage)) {
            return interaction.reply({
                content: 'Attachment must be a voice message.',
                flags: MessageFlags.Ephemeral
            });
        }

        const audioAttachment = message.attachments.first();
        if (audioAttachment.duration > 300) {
            return interaction.reply({
                content: 'Voice message can\'t be longer than 5 minutes.',
                flags: MessageFlags.Ephemeral
            });
        }

        await interaction.deferReply({});

        if (transcriptions.has(audioAttachment.id)) {
            console.log('Se usó una transcripción en caché.');

            const chunks = splitText(transcriptions.get(audioAttachment.id));

            await interaction.editReply({
                embeds: [createEmbed(message, chunks[0], true)]
            });
            
            for (let i = 1; i < chunks.length; i++) {
                await interaction.followUp({
                    embeds: [createEmbed(message, chunks[i], false)],
                });
            }
            
            return;
        }

        try {
            console.log('Se llamó a ElevenLabs API.');
            const Client = new ElevenLabsClient();

            const response = await fetch(audioAttachment.url);
            if (!response.ok) throw new Error(`An error occurred. HTTP status: ${response.status}`);

            const audioBlob = await response.blob();
            const transcription = await Client.speechToText.convert({
                file: audioBlob,
                modelId: 'scribe_v3',
                tagAudioEvents: true,
                diarize: true
            });

            if (!transcription?.text) {
                return interaction.editReply({
                    content: 'I couldn\'t transcribe the voice message.',
                    flags: MessageFlags.Ephemeral
                });
            }

            const chunks = splitText(transcription.text);

            await interaction.editReply({
                embeds: [createEmbed(message, chunks[0], true)]
            });

            for (let i = 1; i < chunks.length; i++) {
                await interaction.followUp({
                    embeds: [createEmbed(message, chunks[i], false)],
                });
            }

            transcriptions.set(audioAttachment.id, transcription.text);
        } catch (err) {
            console.error(err);
            return interaction.editReply({
                content: 'I couldn\'t transcribe the audio file.',
                flags: MessageFlags.Ephemeral
            });
        }
    }
}