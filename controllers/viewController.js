const Tour = require('../model/tourModel');
const User = require('../model/userModel');
const Booking = require('../model/bookingModel');
const catchAsync = require('../utility/catchAsync');
const AppError = require('../utility/appError');

exports.getOverview = catchAsync(async (req, res, next) => {
  const tours = await Tour.find();
  res.status(200).render('overview', {
    title: 'All Tours',
    tours,
  });
});

exports.getTour = catchAsync(async (req, res, next) => {
  const tour = await Tour.findOne({ slug: req.params.slug }).populate({
    path: 'reviews',
    select: 'review rating user',
  });

  if (!tour) {
    // Create and pass an error to your global error handler
    return next(new AppError('No tour found with that name!', 404));
  }

  res.status(200).render('tour', {
    title: `${tour.name} Tour`,
    tour,
  });
});
exports.getMyTours = catchAsync(async (req, res, next) => {
  //1. find all the bookings
  const bookings = await Booking.find({ user: req.user.id });
  //2. find all the bookins with that tourID
  const tourIDs = await bookings.map((el) => el.tour);
  const tours = await Tour.find({ _id: { $in: tourIDs } });

  res.status(200).render('overview', {
    title: 'My Tours',
    tours: tours,
  });
});

exports.getLoginForm = (req, res) => {
  res.status(200).render('login', {
    title: 'Log into your account',
  });
};

//MINE
exports.getAccount = (req, res) => {
  res.status(200).render('account', {
    title: 'your account',
  });
};

//this is not used now
exports.updateUserData = catchAsync(async (req, res, next) => {
  const updatedUser = await User.findByIdAndUpdate(
    req.user.id,
    {
      email: req.body.email,
      name: req.body.name,
    },
    {
      new: true, // Return updated document
      runValidators: true, // Run model validators
    },
  );

  res.status(200).render('account', {
    title: 'your account',
    user: updatedUser,
  });
});
// exports.getTour = catchAsync(async (req, res, next) => {
//   const tour = await Tour.findOne({ slug: req.params.slug }).populate({
//     path: 'reviews',
//     select: 'review rating user',
//   });
//   if (!tour) console.log('Not found');

//   res.status(200).render('tour', {
//     title: `${tour.name} Tour`,
//     tour,
//   });
// });
