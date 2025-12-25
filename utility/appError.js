class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;

// class Error {
//   constructor(message) {
//     this.name = 'Error'; // The name of the error (default is "Error")
//     this.message = message || 'An error occurred'; // The error message
//     this.stack = new Error().stack; // The stack trace at the point where the error was created
//   }
// }
