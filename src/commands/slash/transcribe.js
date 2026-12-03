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

const User = require('../../database/models/User.js');

const transcriptions = new Map();
const inFlight = new Map();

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

async function consumeUsage(userId) {
  const path = 'usage.transcription';
  const getPeriod = () => new Date().toISOString().slice(0, 7);

  await User.updateOne(
    { _id: userId },
    { $setOnInsert: { createdAt: new Date() } },
    { upsert: true }
  );

  for (let attempt = 0; attempt < 2; attempt++) {
    const period = getPeriod();

    const updated = await User.findOneAndUpdate(
      {
        _id: userId,
        $or: [
          { [`${path}.period`]: { $exists: false } },
          { [`${path}.period`]: { $lt: period } },
          { [`${path}.period`]: period, [`${path}.count`]: { $lt: 3 } },
        ],
      },
      [
        {
          $set: {
            [`${path}.period`]: period,
            [`${path}.count`]: {
              $cond: [
                { $eq: [`$${path}.period`, period] },
                { $add: [`$${path}.count`, 1] },
                1,
              ],
            },
          },
        },
      ],
      { new: true, updatePipeline: true }
    ).lean();

    if (updated) return { ok: true, used: updated.usage.transcription.count, period };
    if (getPeriod() === period) break;
  }

  return { ok: false };
}

async function refundUsage(userId, period) {
    await User.updateOne(
        { _id: userId, 'usage.transcription.period': period, 'usage.transcription.count': { $gt: 0 } },
        { $inc: { 'usage.transcription.count': -1 } }
    )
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

        if (inFlight.has(audioAttachment.id)) return interaction.reply({
            content: 'A transcription is running for that message. Please wait before trying to transcribe this message again.',
            flags: MessageFlags.Ephemeral
        });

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

        let consumedPeriod = null;
        let converted = false;
        try {
            inFlight.set(audioAttachment.id);
            const result = await consumeUsage(interaction.user.id);

            if (!result.ok) return interaction.editReply({
                content: 'You\'ve reached your transcriptions monthly quota.',
                flags: MessageFlags.Ephemeral
            });
            consumedPeriod = result.period;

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
            converted = true;

            if (!transcription?.text) {
                return interaction.editReply({
                    content: 'I couldn\'t transcribe the voice message.',
                    flags: MessageFlags.Ephemeral
                });
            }

            transcriptions.set(audioAttachment.id, transcription.text);

            const chunks = splitText(transcription.text);

            await interaction.editReply({
                embeds: [createEmbed(message, chunks[0], true)]
            });

            for (let i = 1; i < chunks.length; i++) {
                await interaction.followUp({
                    embeds: [createEmbed(message, chunks[i], false)],
                });
            }
        } catch (err) {
            console.error(err);
            if (consumedPeriod && !converted) await refundUsage(interaction.user.id, consumedPeriod);
            return interaction.editReply({
                content: 'I couldn\'t transcribe the audio file.',
                flags: MessageFlags.Ephemeral
            });
        } finally {
            inFlight.delete(audioAttachment.id);
        }
    }
}