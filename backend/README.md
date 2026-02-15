# Backend - Serverless Grievance Management System

## Overview
Express.js backend with local development server for the Grievance Management System. Simulates AWS Lambda functions for local development.

## Prerequisites
- Node.js 18+
- npm or yarn

## Installation
```bash
npm install
```

## Development
```bash
npm run dev
```

The backend will run on `http://localhost:4000`.

## Environment Variables
Create a `.env` file in the root directory:
```
JWT_SECRET=your-secret-key
USER_TABLE=Users
COMPLAINT_TABLE=Complaints
LOCAL_DB=1
PORT=4000
```

Default values will be used if not provided.

## Default Login Credentials
- **Citizen:** citizen@demo.com / password
- **Officer:** officer@demo.com / password  
- **Admin:** admin@demo.com / password

## API Endpoints

### Authentication
- `POST /register` - Register new user
- `POST /login` - User login
- `GET /verify` - Verify JWT token

### Complaints
- `POST /complaints` - File new complaint
- `GET /complaints/track` - Track complaint status
- `GET /complaints/my` - Get user's complaints
- `GET /complaints/assigned` - Get assigned complaints (officer)
- `PATCH /complaints/:complaintId/status` - Update complaint status
- `POST /admin/complaints/:complaintId/close` - Close complaint (admin)

### Admin
- `GET /admin/users` - Get all users
- `GET /admin/complaints` - Get all complaints

### Real-time
- `GET /events` - Server-Sent Events for real-time updates
- `GET /health` - Health check

## Features
- JWT authentication
- Role-based access control
- Local in-memory database for development
- Real-time updates with Server-Sent Events
- CORS enabled for frontend integration
- Password hashing with bcrypt

## Project Structure
```
├── Lambda/            # Lambda function simulations
│   ├── Auth/          # Authentication functions
│   ├── complaints/    # Complaint management
│   └── admin/         # Admin functions
├── Shared/            # Shared utilities
│   └── db.js          # Local database simulation
└── local-server.js    # Express server entry point
```
