# TeamVerse

> Game matchmaking and team management platform for competitive and casual gamers.

TeamVerse is a full-stack web application that helps gamers find suitable players, create and manage teams, participate in tournaments, find teammates through LFG (Looking For Group), manage game-specific profiles, and communicate with friends and team members from a single platform.

---

## Live Link : https://team-verse-nine.vercel.app

---

## ✨ Features

- **User Authentication:** Secure registration and login using JWT-based authentication with access and refresh tokens.
- **Game Profile Management:** Create and manage separate profiles for different games with information such as level, rank, region, preferred playtime, play style, and other game-specific details.
- **Player Matchmaking:** Find suitable players based on game, rank, region, language, preferred playtime, play style, and other matching criteria.
- **Player Discovery:** Search and discover players based on their game profiles and preferences.
- **Friends System:** Send friend requests, accept or reject requests, remove friends, search players, and view friend profiles.
- **Friend Chat:** Chat with friends directly through the platform.
- **Casual Team Management:** Create teams for casual gaming, invite friends, manage members, remove members, leave teams, and communicate with team members.
- **Tournament Team Management:** Create and manage teams for tournaments with leader, co-leader, and member roles.
- **Team Join Requests:** Players can request to join teams and team leaders can accept or reject requests.
- **Team Invitations:** Team leaders can invite players to join their teams.
- **Team Member Management:** Team leaders can manage members, remove players, and manage team leadership according to permissions.
- **Team Chat:** Team members can communicate through team-specific chat.
- **LFG (Looking For Group):** Create temporary posts to find players based on game, mode, rank, language, microphone requirement, play style, and number of players needed.
- **LFG Expiration:** LFG posts automatically expire after their configured expiry time and are removed from public listings.
- **Game Context:** Maintain the selected game context for game-specific operations and matchmaking.
- **Tournament Management:** Manage tournament-specific teams, players, leadership roles, invitations, join requests, and team communication.
- **Game Logos:** Supported games use predefined game logos instead of allowing users to upload arbitrary game logos.
- **Team Discovery:** Browse available teams, view their requirements, and request to join suitable teams.
- **Role-Based Team Management:** Team leaders and co-leaders have appropriate permissions for managing tournament teams.

---

## 🎮 Gaming System

TeamVerse allows users to create separate profiles for multiple supported games.

Each game profile can contain:

- Game
- Level
- Rank
- Region
- Preferred playtime
- Play style
- Languages
- Other game-specific information

Example:

```text
Game: Free Fire
Level: 51
Rank: Heroic
Region: India
Playtime: 8 PM - 9 PM
Play Style: Competitive
```

Game-specific profiles are used for matchmaking, player discovery, team formation, and LFG.

---

## 🤝 Matchmaking

TeamVerse uses player game profiles to help users find suitable teammates.

Matching can consider:

- Game
- Rank
- Level
- Region
- Language
- Preferred playtime
- Play style
- Game-specific requirements

The system helps players discover compatible teammates for both casual gaming and competitive gameplay.

---

## 👥 Team Management

TeamVerse supports team management for both casual gaming and tournament participation.

### Casual Teams

Players can:

- Create a casual team
- Invite friends
- View team members
- Remove members where authorized
- Leave a team
- Chat with team members

### Tournament Teams

Tournament teams support:

- Team leader
- Co-leader
- Team members
- Player invitations
- Join requests
- Accept/reject requests
- Member management
- Team chat
- Tournament-specific team information

Teams have configurable member limits. When a team reaches its maximum capacity, new players cannot join.

---

## 📢 LFG — Looking For Group

The LFG system allows players to create temporary posts to find teammates for a particular gaming session.

An LFG post can contain:

- Game
- Title
- Description
- Game mode
- Required rank
- Required languages
- Microphone requirement
- Play style
- Number of players needed
- Expiration time

Example:

```text
Game: Free Fire
Mode: Ranked
Required Rank: Heroic
Languages: Hindi, English
Mic Required: Yes
Players Needed: 2
Play Style: Competitive
```

LFG posts automatically expire after their configured lifetime and are removed from public listings.

---

## 💬 Chat System

TeamVerse provides communication between players through friend and team conversations.

### Friend Chat

Players can communicate directly with their friends.

### Team Chat

Team members can communicate inside their team.

Chat functionality is associated with the relevant:

- User
- Friend relationship
- Team
- Conversation

---

## 👤 Friends System

Users can:

- Search for players
- Send friend requests
- Accept friend requests
- Reject friend requests
- Remove friends
- View friend profiles
- Start conversations with friends

Accepted or rejected requests are removed from the pending request list.

---

## 🏆 Tournament System

Tournament mode provides features for competitive gameplay.

Players can:

- Create tournament teams
- Join tournament teams
- Send join requests
- Accept/reject requests
- Invite players
- Manage team members
- Assign leadership roles
- Communicate through team chat

Tournament teams support a leadership hierarchy:

```text
Leader
   ↓
Co-Leader
   ↓
Members
```

Team leadership permissions are protected by backend authorization.

---

## 🚀 Tech Stack

### Frontend
- React
- Vite
- JavaScript
- React Router DOM
- Axios
- CSS

### Backend
- Node.js
- Express.js
- REST APIs
- JWT
- bcrypt
- Cookie Parser
- CORS
- dotenv

### Database
- MongoDB
- Mongoose

### Authentication
- JWT Access Tokens
- JWT Refresh Tokens
- bcrypt password hashing

### Communication
- Friend Chat
- Team Chat
- Real-time messaging

---

## 🏗️ Project Structure

```text
TeamVerse/
│
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── middlewares/
│   │   └── utils/
│   │
│   ├── app.js
│   ├── index.js
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   │
│   ├── public/
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

---

## 🛠️ Setup & Installation

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd TeamVerse
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies

Open a new terminal:

```bash
cd frontend
npm install
```

---

## 🔑 Environment Variables

Create a `.env` file inside the `backend` directory.

```env
PORT=5000

MONGO_URI=your_mongodb_connection_string

ACCESS_TOKEN_SECRET=your_access_token_secret
ACCESS_TOKEN_EXPIRE=1d

REFRESH_TOKEN_SECRET=your_refresh_token_secret
REFRESH_TOKEN_EXPIRE=10d
```

> **Important:** Never commit `.env` files, database credentials, JWT secrets, or other sensitive credentials to GitHub.
>
> Add `.env` to your `.gitignore` file.

---

## 🏃 Running Locally

The backend and frontend need to run simultaneously in separate terminals.

### Start Backend

```bash
cd backend
npm run dev
```

The backend will normally run at:

```
http://localhost:5000
```

### Start Frontend

Open another terminal:

```bash
cd frontend
npm run dev
```

The frontend will normally run at:

```
http://localhost:5173
```

Open the frontend URL in your browser to use TeamVerse.

---
