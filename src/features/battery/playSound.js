const { execFile } = require('node:child_process')

function playSound(type) {
    const file = type === 'charged' ? 'full_battery.mp3' : 'low_battery.mp3';
    execFile('mpg123', ['-q', `/usr/local/share/sounds/${file}`]);
}

module.exports = {
    playSound
}