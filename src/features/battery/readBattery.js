const { readFile } = require('node:fs/promises');

async function readBattery() {
    const [capacity, status] = await Promise.all([
        readFile(`/sys/class/power_supply/BAT0/capacity`, 'utf8'),
        readFile(`/sys/class/power_supply/BAT0/status`, 'utf8')
    ]);
    return { percentage: Number(capacity), status: status.trim() };
}

module.exports = {
    readBattery
}