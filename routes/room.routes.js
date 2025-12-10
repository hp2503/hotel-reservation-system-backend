
const express           = require('express');
const router            = express.Router();
const roomController    = require('../controllers/room.controller');
const { validateRequest }     = require('../middleware/validation.middleware');
const { body, param, query }  = require('express-validator');

// Initialize rooms
router.post('/initialize', roomController.initializeRooms);

// Get all rooms with optional filters
router.get('/', 
  [
    query('floor').optional().isInt({ min: 1, max: 10 }),
    query('isBooked').optional().isBoolean()
  ],
  validateRequest,
  roomController.getAllRooms
);

// Get available rooms
router.get('/available', roomController.getAvailableRooms);

// Get occupancy summary
router.get('/occupancy/summary', roomController.getOccupancySummary);

// Get rooms by floor
router.get('/floor/:floorNumber', 
  [param('floorNumber').isInt({ min: 1, max: 10 })],
  validateRequest,
  roomController.getRoomsByFloor
);

// Get room by number
router.get('/:roomNumber', 
  [param('roomNumber').isInt({ min: 101, max: 1007 })],
  validateRequest,
  roomController.getRoomByNumber
);

module.exports = router;
