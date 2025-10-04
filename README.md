# RentEase - Property Rental Management Platform

A comprehensive web application for managing rental properties, connecting landlords and tenants seamlessly.

## Features

### Account Management
- **Create Account** - Landlord, Tenant, Admin
- **Verify Account** - Email verification system
- **Edit Account** - Profile management
- **Settings** - User preferences and notifications
- **View Account Profile** - Detailed user profiles
- **Login/Logout** - Secure authentication

### Property Listings
- **Post Property Listing** - Landlords can create detailed property listings
- **Edit/Delete Property** - Landlords can manage their own properties
- **View Listed Properties** - All users can browse and search properties
- **Submit for Approval** - Landlords submit properties for admin review
- **Approve/Reject Listing** - Admins can approve or reject property listings
- **Unlist Property** - Landlords and admins can unlist properties

### Lease Agreement
- **Create Lease Agreement** - Landlords can create comprehensive lease agreements
- **Upload Lease File (PDF)** - Landlords can upload signed lease documents
- **View Lease Details** - Landlords, tenants, and admins can view lease information
- **Digital Signatures** - Both parties can sign lease agreements digitally
- **Lease Management** - Track lease status, expiration dates, and renewals
- **Document Management** - Download and manage lease PDF files

### Maintenance Request
- **Submit Maintenance Request** - Tenants can submit detailed maintenance requests
- **View Maintenance** - Landlords and tenants can view maintenance request details
- **Mark Maintenance** - Landlords can update maintenance request status and progress
- **Image Upload** - Upload photos of maintenance issues
- **Priority Management** - Set priority levels and urgency flags
- **Cost Tracking** - Track estimated and actual maintenance costs
- **Service Rating** - Tenants can rate completed maintenance services

### User Management
- **View User List** - Admins can view and manage all platform users
- **Filter by Role** - Filter users by role (Admin, Landlord, Tenant)
- **View Profile** - Detailed user profile view for all user types
- **Deactivate/Reactivate** - Admins can activate or deactivate user accounts
- **Bulk Operations** - Perform bulk actions on multiple users
- **User Statistics** - Comprehensive user analytics and insights
- **Export Data** - Export user data in CSV format

### Inquiry System
- **Submit Property Inquiries** - Tenants can submit detailed inquiries about properties
- **View Inquiries** - Landlords and tenants can view inquiry details and responses
- **Respond to Inquiries** - Landlords can respond to tenant inquiries
- **Inquiry Management** - Track inquiry status, priority, and type
- **File Attachments** - Upload supporting documents and images
- **Contact Preferences** - Set preferred contact methods and times
- **Inquiry Analytics** - Comprehensive inquiry statistics and insights

### Reports & Analytics
- **View Basic Metrics** - Landlords and admins can view key performance indicators
- **Generate Reports** - Create comprehensive reports on various aspects of the business
- **Filter by Date/Activity** - Filter analytics by custom date ranges and activity types
- **Export Reports** - Export reports in multiple formats (JSON, CSV, PDF)
- **Interactive Charts** - Visualize data with bar charts, pie charts, and line graphs
- **Real-time Analytics** - Live updates on property, lease, maintenance, and inquiry metrics
- **Financial Insights** - Revenue tracking and financial performance analytics

### User Roles
- **Landlords** - Property owners and managers
- **Tenants** - Property renters
- **Admins** - Platform administrators

## Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **Express Validator** - Input validation

### Frontend
- **React** - UI library
- **React Router** - Client-side routing
- **Tailwind CSS** - Styling
- **Axios** - HTTP client
- **React Hook Form** - Form handling
- **React Hot Toast** - Notifications
- **Lucide React** - Icons

## Installation

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or cloud)
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp config.env.example config.env
```

4. Update the `config.env` file with your configuration:
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/rentease
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRE=7d
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
FRONTEND_URL=http://localhost:3000
```

5. Start the backend server:
```bash
npm run dev
```

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

