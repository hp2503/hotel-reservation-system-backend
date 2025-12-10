const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  bookingReference: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  roomNumbers: [{
    type: Number,
    required: true
  }],
  roomIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: true
  }],
  numberOfRooms: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  totalTravelTime: {
    type: Number,
    required: true,
    min: 0
  },
  floors: [{
    type: Number
  }],
  status: {
    type: String,
    enum: ['active', 'cancelled', 'completed'],
    default: 'active',
    index: true
  },
  metadata: {
    horizontalDistance: Number,
    verticalDistance: Number,
    bookingStrategy: String
  }
}, {
  timestamps: true
});

// Indexes for performance
bookingSchema.index({ status: 1, createdAt: -1 });
bookingSchema.index({ bookingReference: 1 });

// Generate unique booking reference
bookingSchema.statics.generateReference = function() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `BK-${timestamp}-${random}`;
};

// Virtual for display
bookingSchema.virtual('roomDisplay').get(function() {
  return this.roomNumbers.join(', ');
});

// Instance method to cancel booking
bookingSchema.methods.cancel = async function() {
  const Room = mongoose.model('Room');
  
  // Release all rooms
  await Room.updateMany(
    { _id: { $in: this.roomIds } },
    { 
      $set: { 
        isBooked: false, 
        bookingId: null, 
        bookedAt: null 
      } 
    }
  );
  
  this.status = 'cancelled';
  return await this.save();
};

// Static method to get active bookings
bookingSchema.statics.getActiveBookings = async function() {
  return await this.find({ status: 'active' })
    .sort({ createdAt: -1 })
    .populate('roomIds', 'roomNumber floor position')
    .select('-__v');
};

// Pre-save validation
bookingSchema.pre('save', function(next) {
  if (this.numberOfRooms !== this.roomNumbers.length) {
    next(new Error('Number of rooms does not match room numbers length'));
  }
  if (this.numberOfRooms !== this.roomIds.length) {
    next(new Error('Number of rooms does not match room IDs length'));
  }
  next();
});

const Booking = mongoose.model('Booking', bookingSchema);

module.exports = Booking;