# StayCare – PG Management & Maintenance System

StayCare is a MERN-stack web application built to make PG maintenance management easier for both students and PG owners. It provides a common platform where students can report maintenance issues and management can track, assign and resolve them.

🌐 **Live Demo:** https://staycare-pg-management.vercel.app

## Features

### Student Portal
- Register and log in securely.
- Submit maintenance complaints with descriptions and images.
- Track complaint status and progress.
- View complaint history and management updates.
- Receive notifications about complaint updates.

### Management Portal
- View and manage student complaints.
- Acknowledge complaints and assign maintenance staff.
- Update work status from pending to resolved.
- Manage students, properties and rooms.
- View complaint activity history.
- Generate and download PDF audit reports.
- Share audit reports through WhatsApp.

### Additional Features
- Real-time notifications using Socket.IO.
- JWT-based authentication with HTTP-only cookies.
- Complaint activity tracking with timestamps.
- PDF generation using PDFKit.
- Role-based access for students and management.

## Tech Stack

| Frontend | Backend | Database |
|---|---|---|
| React.js | Node.js | MongoDB Atlas |
| Vite | Express.js | Mongoose |
| Tailwind CSS | Socket.IO | |
| Axios | JWT | |

**Other Tools:** Multer, PDFKit, bcrypt.js, React Router.

## How It Works

1. A student logs in and submits a maintenance complaint.
2. The complaint is saved in MongoDB.
3. Management receives a real-time notification.
4. Management reviews the issue and assigns maintenance staff.
5. Work progress and status are updated.
6. Once completed, the complaint is marked as resolved.
7. Management can generate a PDF containing the complaint details and complete activity history and share it through WhatsApp.

## Project Structure

```text
staycare-pg-management/
│
├── client/       # React frontend
│   ├── src/
│   └── package.json
│
├── server/       # Node.js backend
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   └── server.js
│
└── README.md
```

## Run Locally

**1. Clone the repository**

```bash
git clone https://github.com/Harishprajapat/staycare-pg-management.git

cd staycare-pg-management
```

**2. Install backend dependencies**

```bash
cd server
npm install
```

Create a `.env` file and configure your MongoDB connection string, JWT secret and other required environment variables using `.env.example` as a reference.

**3. Install frontend dependencies**

```bash
cd ../client
npm install
```

Configure the frontend environment variables using `.env.example`.

**4. Start the application**

Backend:

```bash
cd server
npm run dev
```

Frontend (in a separate terminal):

```bash
cd client
npm run dev
```

## Deployment

The application is deployed using:

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas
