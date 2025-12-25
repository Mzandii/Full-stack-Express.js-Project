const mongoose = require('mongoose');
const validator = require('validator');

const testSchema = new mongoose.Schema({
  name: {
    type: String,
  },
  father: {
    name: {
      type: String,
      validate: {
        validator: validator.isAlpha,
        message: 'The name should contain only letters',
      },
      required: true,
    },
  },
  mother: {
    name: {
      type: String,
      validate: {
        validator: validator.isAlpha,
        message: 'The name should contain only letters',
      },
      required: true,
    },
  },
  NationalID: {
    type: String,
    required: true,
    validate: [
      {
        validator: function (v) {
          return /^\d{13}$/.test(v);
        },
        message: 'NationalID must be exactly 13 digits',
      },
    ],
  },
  birthPlace{
    type: String,
    required: true,
    validator:[validator.isAlpha, 'birthplace muxt be in letters']
  }
});

module.exports = mongoose.model('Test', testSchema);
