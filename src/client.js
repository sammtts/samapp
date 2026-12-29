const { Client, GatewayIntentBits, Partials, Collection } = require('discord.js');
const eventHandler = require('./handlers/eventHandler');
const commandHandler = require('./handlers/commandHandler');
const sendCurrentSong = require('./features/radio/currentSong.js');
const { checkBattery } = require('./features/battery/checkBattery.js');
const { checkNewBreaches } = require('./features/breaches/index.js');

class Bot extends Client {
    constructor() {
        super({
            intents: [
                GatewayIntentBits.Guilds,
                GatewayIntentBits.GuildMessages,
                GatewayIntentBits.MessageContent,
                GatewayIntentBits.GuildVoiceStates
            ],
            partials: [
                Partials.Channel,
                Partials.Message,
            ]
        });

        this.commands = new Collection();
        this.prefixCommands = new Collection();
        this.prefix = 's!'
    }

    async init(token) {
        await commandHandler(this);
        await eventHandler(this);
        await this.login(token);

        const radio = () => sendCurrentSong(this).catch(err => console.error(`[radio]`, err));
        const battery = () => checkBattery(this).catch(err => console.error(`[battery]`, err));
        const breaches = () => checkNewBreaches(this).catch(err => console.error(`[breachAlert]`, err));
        
        radio();
        battery();
        breaches();
        setInterval(radio, 60 * 1000);
        setInterval(battery, 60 * 1000);
        setInterval(breaches, 60 * 60 * 1000);
    }
}

module.exports = Bot;
