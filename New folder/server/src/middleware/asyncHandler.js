const asyncHandler = fn => (req, res, next) => {
  Promise
    .resolve(fn(req, res, next))
    .catch(next); // Pass any caught errors to the next error handler
};

module.exports = asyncHandler; 