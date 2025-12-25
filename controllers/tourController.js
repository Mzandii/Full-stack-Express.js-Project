const Tour = require('../model/tourModel');
const AppError = require('../utility/appError');
const catchAsync = require('../utility/catchAsync');
const HandlerFactory = require('./HandlerFactory');
const multer = require('multer');
const sharp = require('sharp');

//require('multer').({storage:multer.memoryStorage(), fileFilter:function...}).single('photo')
const multerDiskStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'public/img/users');
  },
  filename: function (req, file, cb) {
    const extension = file.mimetype.split('/')[1];
    cb(null, `user-${req.user.id}-${Date.now()}.${extension}`);
  },
});
const multerMemoryStorage = multer.memoryStorage();

const multerFilter = function (req, file, cb) {
  if (file.mimetype.startsWith('image')) {
    cb(null, true);
  } else {
    cb(new AppError('not an image, please upload only images', 404), false);
  }
};
const upload = multer({ storage: multerMemoryStorage, fileFilter: multerFilter });

exports.uploadTourImages = upload.fields([
  { name: 'imageCover', maxCount: 1 },
  { name: 'images', maxCount: 3 },
]);
exports.ResizeTourImages = catchAsync(async (req, res, next) => {
  if (!req.files.imageCover || !req.files.images) return next();

  const timestamp = Date.now(); // Get timestamp once for consistency

  // 1. Process cover image
  req.body.imageCover = `tour-${req.params.id}-${timestamp}-cover.jpeg`;

  await sharp(req.files.imageCover[0].buffer)
    .resize(2000, 1333)
    .toFormat('jpeg')
    .jpeg({ quality: 90 })
    .toFile(`public/img/tours/${req.body.imageCover}`);

  // 2. Process multiple images
  req.body.images = []; // Initialize images array

  for (let i = 0; i < req.files.images.length; i++) {
    const filename = `tour-${req.params.id}-${timestamp}-image-${i}.jpeg`;

    await sharp(req.files.images[i].buffer)
      .resize(2000, 1333)
      .toFormat('jpeg')
      .jpeg({ quality: 90 })
      .toFile(`public/img/tours/${filename}`);

    req.body.images.push(filename);
  }

  // await Promise.all(
  //   req.files.images.map(async (file, index) => {
  //     const filename = `tour-${req.params.id}-${timestamp}-image-${i}.jpeg`;
  //     await sharp(req.files.images[i].buffer)
  //       .resize(2000, 1333)
  //       .toFormat('jpeg')
  //       .jpeg({ quality: 90 })
  //       .toFile(`public/img/tours/${filename}`);

  //     req.body.images.push(filename);
  //   }),
  // );
  next();
});

//////////////////////////////////////////////////////////////

exports.aliasToptours = (req, res, next) => {
  req.query.limit = '5';
  req.query.sort = '-ratingsAverage,price';
  req.query.fields = 'name,ratingsAverage,price,summary,difficulty';
  next();
};

exports.errorWarning = (req, res) => {
  console.log('Error warning route hit'); // Add this line for debugging
  res.status(404).json({
    status: 'failed',
    message: 'FAILED',
  });
};
exports.getAllTours = HandlerFactory.getAll(Tour);
exports.getTour = HandlerFactory.getOne(Tour, { path: 'reviews' });
exports.createTour = HandlerFactory.createOne(Tour);
exports.updateTour = HandlerFactory.updateOne(Tour);
exports.deleteTour = HandlerFactory.deleteOne(Tour);

exports.getTourStats = catchAsync(async (req, res, next) => {
  const stats = await Tour.aggregate([
    { $match: { ratingsAverage: { $gte: 4.5 } } },
    {
      $group: {
        _id: { $toUpper: '$difficulty' },
        numTours: { $sum: 1 },
        avgRating: { $avg: '$ratingsAverage' },
        avgPrice: { $avg: '$price' },
        minPrice: { $min: '$price' },
        maxPrice: { $max: '$price' },
        numRatings: { $sum: '$ratingsQuantity' },
      },
    },
    { $sort: { avgPrice: 1 } },
  ]);
  res.status(200).json({
    status: 'success',
    data: {
      stats,
    },
  });
});

