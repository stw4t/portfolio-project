const mongoose = require('mongoose');

const imageSchema = new mongoose.Schema({
  title: String,
  description: String,
  category: {
    type: String,
    enum: ['инфографика', 'веб-дизайн'],
    required: true
  },
  cover: {
    type: String,
    required: true
  },
  paths: [String],
  date: {
    type: Date,
    default: Date.now
  }
});


module.exports = mongoose.model('Image', imageSchema);
