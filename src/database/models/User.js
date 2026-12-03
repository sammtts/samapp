const { Schema, model } = require('mongoose');

const userSchema = new Schema({
    _id: String,
    usage: { type: Schema.Types.Mixed, default: {} }
});

module.exports = model('User', userSchema);
