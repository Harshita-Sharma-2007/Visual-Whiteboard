# 🎨 Visual Whiteboard

A real-time collaborative whiteboard application that enables multiple users to draw, chat, and collaborate together. The application uses WebSockets for instant synchronization and Redis for efficient room management, providing a smooth real-time collaboration experience.

## 🚀 Features

- 🖊️ Real-time collaborative drawing
- 👥 Multi-user collaboration
- 💬 Live chat system
- ⚡ Instant synchronization using WebSockets
- 🏠 Room-based collaboration
- 📦 Redis-powered room management
- 🎨 Responsive and clean UI
- ⚙️ Fast backend with Express.js
- 🔄 Real-time updates with Socket.IO
- 🐳 Docker support

## 🛠️ Tech Stack

### Frontend
- React.js
- Vite
- Tailwind CSS

### Backend
- Node.js
- Express.js
- Socket.IO

### Database / Cache
- Redis

### Others
- Docker
- WebSockets

## 📂 Project Structure

```
visual-whiteboard/
│
├── client/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── redis/
│   ├── routes/
│   ├── server.js
│   └── package.json
│
├── docker-compose.yml
├── .env.example
└── README.md
```

## ⚙️ Installation

### Clone Repository

```bash
git clone https://github.com/Harshita-Sharma-2007/Visual-Whiteboard.git
```

### Install Frontend

```bash
cd client
npm install
npm run dev
```

### Install Backend

```bash
cd ../server
npm install
npm run dev
```

### Start Redis (Docker)

```bash
docker start redis
```

## 📸 Screenshots

_Add screenshots of the application here._

## 👩‍💻 Author

**Harshita Sharma**

GitHub: https://github.com/Harshita-Sharma-2007

---

⭐ If you like this project, don't forget to star the repository.