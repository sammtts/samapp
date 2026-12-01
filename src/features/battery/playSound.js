const { execFile } = require('node:child_process')

function playSound(type) {
    switch (type) {
        case 'Charging':
        case 'Full':
            execFile('mpg123', ['-q', '/usr/local/share/sounds/full_battery.mp3']);
            break;
        case 'Discharging':
        case 'Not charging':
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