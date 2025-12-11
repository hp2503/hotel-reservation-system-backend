# 🏨 Hotel Booking System - Backend API

Production-ready REST API for the Hotel Room Reservation System with intelligent room allocation algorithm.

[![Deployed on Render](https://img.shields.io/badge/Deployed%20on-Render-46E3B7?style=flat-square&logo=render)](https://render.com)
[![Node.js](https://img.shields.io/badge/Node.js-v16+-339933?style=flat-square&logo=node.js)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb)](https://www.mongodb.com/cloud/atlas)

## 🚀 Live Demo

- **API Base URL**: `https://hotel-reservation-system-backend-ngzu.onrender.com/api`
- **Health Check**: `https://hotel-reservation-system-backend-ngzu.onrender.com/health`
- **Frontend**: [Hotel Booking Frontend](https://hotel-reservation-frontend-e8re1yx41-hp2503s-projects.vercel.app)

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [API Endpoints](#api-endpoints)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Running Locally](#running-locally)
- [Deployment](#deployment)
- [Algorithm](#algorithm)
- [Database Schema](#database-schema)

## ✨ Features

- **Smart Room Allocation**: Minimizes travel time between booked rooms
- **RESTful API**: Clean, documented endpoints
- **MongoDB Integration**: Scalable database with transactions
- **Security**: Helmet.js, CORS, rate limiting
- **Validation**: Express-validator for request validation
- **Error Handling**: Comprehensive error management
- **Logging**: Winston logger for production monitoring
- **Transaction Support**: ACID-compliant operations

## 🛠 Tech Stack

- **Runtime**: Node.js v16+
- **Framework**: Express.js v4.18
- **Database**: MongoDB v5+ (Atlas)
- **ODM**: Mongoose v7
- **Validation**: Express-validator v7
- **Security**: Helmet, CORS, Express-rate-limit
- **Logging**: Winston v3, Morgan

## 📡 API Endpoints

### Base URL
```
Production: https://hotel-reservation-system-backend-ngzu.onrender.com/api
Local: http://localhost:3000/api
```

### Health Check
```http
GET /health
```

### Rooms

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/rooms/initialize` | Initialize all 97 rooms |
| GET | `/api/rooms` | Get all rooms (with filters) |
| GET | `/api/rooms/available` | Get only available rooms |
| GET | `/api/rooms/floor/:floorNumber` | Get rooms by floor (1-10) |
| GET | `/api/rooms/:roomNumber` | Get specific room |
| GET | `/api/rooms/occupancy/summary` | Get occupancy statistics |

### Bookings

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/bookings` | Create new booking |
| GET | `/api/bookings` | Get all bookings (with filters) |
| GET | `/api/bookings/stats` | Get booking statistics |
| GET | `/api/bookings/:reference` | Get booking by reference |
| DELETE | `/api/bookings/:reference` | Cancel booking |
| POST | `/api/bookings/random-occupancy` | Generate random occupancy |
| POST | `/api/bookings/reset` | Reset all bookings |

### Example Requests

**Create Booking**:
```bash
curl -X POST https://hotel-reservation-system-backend-ngzu.onrender.com/api/bookings \
  -H "Content-Type: application/json" \
  -d '{"numberOfRooms": 3}'
```

**Response**:
```json
{
  "success": true,
  "data": {
    "booking": {
      "bookingReference": "BK-L2X8Z-ABC12",
      "roomNumbers": [101, 102, 103],
      "numberOfRooms": 3,
      "totalTravelTime": 2,
      "floors": [1],
      "status": "active",
      "metadata": {
        "bookingStrategy": "same_floor"
      }
    }
  }
}
```

## 📦 Installation

### Prerequisites

- Node.js v16.0.0 or higher
- npm v8.0.0 or higher
- MongoDB Atlas account (or local MongoDB v5+)

### Local Setup

```bash
# Clone repository
git clone https://github.com/hp2503/hotel-reservation-system-backend.git

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env with your configuration
nano .env

# Run development server
npm run dev
```

## ⚙️ Environment Variables

Create a `.env` file in the root directory:

```env
# Environment
NODE_ENV=development

# Server
PORT=3000

# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/hotel_booking?retryWrites=true&w=majority

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:4200

# Logging
LOG_LEVEL=info
```

### Production Environment Variables (Render)

Set these in your Render dashboard:

```env
NODE_ENV=production
PORT=3000
MONGODB_URI=mongodb+srv://{{username}}:{{password}}@clusteraws.kb0ruat.mongodb.net/?appName=clusterAWS
FRONTEND_URL=https://hotel-reservation-frontend-e8re1yx41-hp2503s-projects.vercel.app/
LOG_LEVEL=info
```

## 🎯 Running Locally

### Development Mode (with hot reload)
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

### Testing
```bash
npm test
```

Server will start on `http://localhost:3000`

## 🌐 Deployment on Render

### Step 1: Prepare Repository

Ensure these files are in your repository:
- `package.json`
- All source code files
- `.env.example` (not `.env`)

### Step 2: Deploy to Render

1. **Create Account**: Go to [Render.com](https://render.com) and sign up
2. **New Web Service**: Click "New +" → "Web Service"
3. **Connect Repository**: Link your GitHub repository

### Step 3: Configure Service

```
Name: hotel-reservation-system-backend
Region: Oregon (or closest to you)
Branch: main
Runtime: Node

Build Command: npm install
Start Command: npm start
```

### Step 4: Environment Variables

Add in Render dashboard:

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `PORT` | `3000` |
| `MONGODB_URI` | Your MongoDB Atlas connection string |
| `FRONTEND_URL` | Your Vercel frontend URL |
| `LOG_LEVEL` | `info` |

### Step 5: Deploy

Click "Create Web Service" and wait for deployment (5-10 minutes).

### Step 6: Verify Deployment

```bash
# Health check
curl https://hotel-reservation-system-backend-ngzu.onrender.com/health

# Initialize rooms
curl -X POST https://hotel-reservation-system-backend-ngzu.onrender.com/api/rooms/initialize

# Check rooms
curl https://hotel-reservation-system-backend-ngzu.onrender.com/api/rooms
```

## 🧮 Algorithm Explanation

### Room Allocation Strategy

**Goal**: Book 1-5 rooms with minimum travel time

**Priority Rules**:
1. Book all rooms on same floor (if possible)
2. If spanning floors, minimize total travel time
3. Consider vertical (2 min/floor) + horizontal (1 min/room) travel

**Algorithm Flow**:
```
1. Fetch available rooms
2. Try same-floor booking:
   - Group rooms by floor
   - Find floor with enough consecutive rooms
   - Calculate travel time
3. If same-floor fails, try cross-floor:
   - Generate room combinations
   - Calculate travel time for each
   - Select minimum time combination
4. Lock rooms with database transaction
5. Create booking record
```

**Time Complexity**: 
- Same floor: O(n log n)
- Cross floor: O(C(n,k)) with optimization

**Example**:
```
Request: 4 rooms
Available Floor 1: 101, 102, 105, 106
Result: Books 101-106 (same floor, 5 min)
```

## 🗄️ Database Schema

### Rooms Collection

```javascript
{
  roomNumber: Number,      // 101-1007
  floor: Number,           // 1-10
  position: Number,        // 1-10
  isBooked: Boolean,       // Default: false
  bookingId: ObjectId,     // Reference to Booking
  bookedAt: Date,
  createdAt: Date,
  updatedAt: Date
}

// Indexes
{ isBooked: 1, floor: 1 }
{ floor: 1, position: 1 }
```

### Bookings Collection

```javascript
{
  bookingReference: String,     // BK-XXXXX-XXXXX
  roomNumbers: [Number],        // [101, 102, 103]
  roomIds: [ObjectId],          // Room references
  numberOfRooms: Number,        // 1-5
  totalTravelTime: Number,      // Minutes
  floors: [Number],             // [1, 2]
  status: String,               // active/cancelled/completed
  metadata: {
    horizontalDistance: Number,
    verticalDistance: Number,
    bookingStrategy: String     // same_floor/cross_floor
  },
  createdAt: Date,
  updatedAt: Date
}

// Indexes
{ bookingReference: 1 }
{ status: 1, createdAt: -1 }
```

## 📁 Project Structure

```
hotel-reservation-system-backend/
├── server.js                    # Entry point
├── models/
│   ├── room.model.js           # Room schema & methods
│   └── booking.model.js        # Booking schema & methods
├── controllers/
│   ├── room.controller.js      # Room API handlers
│   └── booking.controller.js   # Booking API handlers
├── services/
│   └── booking.service.js      # Core business logic & algorithm
├── routes/
│   ├── room.routes.js          # Room endpoints
│   └── booking.routes.js       # Booking endpoints
├── middleware/
│   ├── error.middleware.js     # Global error handler
│   └── validation.middleware.js # Request validation
├── utils/
│   ├── logger.js               # Winston logger config
│   └── response.js             # Response helpers
├── logs/                        # Log files (gitignored)
├── .env.example                 # Environment template
├── .gitignore
├── package.json
└── README.md
```

## 🔒 Security Features

- ✅ **Helmet.js**: Security headers
- ✅ **CORS**: Cross-origin resource sharing
- ✅ **Rate Limiting**: 100 requests per 15 minutes
- ✅ **Input Validation**: Express-validator
- ✅ **MongoDB Injection**: Mongoose sanitization
- ✅ **Environment Variables**: Sensitive data protection
- ✅ **Transaction Support**: Data integrity

## 📊 Monitoring & Logging

### Logs Location
- **Development**: Console output
- **Production**: `logs/` directory
  - `logs/error.log` - Error logs
  - `logs/combined.log` - All logs

### Render Logs
Access logs in Render dashboard:
1. Go to your service
2. Click "Logs" tab
3. View real-time logs

### Log Levels
```
error: Critical errors
warn: Warning messages
info: General information (default)
debug: Detailed debug info
```

## 🐛 Troubleshooting

### MongoDB Connection Failed

**Issue**: Cannot connect to MongoDB Atlas

**Solutions**:
1. Check connection string in `.env`
2. Verify MongoDB Atlas IP whitelist (should include `0.0.0.0/0` for Render)
3. Ensure database user credentials are correct
4. Check network access settings in MongoDB Atlas

### CORS Errors

**Issue**: Frontend can't access API

**Solutions**:
1. Verify `FRONTEND_URL` in environment variables
2. Ensure it matches your Vercel URL exactly (with https://)
3. Restart Render service after changing environment variables

### Port Issues

**Issue**: Port already in use locally

**Solution**:
```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9

# Or change PORT in .env
PORT=5000
```

### Render Service Not Starting

**Solutions**:
1. Check Render logs for errors
2. Verify all environment variables are set
3. Ensure `package.json` has correct `start` script
4. Check MongoDB connection string

## 🧪 API Testing

### Using cURL

```bash
# Health check
curl https://hotel-reservation-system-backend-ngzu.onrender.com/health

# Get all rooms
curl https://hotel-reservation-system-backend-ngzu.onrender.com/api/rooms

# Create booking
curl -X POST https://hotel-reservation-system-backend-ngzu.onrender.com/api/bookings \
  -H "Content-Type: application/json" \
  -d '{"numberOfRooms": 2}'

# Get statistics
curl https://hotel-reservation-system-backend-ngzu.onrender.com/api/bookings/stats
```

### Using Postman

Import this collection:

**Base URL**: `https://hotel-reservation-system-backend-ngzu.onrender.com/`

**Endpoints to test**:
1. GET `/health`
2. POST `/api/rooms/initialize`
3. GET `/api/rooms`
4. POST `/api/bookings` with body: `{"numberOfRooms": 3}`
5. GET `/api/bookings`
6. GET `/api/rooms/occupancy/summary`

## 📈 Performance

- **Response Time**: < 200ms average
- **Throughput**: 100 requests per 15 minutes (rate limited)
- **Database Queries**: Optimized with indexes
- **Compression**: Enabled via gzip

## 📞 Support & Contact

**Developer**: Hardik Prashar  
**Repository**: [GitHub](https://github.com/hp2503/hotel-reservation-system-backend)  
**Frontend**: [Repository](https://github.com/hp2503/hotel-reservation-system-frontend)

## 📝 License

MIT License


---

**Quick Links**:
- [Frontend Repository](https://github.com/hp2503/hotel-reservation-system-frontend)
- [Live Application](https://hotel-reservation-frontend-e8re1yx41-hp2503s-projects.vercel.app/)
- [API Documentation](https://hotel-reservation-system-backend-ngzu.onrender.com/api)
