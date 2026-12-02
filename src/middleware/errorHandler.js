// Express 4 does not catch errors from async functions. wrap() forwards any rejected promise to next(err)
// so that the central errorHandler below handles it (no try/catch in every controller).
exports.wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
// Creates an Error carrying an HTTP status code (403, 404, ...) that errorHandler reads.
exports.httpError = (status, message) => Object.assign(new Error(message), { status });
exports.notFound = (req, res, next) => next(exports.httpError(404, 'Page not found'));
// Centralised error handling: 4 arguments = Express error middleware.
// Real server errors (500) are logged but the user only sees a generic message (no stack trace leak).
exports.errorHandler = (err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).render('error', {
    title: 'Error', status,
    message: status === 500 ? 'Something went wrong on the server.' : err.message,
  });
};
