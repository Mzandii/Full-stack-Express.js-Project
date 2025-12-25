const crypto = require('crypto');
const { promisify } = require('util');
const jwt = require('jsonwebtoken');
const Email = require('../utility/email');
const User = require('../model/userModel');
const catchAsync = require('../utility/catchAsync');
const AppError = require('../utility/appError');

const signToken = (id) =>
  jwt.sign({ id: id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });

// const signToken = (id) => {
//   return jwt.sign({ id: id }, process.env.JWT_SECRET, {
//     expiresIn: process.env.JWT_EXPIRES_IN,
//   });
// };

const isDevelopment = process.env.NODE_ENV === 'development';

// const cookieOptions = {
//   expires: new Date(
//     Date.now() + process.env.JWT_COOKIE_EXPIRES_IN * 24 * 60 * 60 * 1000,
//   ),
//   httpOnly: true,
//   secure: isDevelopment ? false : true, // false for HTTP development
//   sameSite: isDevelopment ? 'lax' : 'none', // lax for same-site in development
// };
// Convert to number and provide fallback
const cookieExpiresDays = parseInt(process.env.JWT_COOKIE_EXPIRES_IN) || 90;

const cookieOptions = {
  expires: new Date(Date.now() + cookieExpiresDays * 24 * 60 * 60 * 1000),
  httpOnly: true,
  secure: isDevelopment ? false : true,
  sameSite: isDevelopment ? 'lax' : 'none',
};

if (process.env.NODE_ENV === 'production') cookieOptions.secure = true;

const createSendToken = (user, statusCode, res) => {
  const token = signToken(user._id);
  res.cookie('jwt', token, cookieOptions);
  user.password = undefined;
  res.status(statusCode).json({
    status: 'success',
    token,
    data: {
      user,
    },
  });
};

// const createSendToken = (user, statusCode, res) => {
//   console.log('🔄 Creating token for user:', user._id);

//   try {
//     // Test the signToken function first
//     console.log('🔑 Testing signToken function...');
//     const token = signToken(user._id);
//     console.log('✅ Token created successfully');
//     console.log('📝 Token length:', token.length);

//     // Test cookie options
//     console.log('🍪 Cookie options:', {
//       expires: cookieOptions.expires,
//       httpOnly: cookieOptions.httpOnly,
//       secure: cookieOptions.secure,
//       sameSite: cookieOptions.sameSite,
//     });

//     // Test the date
//     console.log('📅 Cookie expiration date:', cookieOptions.expires);
//     console.log(
//       '📅 Is valid date?',
//       cookieOptions.expires instanceof Date && !isNaN(cookieOptions.expires),
//     );

//     // Set the cookie
//     console.log('🍪 Setting cookie...');
//     res.cookie('jwt', token, cookieOptions);

//     // Remove password
//     user.password = undefined;

//     console.log('📤 Sending final response...');
//     res.status(statusCode).json({
//       status: 'success',
//       token,
//       data: {
//         user,
//       },
//     });
//     console.log('🎉 Response sent successfully!');
//   } catch (error) {
//     console.error('❌ ERROR in createSendToken:', error);
//     console.error('❌ Error stack:', error.stack);
//     res.status(500).json({
//       status: 'error',
//       message: 'Internal server error during login',
//     });
//   }
// };

exports.signup = catchAsync(async (req, res, next) => {
  const newUser = await User.create({
    name: req.body.name, //required
    role: req.body.role,
    email: req.body.email, //required
    password: req.body.password, //required
    passwordConfirm: req.body.passwordConfirm, //required
    passwordChangedAt: req.body.passwordChangedAt,
  });
  const url = `${req.protocol}://${req.get('host')}/me`;
  console.log(url);
  await new Email(newUser, url).sendWelcome();
  createSendToken(newUser, 201, res);
});

const loginAttempts = {}; // Store login attempts globally
const MAX_ATTEMPTS = 5;
const BLOCK_TIME = 60 * 60 * 1000; // 1 hour in milliseconds

exports.login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  // Check for email and password
  if (!email || !password) {
    return next(new AppError('Please provide email and password', 401));
  }

  // Check if the user is blocked
  if (loginAttempts[email]) {
    const { attempts, lastAttempt } = loginAttempts[email];
    if (attempts >= MAX_ATTEMPTS && Date.now() - lastAttempt < BLOCK_TIME) {
      return res.status(403).json({ message: 'Too many failed attempts. Please try again later.' });
    }
  }
  // Find the user by email
  const user = await User.findOne({ email }).select('+password');

  // Check if user exists and if the password is correct
  if (!user || !(await user.correctPassword(password, user.password))) {
    // Increment the failed attempts
    if (!loginAttempts[email]) {
      loginAttempts[email] = { attempts: 0, lastAttempt: Date.now() };
    }
    loginAttempts[email].attempts += 1;
    loginAttempts[email].lastAttempt = Date.now();

    // Check if the user is now blocked
    if (loginAttempts[email].attempts >= MAX_ATTEMPTS) {
      return res.status(403).json({ message: 'Too many failed attempts. Please try again later.' });
    }

    return next(new AppError('Incorrect email or password', 400));
  }

  // Successful login
  delete loginAttempts[email]; // Clear attempts on successful login
  createSendToken(user, 200, res);
  // const token = signToken(user._id);
  // res.status(200).json({
  //   status: 'success',
  //   token,
  // });
});
exports.login_test = catchAsync(async (req, res, next) => {
  console.log('🔐 Login attempt - Request body:', req.body);

  const { email, password } = req.body;

  // Check for email and password
  if (!email || !password) {
    return next(new AppError('Please provide email and password', 401));
  }

  // Find the user by email
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    return next(new AppError('Incorrect email or password', 400));
  }

  const isPasswordCorrect = await user.correctPassword(password, user.password);

  if (!isPasswordCorrect) {
    return next(new AppError('Incorrect email or password', 400));
  }

  // Successful login
  createSendToken(user, 200, res);
});

