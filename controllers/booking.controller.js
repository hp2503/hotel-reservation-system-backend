const bookingService      = require('../services/booking.service');
const Booking             = require('../models/booking.model');
const { logger }          = require('../utils/logger');
const { successResponse, errorResponse } = require('../utils/response');

class BookingController {
  /**
   * Create a new booking
   * @route POST /api/bookings
   */
  async createBooking(req, res, next) {
    try {
      const { numberOfRooms } = req.body;

      // Validation
      if (!numberOfRooms || numberOfRooms < 1 || numberOfRooms > 5) {
        return errorResponse(res, 'Number of rooms must be between 1 and 5', 400);
      }

      const booking = await bookingService.createBooking(numberOfRooms);
      
      return successResponse(res, {
        booking,
        message: 'Booking created successfully'
      }, 201);
    } catch (error) {
      logger.error(`Create booking error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get all bookings
   * @route GET /api/bookings
   */
  async getAllBookings(req, res, next) {
    try {
      const { status } = req.query || req.params;
      
      let query = {};
      if (status) {
        query.status = status;
      }

      const bookings = await Booking.find(query)
        .sort({ createdAt: -1 })
        .populate('roomIds', 'roomNumber floor position')
        .select('-__v');

      return successResponse(res, {
        count: bookings.length,
        bookings
      });
    } catch (error) {
      logger.error(`Get bookings error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get booking by reference
   * @route GET /api/bookings/:reference
   */
  async getBookingByReference(req, res, next) {
    try {
      const { reference } = req.params;

      const booking = await Booking.findOne({ bookingReference: reference })
        .populate('roomIds', 'roomNumber floor position');

      if (!booking) {
        return errorResponse(res, 'Booking not found', 404);
      }

      return successResponse(res, { booking });
    } catch (error) {
      logger.error(`Get booking error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Cancel a booking
   * @route DELETE /api/bookings/:reference
   */
  async cancelBooking(req, res, next) {
    try {
      const { reference } = req.params;

      const booking = await Booking.findOne({ bookingReference: reference });

      if (!booking) {
        return errorResponse(res, 'Booking not found', 404);
      }

      if (booking.status !== 'active') {
        return errorResponse(res, 'Booking is not active', 400);
      }

      await booking.cancel();

      return successResponse(res, {
        message: 'Booking cancelled successfully',
        booking
      });
    } catch (error) {
      logger.error(`Cancel booking error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Generate random occupancy
   * @route POST /api/bookings/random-occupancy
   */
  async generateRandomOccupancy(req, res, next) {
    try {
      const { percentage } = req.body;
      const occupancyPercentage = percentage || 50;

      if (occupancyPercentage < 0 || occupancyPercentage > 100) {
        return errorResponse(res, 'Percentage must be between 0 and 100', 400);
      }

      const result = await bookingService.generateRandomOccupancy(occupancyPercentage);

      return successResponse(res, {
        ...result,
        message: 'Random occupancy generated successfully'
      });
    } catch (error) {
      logger.error(`Random occupancy error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Reset all bookings
   * @route POST /api/bookings/reset
   */
  async resetBookings(req, res, next) {
    try {
      const result = await bookingService.resetAllBookings();

      return successResponse(res, result);
    } catch (error) {
      logger.error(`Reset bookings error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get booking statistics
   * @route GET /api/bookings/stats
   */
  async getBookingStats(req, res, next) {
    try {
      const totalBookings = await Booking.countDocuments();
      const activeBookings = await Booking.countDocuments({ status: 'active' });
      const cancelledBookings = await Booking.countDocuments({ status: 'cancelled' });

      const Room = require('../models/room.model');
      const totalRooms = await Room.countDocuments();
      const bookedRooms = await Room.countDocuments({ isBooked: true });
      const availableRooms = totalRooms - bookedRooms;
      const occupancyRate = ((bookedRooms / totalRooms) * 100).toFixed(2);

      return successResponse(res, {
        bookings: {
          total: totalBookings,
          active: activeBookings,
          cancelled: cancelledBookings
        },
        rooms: {
          total: totalRooms,
          booked: bookedRooms,
          available: availableRooms,
          occupancyRate: parseFloat(occupancyRate)
        }
      });
    } catch (error) {
      logger.error(`Get stats error: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new BookingController();