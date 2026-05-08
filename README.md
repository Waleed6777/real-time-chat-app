# Flow

Flow is a real-time chat web app I built with React, Flask-SocketIO, and SQLite. It supports account creation, direct messages, group rooms, online presence, typing indicators, and persistent chat history.

I built this project to practice full-stack development with real-time communication instead of only using standard REST API requests.

## Features

- User signup and login
- One-on-one direct messaging
- Group chat rooms
- Room creation and joining
- Real-time message sending and receiving
- Persistent message history stored in SQLite
- Online/offline presence indicators
- Typing indicators
- Dark Discord/Slack-inspired interface
- Responsive layout for desktop and smaller screens

## Tech Stack

### Frontend

- React
- Tailwind CSS
- Socket.IO Client
- Axios

### Backend

- Python
- Flask
- Flask-SocketIO
- SQLite
- JWT authentication
- bcrypt password hashing

## Project Structure

```text
flow/
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   ├── package-lock.json
│   └── .env.example
├── .gitignore
└── README.md
```

## Backend Setup

From the project root:

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python app.py
```

The backend runs on:

```text
http://localhost:5000
```

SQLite creates the local `chat.db` file automatically when the backend starts.

## Frontend Setup

Open a second terminal from the project root:

```bash
cd frontend
npm install
copy .env.example .env
npm start
```

The frontend runs on:

```text
http://localhost:3000
```

## Environment Variables

### Backend

Create `backend/.env` from `backend/.env.example`:

```env
JWT_SECRET=change-this-secret
DATABASE_PATH=chat.db
CLIENT_URL=http://localhost:3000
```

### Frontend

Create `frontend/.env` from `frontend/.env.example`:

```env
REACT_APP_BACKEND_URL=http://localhost:5000
```

## How I Tested It

To test the real-time features locally, I used two browser sessions:

1. Opened the app in a normal browser window.
2. Opened the app again in an incognito/private window.
3. Created two separate user accounts.
4. Sent direct messages between both users.
5. Created a group room from one account.
6. Joined the room from the second account.
7. Sent room messages from both users.
8. Refreshed the page to confirm message history persisted.
9. Checked online/offline presence and typing indicators.

## Notes

This project is intentionally kept simple. I focused on the main real-time chat features instead of adding extra features like file uploads, message reactions, or advanced permissions.

Local-only files such as `.env`, `chat.db`, `node_modules`, and production build files are ignored from Git.