exports.logout = (req, res) => {
  res.cookie('jwt', 'logedout', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true,
  });
  res.status(200).json({
    status: 'success',
  });
};

exports.protect = catchAsync(async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies.jwt) {
    token = req.cookies.jwt;
  }
  if (!token) {
    return next(new AppError('you are not logged in. Please log in'), 401);
  }

  const decoded = await promisify(jwt.verify)(token, process.env.JWT_SECRET);
  const currentUser = await User.findById(decoded.id);
  if (!currentUser) {
    return next(new AppError('user does not exist', 401));
  }

  if (currentUser.changedPasswordAfter(decoded.iat)) {
    return next(new AppError('user recently changed password. please log in agin', 401));
  }
  req.user = currentUser;
  res.locals.user = currentUser;

  next();
});

// Only for rendered pages. There will be no errors.
exports.isLoggedIn = async (req, res, next) => {
  if (req.cookies.jwt) {
    try {
      // 1) verify the token
      const decoded = await promisify(jwt.verify)(req.cookies.jwt, process.env.JWT_SECRET);

      //2) check if the user still exits
      const currentUser = await User.findById(decoded.id);
      if (!currentUser) {
        return next();
      }
      if (currentUser.changedPasswordAfter(decoded.iat)) {
        return next();
      }

      //3) there is a loggin in user
      res.locals.user = currentUser;
      return next();
    } catch (err) {
      return next();
    }
  }
  next();
};

exports.restrictTo =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new AppError('this is a restricted route'), 403);
    }
    next();
  };

// exports.restrictTo = (...roles) => {
//   return (req, res, next) => {
//     if (!roles.includes(req.user.role)) {
//       return next(new AppError('this is a restricted route'), 403);
//     }
//     next();
//   };
// };

exports.forgotPassword = catchAsync(async (req, res, next) => {
  const user = await User.findOne({ email: req.body.email });
  if (!user) {
    return next(new AppError('There is no user with that email adress', 404));
  }
  const resetToken = user.createPasswordResetToken();

  await user.save({ validateBeforeSave: false });
  // const message = `please submit a patch request with your password and
  // password confirm to ${resetURL}\n if you did not forget your password please
  // ignore this email `;
  try {
    const resetURL = `${req.protocol}://${req.get('host')}/api/v1/users/resetPassword/${resetToken}`;
    await new Email(user, resetURL).sendPasswordReset();

    res.status(200).json({
      status: 'success',
      message: 'token sent to mail',
    });
  } catch (err) {
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });
    return next(new AppError('we could not send the email. try again later'), 500);
  }
  //  next();
});

exports.resetPassword = catchAsync(async (req, res, next) => {
  //console.log(req.params);
  //1) get user based on the token
  const hashedToken = crypto.createHash('sha256').update(req.params.token.trim()).digest('hex');
  //2) if token is not expired and there is a user, set the new password
  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  });

  //3) update the password for the current user
  if (!user) {
    return next(new AppError('token is invalid or has expired ', 400));
  }
  user.password = req.body.password;
  user.passwordConfirm = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();
  //4) log the user in and send the jwt
  createSendToken(user, 200, res);
  // const token = signToken(user._id);
  // res.status(200).json({
  //   status: 'sucess',
  //   token,
  // });
});

exports.updatePassword = catchAsync(async (req, res, next) => {
  // 1. Get the user from the collection
  const user = await User.findById(req.user.id).select('+password');
  if (!user) {
    return next(new AppError('User  not found', 404));
  }

  // 2. Check if the posted password is correct

  if (!(await user.correctPassword(req.body.currentPassword, user.password))) {
    return next(new AppError('Incorrect current password', 401));
  }

  // 3. If so, update the password
  user.password = req.body.password;
  user.passwordConfirm = req.body.passwordConfirm;
  await user.save(); // This will also hash the password if you have a pre-save hook

  // 5. Send JWT to log the user in
  createSendToken(user, 200, res);
  // const token = signToken(user._id);
  // res.status(200).json({
  //   status: 'success',
  //   message: 'Password updated successfully',
  //   token: token,
  // });
});
