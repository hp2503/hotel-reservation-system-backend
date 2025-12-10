const express             = require('express');
const router              = express.Router();
const bookingController   = require('../controllers/booking.controller');
const { validateRequest } = require('../middleware/validation.middleware');
const { body, param }     = require('express-validator');

// Get booking statistics (must be before /:reference)
router.get('/stats', bookingController.getBookingStats);

// Create booking
router.post('/', 
  [body('numberOfRooms').isInt({ min: 1, max: 5 }).withMessage('Number of rooms must be between 1 and 5')],
  validateRequest,
  bookingController.createBooking
);

// Get all bookings
router.get('/', bookingController.getAllBookings);

// Generate random occupancy
router.post('/random-occupancy', 
  [body('percentage').optional().isInt({ min: 0, max: 100 })],
  validateRequest,
  bookingController.generateRandomOccupancy
);

// Reset all bookings
router.post('/reset', bookingController.resetBookings);

// Get booking by reference
router.get('/:reference', 
  [param('reference').isString().matches(/^BK-/)],
  validateRequest,
  bookingController.getBookingByReference
);

// Cancel booking
router.delete('/:reference', 
  [param('reference').isString().matches(/^BK-/)],
  validateRequest,
  bookingController.cancelBooking
);

module.exports = router;