
const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  roomNumber: {
    type: Number,
    required: [true, 'Room number is required'],
    unique: true,
    min: [101, 'Invalid room number'],
    max: [1007, 'Invalid room number']
  },
  floor: {
    type: Number,
    required: [true, 'Floor is required'],
    min: 1,
    max: 10
  },
  position: {
    type: Number,
    required: [true, 'Position is required'],
    min: 1,
    max: 10
  },
  isBooked: {
    type: Boolean,
    default: false,
    index: true
  },
  bookingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    default: null
  },
  bookedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
roomSchema.index({ floor: 1, position: 1 });
roomSchema.index({ isBooked: 1, floor: 1 });

// Virtual for room display
roomSchema.virtual('displayName').get(function() {
  return `Room ${this.roomNumber} (Floor ${this.floor})`;
});

// Static method to initialize rooms
roomSchema.statics.initializeRooms = async function() {
  const existingRooms = await this.countDocuments();
  if (existingRooms > 0) {
    return { message: 'Rooms already initialized', count: existingRooms };
  }

  const rooms = [];
  
  // Floors 1-9: 10 rooms each
  for (let floor = 1; floor <= 9; floor++) {
    for (let position = 1; position <= 10; position++) {
      rooms.push({
        roomNumber: floor * 100 + position,
        floor: floor,
        position: position,
        isBooked: false
      });
    }
  }
  
  // Floor 10: 7 rooms
  for (let position = 1; position <= 7; position++) {
    rooms.push({
      roomNumber: 1000 + position,
      floor: 10,
      position: position,
      isBooked: false
    });
  }

  await this.insertMany(rooms);
  return { message: 'Rooms initialized successfully', count: rooms.length };
};

// Static method to get available rooms
roomSchema.statics.getAvailableRooms = async function() {
  return await this.find({ isBooked: false })
    .sort({ floor: 1, position: 1 })
    .select('-__v');
};

// Static method to get rooms by floor
roomSchema.statics.getRoomsByFloor = async function(floor) {
  return await this.find({ floor })
    .sort({ position: 1 })
    .select('-__v');
};

// Instance method to book room
roomSchema.methods.book = async function(bookingId) {
  this.isBooked = true;
  this.bookingId = bookingId;
  this.bookedAt = new Date();
  return await this.save();
};

// Instance method to release room
roomSchema.methods.release = async function() {
  this.isBooked = false;
  this.bookingId = null;
  this.bookedAt = null;
  return await this.save();
};

// Pre-save validation
roomSchema.pre('save', function(next) {
  // Validate room number matches floor and position
  const expectedRoomNumber = this.floor < 10 
    ? this.floor * 100 + this.position 
    : 1000 + this.position;
  
  if (this.roomNumber !== expectedRoomNumber) {
    next(new Error('Room number does not match floor and position'));
  }
  next();
});

const Room = mongoose.model('Room', roomSchema);

module.exports = Room;