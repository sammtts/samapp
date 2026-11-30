const { readBattery } = require('./readBattery.js');
const { playSound } = require('./playSound.js');
const { EmbedBuilder, Embed } = require('discord.js');

let notified = false;
let lastSound = 0;
let state = '';

async function checkBattery(client) {
    const { percentage, status } = await readBattery();

    const channel = client.channels.cache.get('1510533269970620426')
        ?? await client.channels.fetch('1510533269970620426');

    const embedBatteryCharged = new EmbedBuilder()
        .setTitle('Batería cargada')
        .setDescription(`Batería al ${percentage}%. Desconecta el cargador.`)
        .setThumbnail('https://i.imgur.com/PzjUFsd.png')
        .setColor('Blurple');

    const embedBatteryLow = new EmbedBuilder()
        .setTitle('Batería descargada')
        .setDescription(`Batería al ${percentage}%. Conecta el cargador.`)
        .setThumbnail('https://i.imgur.com/Rs2Zoal.png')
        .setColor('Blurple');

    if ((status !== 'Discharging' && percentage >= 80) && !notified) {
        await channel.send({
            content: `<@&1442024994543767653>`,
            embeds: [embedBatteryCharged]
        });
        notified = true;
        state = 'battery_charged';
    }

    if ((status === 'Discharging' && percentage <= 20) && !notified) {
        await channel.send({
            content: '<@&1442024994543767653>',
            embeds: [embedBatteryLow]
        });
        notified = true;
        state = 'low_battery';
    }

    if (Date.now() - lastSound >= 1 * 60) {
        lastSound = Date.now();
        playSound(state);
    }
}

module.exports = {
    checkBattery
}