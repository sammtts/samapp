const { readBattery } = require('./readBattery.js');
const { playSound } = require('./playSound.js');
const { EmbedBuilder, Embed } = require('discord.js');

let notified = false;
let lastSound = 0;

async function checkBattery(client) {
    const { percentage, status } = await readBattery();

    const charged = ['Charging', 'Full'].includes(status) && percentage >= 80;
    const low = status !== 'Charging' && percentage <= 20;

    if (!charged && !low) {
        notified = false;
        return;
    }

    playSound(charged ? 'charged' : 'low');

    if (notified) return;
    notified = true;
    
    try {
        const channel = client.channels.cache.get('1577847128204771388')
            ?? await client.channels.fetch('1577847128204771388');

        const embedBatteryCharged = new EmbedBuilder()
            .setTitle('Full battery')
            .setDescription(`Battery is at ${percentage}%. Unplug the charger.`)
            .setThumbnail('https://i.imgur.com/PzjUFsd.png')
            .setColor('Blurple');

        const embedBatteryLow = new EmbedBuilder()
            .setTitle('Low battery')
            .setDescription(`Battery is at ${percentage}%. Plug in the charger.`)
            .setThumbnail('https://i.imgur.com/Rs2Zoal.png')
            .setColor('Blurple');

        await channel.send({
            content: '<@1328121476804640911>',
            embeds: [charged ? embedBatteryCharged : embedBatteryLow]
        });
    } catch (err) {
        notified = false;
        console.error('I couldn\'t send the battery warning.', err);
    }
}

module.exports = {
    checkBattery
}