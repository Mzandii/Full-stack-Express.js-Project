const mongoose = require('mongoose');
const Tour = require('./tourModel');
const User = require('./userModel');

const bookingSchema = new mongoose.Schema({
  tour: {
    type: mongoose.Schema.ObjectId,
    ref: 'Tour',
    required: [true, 'bookings must belong to a tour'],
  },
  user: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: [true, 'bookings must belong to a user'],
  },
  price: {
    type: Number,
    required: [true, 'bookings must have a price'],
  },
  createdAt: {
    type: Date,
    default: Date.now(),
  },
  paid: {
    type: Boolean,
    default: true,
  },
});

bookingSchema.pre(/^find/, function (next) {
  this.populate('user').populate({
    path: 'tour',
    select: 'name',
  });
  next();
});

const booking = mongoose.model('booking', bookingSchema);

module.exports = booking;
