const Review = require('../model/reviewModel');
const AppError = require('../utility/appError');
const catchAsync = require('../utility/catchAsync');
const HandlerFactory = require('./HandlerFactory');

exports.setTourUserIds = (req, res, next) => {
  if (!req.body.tour) req.body.tour = req.params.tourId;
  if (!req.body.user) req.body.user = req.user.id;
  next();
};

exports.getAllReviews = HandlerFactory.getAll(Review);
exports.createReview = HandlerFactory.createOne(Review);
exports.getReview = HandlerFactory.getOne(Review);
exports.updateReview = HandlerFactory.updateOne(Review);
exports.deletReview = HandlerFactory.deleteOne(Review);

// exports.getAllReviews = catchAsync(async (req, res, next) => {
//   // console.log(req.query);
//   const features = new ReviewFeatures(Review.find(), req.query)
//     .filter()
//     .sort()
//     .limitFields()
//     .paginate();

//   const reviews = await features.query;

//   if (reviews.length === 0) {
//     return next(new AppError('No reviews found for this query', 404));
//   }

//   res.status(200).json({
//     status: 'success',
//     result: reviews.length,
//     data: {
//       reviews,
//     },
//   });
// });
// exports.createReview = catchAsync(async (req, res, next) => {
//   //console.log(req.params)
//   //req.user is from protect middleware
//   const newReview = await Review.create(req.body);
//   res.status(201).json({
//     status: 'success',
//     data: {
//       tour: newReview,
//     },
//   });
// });
// exports.getReview = catchAsync(async (req, res, next) => {
//   const review = await Review.findById(req.params.id);

//   if (!review) {
//     return next(new AppError('No review found with that ID', 404));
//   }
//   res.status(200).json({
//     status: 'success',
//     data: {
//       review,
//     },
//   });
// });
// exports.getAllReviews = catchAsync(async (req, res, next) => {
//   // console.log('request parmas', req.params);
//   // console.log('request parmas', req.query);

//   let filter = {};
//   if (req.query.tourId) filter = { tour: req.query.tourId };
//   const reviews = await Review.find(filter);

//   res.status(200).json({
//     status: 'success',
//     Number: reviews.length,
//     data: {
//       reviews,
//     },
//   });
// });
// // eslint-disable-next-line no-unused-vars
// class ReviewFeatures {
//   constructor(query, queryString) {
//     this.query = query;
//     this.queryString = queryString;
//   }

//   filter() {
//     const queryObj = { ...this.queryString };
//     const excludedFields = ['page', 'sort', 'limit', 'fields'];
//     excludedFields.forEach((el) => delete queryObj[el]);
//     let queryStr = JSON.stringify(queryObj);
//     queryStr = queryStr.replace(/\b(gt|gte|lt|lte)\b/g, (match) => `$${match}`);
//     this.query.find(JSON.parse(queryStr));
//     return this;
//   }

//   sort() {
//     if (this.queryString.sort) {
//       const sortBy = this.queryString.sort.split(',').join(' ');
//       this.query = this.query.sort(sortBy);
//     } else {
//       this.query = this.query.sort('-createdAt');
//     }
//     return this;
//   }

//   limitFields() {
//     if (this.queryString.fields) {
//       const selectBy = this.queryString.fields.split(',').join(' ');

//       this.query = this.query.select(selectBy);
//     } else {
//       this.squery = this.query.select('-__v');
//     }
//     return this;
//   }

//   paginate() {
//     const page = this.queryString.page * 1 || 1;
//     const limit = this.queryString.limit * 1 || 100;
//     const skip = (page - 1) * limit;
//     this.query = this.query.skip(skip).limit(limit);
//     return this;
//   }
// }
