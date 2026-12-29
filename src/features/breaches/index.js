const { EmbedBuilder, Embed } = require('discord.js');

async function postNewBreach(channel, breach) {
    const embed = new EmbedBuilder()
        .setTitle(`${breach.Name} HAS BEEN PWNED!`)
        .setDescription(`**${breach.Title}** | ${breach.Domain}\n**Verified:** ${breach.IsVerified}`)
        .setFields(
            {
                name: "What has been compromised?",
                value: "* " + breach.DataClasses.join("\n* "),
                inline: true
            },
            { name: "Affected accounts", value: `${breach.PwnCount}+`, inline: true },
            { name: "Is Sensitive", value: String(breach.IsSensitive), inline: true },
            { name: "Happened in", value: breach.BreachDate, inline: true },
            { name: "Detected in", value: breach.AddedDate, inline: true }
        )
        .setThumbnail(breach.LogoPath)
        .setColor('Blurple');

    await channel.send({
        embeds: [embed]
    })
}

async function checkNewBreaches(client) {
    const channel = await client.channels.fetch('1586465130634285169');

    const messages = await channel.messages.fetch({ limit: 10 });
    const lastBreaches = new Set(
        messages.map((msg) => msg.embeds[0]?.thumbnail?.url).filter(Boolean)
    );

    const today = new Date().toISOString().slice(0, 10);

    const res = await fetch("https://haveibeenpwned.com/api/v3/breaches");
    if (!res.ok) throw new Error(`HIBP responded with ${res.status}`);
    const body = await res.json();

    const breaches = body.filter(
        (b) => b.AddedDate.slice(0, 10) === today && !lastBreaches.has(b.LogoPath)
    );

    for (const breach of breaches) {
        await postNewBreach(channel, breach);
    }
}

module.exports = {
    checkNewBreaches
}