# Mindspace

A full-stack web application built with a **React + Vite** frontend and a **Node.js + Express** backend, using **MongoDB** for data persistence.

## Project Structure

mindspace/
├── backend/        # Express API server & database configuration
├── frontend/       # React (Vite) client application
├── .gitignore      # Excludes node_modules, .env, local data & backups
└── README.md

## Tech Stack

- **Frontend:** React, Vite, JavaScript, CSS
- **Backend:** Node.js, Express
- **Database:** MongoDB (Atlas)

## Getting Started

### 1. Clone the repository
git clone [https://github.com/shaizasiddiquedev/mindspace.git](https://github.com/shaizasiddiquedev/mindspace.git)
cd mindspace

### 2. Backend Setup
cd backend
npm install

Create a `.env` file inside the `backend/` folder (you can copy from `.env.example` if available) and add your environment variables:

PORT=5000
MONGO_URI=your_mongodb_connection_string

Start the backend server:
npm start

### 3. Frontend Setup
Open a new terminal window:
cd frontend
npm install
npm run dev

## Environment Variables & Security

Sensitive files such as `.env`, `node_modules/`, and local backup/data files are intentionally excluded from version control via `.gitignore`. Never commit real credentials or database URIs to the repository.

## Author

- **Shaiza Siddique** — [@shaizasiddiquedev](https://github.com/shaizasiddiquedev)
