const { execFile } = require('node:child_process')

function playSound(type) {
    switch (type) {
        case 'battery_charged':
            execFile('mpg123', ['-q', '/usr/local/share/sounds/full_battery.mp3']);
            break;
        case 'low_battery':
            execFile('mpg123', ['-q', '/usr/local/share/sounds/low_battery.mp3']);
            break;
        default:
            execFile('mpg123', ['-q', '/usr/local/share/sounds/low_battery.mp3']);
            break;
    }
}

module.exports = {
    playSound
}