exports.getMonthlyPlan = catchAsync(async (req, res, next) => {
  const year = req.params.year * 1;

  const plan = await Tour.aggregate([
    { $unwind: '$startDates' },
    {
      $match: {
        startDates: {
          $gte: new Date(`${year}-01-01`),
          $lte: new Date(`${year}-12-31`),
        },
      },
    },
    {
      $group: {
        _id: { $month: '$startDates' },
        numTourStarts: { $sum: 1 },
        tours: { $push: '$name' },
      },
    },
    {
      $addFields: { month: '$_id' },
    },
    {
      $project: { _id: 0 },
    },
    { $sort: { numTourStarts: -1 } },
  ]);
  res.status(200).json({
    status: 'success',
    data: {
      plan,
    },
  });
});

//'/tours-within/:distance/center/:latlng/:unit'
//'/tours-within/100/center/35.318014,47.007544/ml'
exports.getToursWithin = catchAsync(async (req, res, next) => {
  const { distance, latlng, unit } = req.params;
  const [lat, lng] = latlng.split(',');

  const radius = unit === 'mi' ? distance / 3963.2 : distance / 6378.1;

  if (!lat || !lng) {
    next(new AppError('please provide a latitude and longitude in the format: lat,lng', 400));
  }
  const tours = await Tour.find({
    startLocation: { $geoWithin: { $centerSphere: [[lng, lat], radius] } },
  });
  //console.log(distance, lat, lng, unit);
  res.status(200).json({
    status: 'success',
    data: {
      results: tours.length,
      data: tours,
    },
  });
});
//'/ditances/:latlng/unit/:unit'
exports.getDistances = catchAsync(async (req, res, next) => {
  const { latlng, unit } = req.params;
  const [lat, lng] = latlng.split(',');
  const multipliter = unit === 'mi' ? 0.0006213712 : 0.001;

  if (!lat || !lng) {
    next(new AppError('please provide a latitude and longitude in the format: lat,lng', 400));
  }
  const distances = await Tour.aggregate([
    {
      $geoNear: {
        near: {
          type: 'Point',
          coordinates: [lng * 1, lat * 1],
        },
        distanceField: 'distance',
        spherical: true,
        distanceMultiplier: multipliter,
        //  key: 'startLocation' // ✅ You should include this if your field is called 'startLocation'
      },
    },
    {
      $project: {
        distance: 1,
        name: 1,
      },
    },
  ]);

  res.status(200).json({
    status: 'success',
    data: {
      data: distances,
    },
  });
});

// const catchAsync = (fn) => {
//   return (req, res, next) => {
//     fn(req, res, next).catch((err) => next(err));
//   };
// };
//In arrow functions, if the function body consists of a single expression,
// you can omit the braces and the return keyword, and the expression
// will be returned automatically.
// exports.updateTour = catchAsync(async (req, res, next) => {
//   const tour = await Tour.findByIdAndUpdate(req.params.id, req.body, {
//     new: true,
//     runValidators: true,
//   });

//   if (!tour) {
//     return next(new AppError('No tour found with that ID', 404));
//   }
//   res.status(200).json({
//     status: 'Success',
//     data: {
//       tour,
//     },
//   });
// });
// exports.deleteTour = catchAsync(async (req, res, next) => {
//   const tour = await Tour.findByIdAndDelete(req.params.id);
//   if (!tour) {
//     return next(new AppError('No tour found with that ID', 404));
//   }
//   res.status(204).json({
//     status: 'Success',
//     data: null,
//   });
// });
// console.log(mongoose.model('Users')); // Should log the User schema
// console.log(mongoose.model('Tour')); // Should log the Tour schema

// const tour = await findOne({_id:req.param.id})
// exports.getTour = catchAsync(async (req, res, next) => {
//   const tour = await Tour.findById(req.params.id).populate('reviews');
//   //const { id } = req.params;
//   //const tour = await aggregate([{ $match: { _id: req.param.id } }]);
//   if (!tour) {
//     return next(new AppError('No tour found with that ID', 404));
//   }
//   res.status(200).json({
//     status: 'success',
//     data: {
//       tour,
//     },
//   });
// // });
// exports.getAllTours = catchAsync(async (req, res, next) => {
//   // console.log('Incoming Request:', req.query);
//   // Execute Query
//   const features = new APIFeature(Tour.find(), req.query)
//     .filter()
//     .sort()
//     .limitFields()
//     .paginate();
//   const tours = await features.query;
//   res.status(200).json({
//     status: 'success',
//     result: tours.length,
//     data: {
//       tours,
//     },
//   });
// });
