const Room          = require('../models/room.model');
const { logger }    = require('../utils/logger');
const { successResponse, errorResponse } = require('../utils/response');

class RoomController {
  /**
   * Initialize all rooms
   * @route POST /api/rooms/initialize
   */
  async initializeRooms(req, res, next) {
    try {
      const result = await Room.initializeRooms();
      
      return successResponse(res, result, 201);
    } catch (error) {
      logger.error(`Initialize rooms error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get all rooms
   * @route GET /api/rooms
   */
  async getAllRooms(req, res, next) {
    try {
      const { floor, isBooked } = req.query;
      
      let query = {};
      if (floor) query.floor = parseInt(floor);
      if (isBooked !== undefined) query.isBooked = isBooked === 'true';

      const rooms = await Room.find(query)
        .sort({ floor: 1, position: 1 })
        .select('-__v');

      return successResponse(res, {
        count: rooms.length,
        rooms
      });
    } catch (error) {
      logger.error(`Get rooms error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get available rooms
   * @route GET /api/rooms/available
   */
  async getAvailableRooms(req, res, next) {
    try {
      const rooms = await Room.getAvailableRooms();

      return successResponse(res, {
        count: rooms.length,
        rooms
      });
    } catch (error) {
      logger.error(`Get available rooms error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get rooms by floor
   * @route GET /api/rooms/floor/:floorNumber
   */
  async getRoomsByFloor(req, res, next) {
    try {
      const { floorNumber } = req.params;
      const floor = parseInt(floorNumber);

      if (floor < 1 || floor > 10) {
        return errorResponse(res, 'Floor must be between 1 and 10', 400);
      }

      const rooms = await Room.getRoomsByFloor(floor);

      return successResponse(res, {
        floor,
        count: rooms.length,
        rooms
      });
    } catch (error) {
      logger.error(`Get rooms by floor error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get room by number
   * @route GET /api/rooms/:roomNumber
   */
  async getRoomByNumber(req, res, next) {
    try {
      const { roomNumber } = req.params;

      const room = await Room.findOne({ roomNumber: parseInt(roomNumber) })
        .populate('bookingId');

      if (!room) {
        return errorResponse(res, 'Room not found', 404);
      }

      return successResponse(res, { room });
    } catch (error) {
      logger.error(`Get room error: ${error.message}`);
      next(error);
    }
  }

  /**
   * Get room occupancy summary
   * @route GET /api/rooms/occupancy/summary
   */
  async getOccupancySummary(req, res, next) {
    try {
      const summary = [];

      for (let floor = 1; floor <= 10; floor++) {
        const totalRooms = await Room.countDocuments({ floor });
        const bookedRooms = await Room.countDocuments({ floor, isBooked: true });
        const availableRooms = totalRooms - bookedRooms;
        const occupancyRate = totalRooms > 0 
          ? ((bookedRooms / totalRooms) * 100).toFixed(2) 
          : 0;

        summary.push({
          floor,
          totalRooms,
          bookedRooms,
          availableRooms,
          occupancyRate: parseFloat(occupancyRate)
        });
      }

      const totalRooms = await Room.countDocuments();
      const totalBooked = await Room.countDocuments({ isBooked: true });
      const totalAvailable = totalRooms - totalBooked;
      const overallOccupancyRate = ((totalBooked / totalRooms) * 100).toFixed(2);

      return successResponse(res, {
        overall: {
          totalRooms,
          bookedRooms: totalBooked,
          availableRooms: totalAvailable,
          occupancyRate: parseFloat(overallOccupancyRate)
        },
        floorWise: summary
      });
    } catch (error) {
      logger.error(`Get occupancy summary error: ${error.message}`);
      next(error);
    }
  }
}

module.exports = new RoomController();