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

    if (Date.now() - lastSound >= 90 * 1000) {
        lastSound = Date.now();
        playSound(charged ? 'charged' : 'low');
    }

    if (notified) return;
    notified = true;
    
    try {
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

        await channel.send({
            content: '<@&1442024994543767653>',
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