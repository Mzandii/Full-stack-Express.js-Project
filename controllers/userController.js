const User = require('../model/userModel');
const catchAsync = require('../utility/catchAsync');
const AppError = require('../utility/appError');
const HandlerFactory = require('./HandlerFactory');
const multer = require('multer');
const sharp = require('sharp');

const filterObj = (obj, ...allowedFields) => {
  // for each object in the obj, if it exits in the allowed fields
  // add it to the newObj
  const newObj = {};
  Object.keys(obj).forEach((el) => {
    if (allowedFields.includes(el)) newObj[el] = obj[el];
  });
  return newObj;
};

///////////////////////////////////////////////////////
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
exports.uploadUserPhoto = upload.single('photo');

exports.ResizeUserPhoto = catchAsync(async (req, res, next) => {
  if (!req.file) return next();

  req.file.filename = `user-${req.user.id}-${Date.now()}.jpeg`;

  await sharp(req.file.buffer)
    .resize(500, 500)
    .toFormat('jpeg')
    .jpeg({ quality: 90 })
    .toFile(`public/img/users/${req.file.filename}`);

  next();
});

exports.updateMe = catchAsync(async (req, res, next) => {
  //1. create error if the user posts password
  console.log('req file:', req.file);
  console.log('req body:', req.body);

  if (req.body.password || req.body.passwordConfirm) {
    return next(new AppError('No password updates here. Use updateMyPassword route', 400));
  }
  //2. update the
  const filteredBody = filterObj(req.body, 'name', 'email');
  if (req.file) filteredBody.photo = req.file.filename;
  const updatedUser = await User.findByIdAndUpdate(req.user.id, filteredBody, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    status: 'success',
    data: updatedUser,
  });
});
///////////////////////////////////////////////////////////////////////////////
exports.getMe = (req, res, next) => {
  req.params.id = req.user.id;
  next();
};

exports.deleteMe = catchAsync(async (req, res, next) => {
  await User.findByIdAndUpdate(req.user.id, { active: false });

  res.status(204).json({
    status: 'success',
    data: null,
  });
});

//Do not update passwords with this function; it is for the admin only
exports.createUser = HandlerFactory.createOne(User);
exports.getAllUsers = HandlerFactory.getAll(User);
exports.getUser = HandlerFactory.getOne(User);
exports.updateUser = HandlerFactory.updateOne(User);
exports.deleteUser = HandlerFactory.deleteOne(User);
