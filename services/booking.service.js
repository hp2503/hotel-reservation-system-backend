
const Room = require('../models/room.model');
const Booking = require('../models/booking.model');
const { logger } = require('../utils/logger');

class BookingService {
  /**
   * Calculate travel time between two rooms
   * @param {Object} room1 - First room
   * @param {Object} room2 - Second room
   * @returns {Number} Total travel time in minutes
   */
  calculateTravelTime(room1, room2) {
    const verticalDistance = Math.abs(room1.floor - room2.floor);
    const horizontalDistance = room1.floor === room2.floor 
      ? Math.abs(room1.position - room2.position)
      : 0;
    
    const verticalTime = verticalDistance * 2; // 2 minutes per floor
    const horizontalTime = horizontalDistance * 1; // 1 minute per room
    
    return verticalTime + horizontalTime;
  }

  /**
   * Calculate total travel time for a set of rooms (from first to last)
   * @param {Array} rooms - Array of room objects
   * @returns {Object} Travel time details
   */
  calculateTotalTravelTime(rooms) {
    if (rooms.length <= 1) {
      return { 
        totalTime: 0, 
        horizontalDistance: 0, 
        verticalDistance: 0 
      };
    }

    const sortedRooms = [...rooms].sort((a, b) => {
      if (a.floor !== b.floor) return a.floor - b.floor;
      return a.position - b.position;
    });

    const firstRoom = sortedRooms[0];
    const lastRoom = sortedRooms[sortedRooms.length - 1];

    const verticalDistance = Math.abs(lastRoom.floor - firstRoom.floor);
    const horizontalDistance = firstRoom.floor === lastRoom.floor
      ? Math.abs(lastRoom.position - firstRoom.position)
      : 0;

    const totalTime = (verticalDistance * 2) + (horizontalDistance * 1);

    return { totalTime, horizontalDistance, verticalDistance };
  }

  /**
   * Find best rooms on a single floor
   * @param {Array} availableRooms - All available rooms
   * @param {Number} requiredRooms - Number of rooms needed
   * @returns {Array|null} Best rooms on single floor or null
   */
  findBestRoomsOnSingleFloor(availableRooms, requiredRooms) {
    const roomsByFloor = {};
    
    // Group rooms by floor
    availableRooms.forEach(room => {
      if (!roomsByFloor[room.floor]) {
        roomsByFloor[room.floor] = [];
      }
      roomsByFloor[room.floor].push(room);
    });

    let bestFloorRooms = null;
    let minTravelTime = Infinity;

    // Check each floor
    for (const floor in roomsByFloor) {
      const floorRooms = roomsByFloor[floor];
      
      if (floorRooms.length >= requiredRooms) {
        // Sort by position
        floorRooms.sort((a, b) => a.position - b.position);
        
        // Try to find consecutive or close rooms
        const selectedRooms = this.selectOptimalRoomsOnFloor(floorRooms, requiredRooms);
        const { totalTime } = this.calculateTotalTravelTime(selectedRooms);
        
        if (totalTime < minTravelTime) {
          minTravelTime = totalTime;
          bestFloorRooms = selectedRooms;
        }
      }
    }

    return bestFloorRooms;
  }

  /**
   * Select optimal rooms on a single floor
   * @param {Array} floorRooms - Rooms on a floor
   * @param {Number} requiredRooms - Number of rooms needed
   * @returns {Array} Selected rooms
   */
  selectOptimalRoomsOnFloor(floorRooms, requiredRooms) {
    if (floorRooms.length === requiredRooms) {
      return floorRooms;
    }

    // Try to find the most consecutive sequence
    let bestSequence = [];
    let minSpan = Infinity;

    for (let i = 0; i <= floorRooms.length - requiredRooms; i++) {
      const sequence = floorRooms.slice(i, i + requiredRooms);
      const span = sequence[sequence.length - 1].position - sequence[0].position;
      
      if (span < minSpan) {
        minSpan = span;
        bestSequence = sequence;
      }
    }

    return bestSequence;
  }

  /**
   * Find best rooms across multiple floors
   * @param {Array} availableRooms - All available rooms
   * @param {Number} requiredRooms - Number of rooms needed
   * @returns {Array} Best rooms across floors
   */
  findBestRoomsAcrossFloors(availableRooms, requiredRooms) {
    let bestCombination = [];
    let minTravelTime = Infinity;

    // Generate combinations and find the one with minimum travel time
    const combinations = this.generateCombinations(availableRooms, requiredRooms);
    
    for (const combination of combinations) {
      const { totalTime } = this.calculateTotalTravelTime(combination);
      
      if (totalTime < minTravelTime) {
        minTravelTime = totalTime;
        bestCombination = combination;
      }
    }

    return bestCombination;
  }

  /**
   * Generate combinations of rooms (optimized)
   * @param {Array} rooms - Available rooms
   * @param {Number} count - Number of rooms to select
   * @returns {Array} Array of combinations
   */
  generateCombinations(rooms, count) {
    const result = [];
    const maxCombinations = 1000; // Limit for performance
    
    // Optimized: prioritize consecutive floors
    const sortedRooms = [...rooms].sort((a, b) => {
      if (a.floor !== b.floor) return a.floor - b.floor;
      return a.position - b.position;
    });

    const backtrack = (start, current) => {
      if (current.length === count) {
        result.push([...current]);
        return;
      }
      
      if (result.length >= maxCombinations) return;

      for (let i = start; i < sortedRooms.length; i++) {
        current.push(sortedRooms[i]);
        backtrack(i + 1, current);
        current.pop();
      }
    };

    backtrack(0, []);
    return result;
  }