### Quick Start (Both Backend and Frontend)

From the root directory, you can install all dependencies and start both servers:

```bash
# Install all dependencies
npm run install-all

# Start both backend and frontend
npm run dev
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - User logout
- `GET /api/auth/verify/:token` - Verify email
- `POST /api/auth/resend-verification` - Resend verification email

### User Management
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `POST /api/users/profile-image` - Upload profile image
- `PUT /api/users/settings` - Update user settings
- `PUT /api/users/change-password` - Change password
- `PUT /api/users/deactivate` - Deactivate account
- `GET /api/users/:id` - Get user by ID

### Property Management
- `GET /api/properties` - Get all properties (public)
- `GET /api/properties/featured` - Get featured properties
- `GET /api/properties/:id` - Get single property
- `POST /api/properties` - Create new property (Landlord)
- `PUT /api/properties/:id` - Update property (Landlord/Admin)
- `DELETE /api/properties/:id` - Delete property (Landlord/Admin)
- `POST /api/properties/:id/submit` - Submit for approval (Landlord)
- `PUT /api/properties/:id/approve` - Approve/Reject property (Admin)
- `PUT /api/properties/:id/unlist` - Unlist property (Landlord/Admin)
- `POST /api/properties/:id/images` - Upload property images
- `DELETE /api/properties/:id/images/:imageId` - Delete property image
- `POST /api/properties/:id/favorite` - Toggle favorite status

### Lease Management
- `GET /api/leases` - Get user's lease agreements
- `GET /api/leases/:id` - Get single lease agreement
- `POST /api/leases` - Create new lease agreement (Landlord)
- `PUT /api/leases/:id` - Update lease agreement (Landlord/Admin)
- `DELETE /api/leases/:id` - Delete lease agreement (Landlord/Admin)
- `POST /api/leases/:id/upload` - Upload lease PDF file
- `GET /api/leases/:id/download` - Download lease PDF file
- `POST /api/leases/:id/sign` - Sign lease agreement (Landlord/Tenant)
- `GET /api/leases/stats/overview` - Get lease statistics

### Maintenance Management
- `GET /api/maintenance` - Get user's maintenance requests
- `GET /api/maintenance/:id` - Get single maintenance request
- `POST /api/maintenance` - Create new maintenance request (Tenant)
- `PUT /api/maintenance/:id` - Update maintenance request (Landlord/Tenant/Admin)
- `DELETE /api/maintenance/:id` - Delete maintenance request (Tenant/Admin)
- `POST /api/maintenance/:id/images` - Upload maintenance images
- `POST /api/maintenance/:id/documents` - Upload maintenance documents
- `GET /api/maintenance/:id/documents/:docId/download` - Download maintenance document
- `POST /api/maintenance/:id/rating` - Submit service rating (Tenant)
- `GET /api/maintenance/stats/overview` - Get maintenance statistics

### User Management
- `GET /api/admin/users` - Get all users (with pagination and filters)
- `GET /api/admin/users/:id` - Get user details
- `PUT /api/admin/users/:id` - Update user information
- `PUT /api/admin/users/:id/status` - Update user status (activate/deactivate, verify)
- `DELETE /api/admin/users/:id` - Delete user
- `PUT /api/admin/users/bulk` - Bulk update users (activate, deactivate, verify, delete)
- `GET /api/admin/users/:id/activity` - Get user activity logs
- `GET /api/admin/users/export` - Export users data (CSV/JSON)
- `POST /api/admin/create-admin` - Create admin user

### Inquiry Management
- `GET /api/inquiries` - Get user's inquiries (with pagination and filters)
- `GET /api/inquiries/:id` - Get single inquiry details
- `POST /api/inquiries` - Create new inquiry (Tenant)
- `PUT /api/inquiries/:id` - Update inquiry (Tenant/Landlord/Admin)
- `DELETE /api/inquiries/:id` - Delete inquiry (Tenant/Admin)
- `POST /api/inquiries/:id/attachments` - Upload inquiry attachments
- `POST /api/inquiries/:id/responses` - Add response to inquiry (Landlord/Admin)
- `PUT /api/inquiries/:id/read` - Mark inquiry as read
- `GET /api/inquiries/stats/overview` - Get inquiry statistics

### Reports & Analytics
- `GET /api/analytics/metrics` - Get basic metrics dashboard
- `GET /api/analytics/properties` - Get property analytics
- `GET /api/analytics/leases` - Get lease analytics
- `GET /api/analytics/maintenance` - Get maintenance analytics
- `GET /api/analytics/inquiries` - Get inquiry analytics
- `POST /api/analytics/reports` - Generate comprehensive reports
- `GET /api/analytics/export` - Export analytics data

### Admin Routes
- `GET /api/admin/stats` - Get platform statistics
- `GET /api/admin/properties` - Get all properties for admin
- `GET /api/admin/properties/stats` - Get property statistics
- `PUT /api/admin/properties/:id/status` - Update property status
- `PUT /api/admin/properties/:id/feature` - Feature/Unfeature property
- `DELETE /api/admin/properties/:id` - Delete property
- `PUT /api/admin/properties/bulk` - Bulk update properties
- `GET /api/admin/leases` - Get all lease agreements for admin
- `GET /api/admin/leases/stats` - Get lease statistics
- `PUT /api/admin/leases/:id/status` - Update lease status
- `DELETE /api/admin/leases/:id` - Delete lease agreement
- `PUT /api/admin/leases/bulk` - Bulk update lease agreements
- `GET /api/admin/leases/expiring` - Get expiring lease agreements
- `GET /api/admin/maintenance` - Get all maintenance requests for admin
- `GET /api/admin/maintenance/stats` - Get maintenance statistics
- `PUT /api/admin/maintenance/:id/status` - Update maintenance request status
- `PUT /api/admin/maintenance/:id/assign` - Assign maintenance request
- `PUT /api/admin/maintenance/:id/costs` - Update maintenance costs
- `DELETE /api/admin/maintenance/:id` - Delete maintenance request
- `PUT /api/admin/maintenance/bulk` - Bulk update maintenance requests
- `GET /api/admin/maintenance/urgent` - Get urgent maintenance requests
- `GET /api/admin/maintenance/overdue` - Get overdue maintenance requests

## Project Structure

```
rentease/
├── backend/
│   ├── config/
│   │   └── database.js
│   ├── middleware/
│   │   └── auth.js
│   ├── models/
│   │   └── User.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── users.js
│   │   └── admin.js
│   ├── uploads/
│   ├── config.env
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   ├── layout/
│   │   │   └── ui/
│   │   ├── contexts/
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   └── auth/
│   │   ├── App.js
│   │   └── index.js
│   ├── package.json
│   └── tailwind.config.js
├── package.json
└── README.md
```

## Features Overview

### User Authentication
- Secure JWT-based authentication
- Email verification system
- Password hashing with bcrypt
- Protected routes and middleware

### User Management
- Role-based access control (Landlord, Tenant, Admin)
- Profile management with image upload
- Settings and preferences
- Account deactivation

### Admin Panel
- User management and statistics
- Platform analytics
- User status management
- Comprehensive dashboard

### Responsive Design
- Mobile-friendly interface
- Modern UI with Tailwind CSS
- Accessible components
- Cross-browser compatibility

## Security Features

- Password hashing with bcrypt
- JWT token authentication
- Input validation and sanitization
- CORS configuration
- Rate limiting (can be added)
- File upload restrictions

## Development

### Running Tests
```bash
# Backend tests
cd backend && npm test

# Frontend tests
cd frontend && npm test
```

### Building for Production
```bash
# Build frontend
cd frontend && npm run build

# Start production server
cd backend && npm start
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License.

## Support

For support, email support@rentease.com or create an issue in the repository.
