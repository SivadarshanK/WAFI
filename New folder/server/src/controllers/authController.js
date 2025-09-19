const User = require('../models/User');
const jwt = require('jsonwebtoken');
const asyncHandler = require('../middleware/asyncHandler');
const ErrorResponse = require('../utils/errorResponse');

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
exports.register = asyncHandler(async (req, res, next) => {
    console.log(req.body);
  const { name, email, password } = req.body;

  // Create user
  const user = await User.create({
    name,
    email,
    password,
  });

  sendTokenResponse(user, 200, res);
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  // Validate email & password
  if (!email || !password) {
    return next(new ErrorResponse('Please provide an email and password', 400));
  }

  // Check for user
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    return next(new ErrorResponse('Invalid credentials', 401));
  }

  // Check if password matches
  const isMatch = await user.comparePassword(password);

  if (!isMatch) {
    return next(new ErrorResponse('Invalid credentials', 401));
  }

  sendTokenResponse(user, 200, res);
});

// Get token from model, create cookie and send response
const sendTokenResponse = (user, statusCode, res) => {
  // Create token
  const token = user.generateAuthToken();

  // Safely parse the cookie expiry days, default to 30 days if invalid/missing
  const cookieExpireDays = parseInt(process.env.JWT_COOKIE_EXPIRE, 10);
  const expiresInMs = (isNaN(cookieExpireDays) ? 30 : cookieExpireDays) * 24 * 60 * 60 * 1000;

  const options = {
    expires: new Date(Date.now() + expiresInMs),
    httpOnly: true,
  };

  if (process.env.NODE_ENV === 'production') {
    options.secure = true; // Set secure flag in production
    options.sameSite = 'strict'; // Consider adding SameSite attribute
  }

  // We are sending the token in the response body for the frontend to handle,
  // but also setting an httpOnly cookie for potential server-side rendering or security
  res
    .status(statusCode)
    .cookie('token', token, options)
    .json({
      success: true,
      token,
      user: { // Send back basic user info
        id: user._id,
        name: user.name,
        email: user.email,
      }
    });
}; 