  /**
   * Main booking logic - Find optimal rooms
   * @param {Number} numberOfRooms - Number of rooms to book
   * @returns {Object} Booking result
   */
  async findOptimalRooms(numberOfRooms) {
    if (numberOfRooms < 1 || numberOfRooms > 5) {
      throw new Error('Number of rooms must be between 1 and 5');
    }

    const availableRooms = await Room.getAvailableRooms();

    if (availableRooms.length < numberOfRooms) {
      throw new Error(`Only ${availableRooms.length} rooms available. Cannot book ${numberOfRooms} rooms.`);
    }

    let selectedRooms;
    let strategy;

    // Strategy 1: Try to book on same floor first
    const sameFloorRooms = this.findBestRoomsOnSingleFloor(availableRooms, numberOfRooms);
    
    if (sameFloorRooms) {
      selectedRooms = sameFloorRooms;
      strategy = 'same_floor';
      logger.info(`Booking strategy: Same floor - ${selectedRooms.length} rooms found`);
    } else {
      // Strategy 2: Book across floors minimizing travel time
      selectedRooms = this.findBestRoomsAcrossFloors(availableRooms, numberOfRooms);
      strategy = 'cross_floor';
      logger.info(`Booking strategy: Cross floor - ${selectedRooms.length} rooms selected`);
    }

    const travelTimeDetails = this.calculateTotalTravelTime(selectedRooms);

    return {
      rooms: selectedRooms,
      travelTime: travelTimeDetails,
      strategy
    };
  }

  /**
   * Create a new booking
   * @param {Number} numberOfRooms - Number of rooms to book
   * @returns {Object} Created booking
   */
  async createBooking(numberOfRooms) {
    const session = await Booking.startSession();
    session.startTransaction();

    try {
      // Find optimal rooms
      const { rooms, travelTime, strategy } = await this.findOptimalRooms(numberOfRooms);

      // Create booking
      const bookingReference = Booking.generateReference();
      const roomIds = rooms.map(r => r._id);
      const roomNumbers = rooms.map(r => r.roomNumber);
      const floors = [...new Set(rooms.map(r => r.floor))];

      const booking = new Booking({
        bookingReference,
        roomNumbers,
        roomIds,
        numberOfRooms,
        totalTravelTime: travelTime.totalTime,
        floors,
        status: 'active',
        metadata: {
          horizontalDistance: travelTime.horizontalDistance,
          verticalDistance: travelTime.verticalDistance,
          bookingStrategy: strategy
        }
      });

      await booking.save({ session });

      // Update rooms
      await Room.updateMany(
        { _id: { $in: roomIds } },
        { 
          $set: { 
            isBooked: true, 
            bookingId: booking._id, 
            bookedAt: new Date() 
          } 
        },
        { session }
      );

      await session.commitTransaction();
      
      logger.info(`Booking created: ${bookingReference} - ${numberOfRooms} rooms`);
      
      return booking;
    } catch (error) {
      await session.abortTransaction();
      logger.error(`Booking creation failed: ${error.message}`);
      throw error;
    } finally {
      session.endSession();
    }
  }

  /**
   * Generate random occupancy
   * @param {Number} percentage - Percentage of rooms to occupy (0-100)
   * @returns {Object} Result
   */
  async generateRandomOccupancy(percentage = 50) {
    const session = await Room.startSession();
    session.startTransaction();

    try {
      // Reset all rooms first
      await Room.updateMany(
        {},
        { 
          $set: { 
            isBooked: false, 
            bookingId: null, 
            bookedAt: null 
          } 
        },
        { session }
      );

      await Booking.updateMany(
        { status: 'active' },
        { $set: { status: 'cancelled' } },
        { session }
      );

      const allRooms = await Room.find({}).session(session);
      const roomsToBook = Math.floor((allRooms.length * percentage) / 100);
      
      // Shuffle rooms
      const shuffled = allRooms.sort(() => 0.5 - Math.random());
      const selectedRooms = shuffled.slice(0, roomsToBook);

      // Create individual bookings
      const bookings = [];
      for (const room of selectedRooms) {
        const bookingReference = Booking.generateReference();
        const booking = new Booking({
          bookingReference,
          roomNumbers: [room.roomNumber],
          roomIds: [room._id],
          numberOfRooms: 1,
          totalTravelTime: 0,
          floors: [room.floor],
          status: 'active',
          metadata: {
            horizontalDistance: 0,
            verticalDistance: 0,
            bookingStrategy: 'random'
          }
        });
        
        await booking.save({ session });
        bookings.push(booking);

        room.isBooked = true;
        room.bookingId = booking._id;
        room.bookedAt = new Date();
        await room.save({ session });
      }

      await session.commitTransaction();
      
      logger.info(`Random occupancy generated: ${bookings.length} rooms booked`);
      
      return {
        roomsBooked: bookings.length,
        totalRooms: allRooms.length,
        occupancyRate: percentage,
        bookings
      };
    } catch (error) {
      await session.abortTransaction();
      logger.error(`Random occupancy generation failed: ${error.message}`);
      throw error;
    } finally {
      session.endSession();
    }
  }

  /**
   * Reset all bookings
   * @returns {Object} Result
   */
  async resetAllBookings() {
    const session = await Room.startSession();
    session.startTransaction();

    try {
      await Room.updateMany(
        {},
        { 
          $set: { 
            isBooked: false, 
            bookingId: null, 
            bookedAt: null 
          } 
        },
        { session }
      );

      await Booking.updateMany(
        { status: 'active' },
        { $set: { status: 'cancelled' } },
        { session }
      );

      await session.commitTransaction();
      
      logger.info('All bookings reset');
      
      return { message: 'All bookings reset successfully' };
    } catch (error) {
      await session.abortTransaction();
      logger.error(`Reset failed: ${error.message}`);
      throw error;
    } finally {
      session.endSession();
    }
  }
}

module.exports = new BookingService();