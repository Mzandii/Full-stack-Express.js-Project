const path = require('path');
const express = require('express');
const morgan = require('morgan');
const mongoSanitize = require('express-mongo-sanitize');
const xssClean = require('xss-clean');
const hpp = require('hpp');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const AppError = require('./utility/appError');
const globalErrorHandler = require('./controllers/errorController');
const tourRouter = require('./routes/tourRoutes');
const userRouter = require('./routes/userRoutes');
const reviewRouter = require('./routes/reviewRoutes');
const testRouter = require('./routes/testRoutes');
const viewRouter = require('./routes/viewRoutes');
const bookingRouter = require('./routes/bookingRoutes');
const cors = require('cors');
const limiter = require('./utility/rateLimit');

const app = express();

app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));

// 8.Static files middleware:http://localhost:3000/overview.html
//app.use(express.static(`${__dirname}/public`));
app.use(express.static(path.join(__dirname, 'public')));

//1.security http headers
//CSP is a whitelist system that tells browsers which resources your//
// page is allowed to load. It's one of the most powerful security headers.
app.use(
  helmet.contentSecurityPolicy({
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'",
        'https://cdnjs.cloudflare.com',
        'https://unpkg.com',
        'https://js.stripe.com', // Add this
        "'unsafe-inline'", // Temporary for testing
      ],
      styleSrc: [
        "'self'",
        'https://fonts.googleapis.com',
        'https://unpkg.com',
        "'unsafe-inline'",
      ],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
      connectSrc: [
        "'self'",
        'ws://localhost:*',
        'ws://127.0.0.1:*',
        'http://localhost:*',
        'http://localhost:3000',
        'http://127.0.0.1:*',
        'http://127.0.0.1:3000',
        'https://cdnjs.cloudflare.com',
        'https://api.stripe.com', // Add this
      ],
      frameSrc: ["'self'", 'https://js.stripe.com'], // Add this
      childSrc: ["'self'", 'blob:', 'https://js.stripe.com'], // Add this
    },
  }),
);
// Cross Origin Resource Sharing: CORS
// Cross Origin Resource Sharing: CORS
app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin) return callback(null, true);

      const allowedOrigins = [
        'http://localhost:3000',
        'https://localhost:3000',
        'http://127.0.0.1:3000', // ← ADD THIS
        'https://127.0.0.1:3000', // ← ADD THIS
      ];

      if (allowedOrigins.indexOf(origin) !== -1) {
        return callback(null, true);
      } else {
        console.log('Blocked by CORS:', origin);
        return callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'Accept',
    ],
  }),
);

// Explicitly handle preflight requests
//app.options('*', cors());
// 2.Logging middleware
app.use(morgan('dev'));

// 3.Limiter
app.use('/api', limiter);

// 4.Middleware to parse JSON bodies into req.body
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// 5.Data sanitization against NoSQl querry injection
app.use(mongoSanitize());

// 6.Data sanitization against XSS
app.use(xssClean());

//7.prevent parameter pollution
app.use(
  hpp({
    whitelist: [
      'duration',
      'ratingsAverage',
      'ratingsQuantity',
      'maxGroupSize',
      'difficulty',
      'price',
    ],
  }),
);

// 9.test middleware
app.use((req, res, next) => {
  req.requestTime = new Date().toISOString();
  // console.log(req.cookies);
  next();
});

//10.Route handlers
app.use('/', viewRouter);
app.use('/api/v1/users', userRouter);
app.use('/api/v1/tours', tourRouter);
app.use('/api/v1/reviews', reviewRouter);
app.use('/api/v1/bookings', bookingRouter);
app.use('/api/v1/test', testRouter);

// 11.Catch-all for any routes not handled above
app.all('*', (req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!!`, 404));
});

app.use(globalErrorHandler);
// 12. Export the app
module.exports = app;

// Error Creation: You create an error using new AppError(message, statusCode).
// Error Propagation: You pass the error to the next middleware using next(err).
// Error Handling: The error handling middleware processes the error, logs it, and sends a response to the client.

// const limiter = rateLimit({
//   windowMs: 60 * 60 * 1000, // 60 minutes
//   limit: 100, // Replace `max` with `limit` (same functionality)
//   message: 'too many requests from this IP. Try again after one hour',
//   standardHeaders: true, // Enable RFC-compliant `RateLimit-*` headers
//   legacyHeaders: false, // Disable deprecated `X-RateLimit-*` headers
//   ipv6Subnet: 56, // IPv6 subnet mask (56 is moderate)
// });

// app.get('/', async (req, res) => {
//   try {
//     const tour = await Tour.findOne({ _id: '5c88fa8cf4afda39709c2961' });
//     res.status(200).render('test', {
//       tour,
//       user: 'Daniel',
//     });
//   } catch (err) {
//     res.status(500).send('Error fetching tour');
//   }
// });
