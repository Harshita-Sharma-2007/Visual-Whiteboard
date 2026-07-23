# Collaborative Visual Whiteboard

A production-ready collaborative visual whiteboard platform similar to Excalidraw, Miro, and Figma Whiteboard.

## Tech Stack

### Frontend
- **React.js (Vite)**
- **Tailwind CSS** (v3)
- **Zustand** (Global state management)
- **Framer Motion** (Smooth hardware-accelerated animations)
- **React Router** (Routing & room parameters)
- **React Icons** (UI icons)
- **HTML5 Canvas** (Custom, highly optimized rendering engine)

### Backend
- **Node.js & Express.js**
- **Socket.IO** (Real-time collaborative events)
- **Redis** (Room presence, message logging, and board elements cache)
- **UUID & dotenv**

---

## Key Features

1. **Custom HTML5 Canvas Engine**:
   - Toolkits: Selection, Move, Resize, Delete, Text, Line, Arrow, Rectangle, Circle, Pencil, Brush, and Eraser.
   - Zooming (wheel & controls), panning (space drag & scrollbars), and reset coordinates.
   - Grid layout background with optional **Snap-to-Grid** positioning.
   - High-fidelity PDF, SVG, JSON export and import.
   - Smooth freehand brushes with quadratic Bézier interpolation.

2. **Real-time Synchronization**:
   - Instant visual drawing, resizing, and element dragging.
   - Live pointer movements displaying collaborator names and distinct avatar colors.
   - Presence Pool: Active collaborators listing with typing indicators.

3. **Built-in Sidebar Systems**:
   - **Collapsible Attachment Manager**: Link bookmarks, text nodes, markdown outlines, images, and files with previews.
   - **Collaborative Chat System**: Direct socket-integrated room chat with automatic scroll, timestamps, and typing alerts.
   - **AI Architecture Assistant**: Bounded context suggestions rendering SaaS architecture optimization strategies (e.g., authentication, single responsibility compliance, API gateways).

4. **Reliability & State Recovery**:
   - Redis hashing stores drawing history, ensuring boards load immediately on browser refreshes.
   - Auto-reconnect handling with local offline drawing cache.
   - Autosave intervals updating room keys automatically every 30 seconds.

---

## Installation & Running

### Requirements
- **Node.js** (v18+)
- **Docker** (For local Redis instance, optional)

### Step 1: Start Redis
To boot up Redis using Docker Compose:
```bash
docker-compose up -d
```
*Note: If Docker/Redis is not running, the backend server will automatically fall back to an in-memory caching system.*

### Step 2: Configure Environment Variables
Copy `.env.example` to `.env` in the server directory, and set relevant ports:
```bash
cp .env.example server/.env
```

### Step 3: Run Backend Server
```bash
cd server
npm install
npm run dev
```

### Step 4: Run Frontend Client
```bash
cd client
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.
