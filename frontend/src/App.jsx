import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { GameProvider } from './context/GameContext';
import { ChatProvider } from './context/ChatContext';

import LoginRegister from './pages/LoginRegister';
import CompleteProfile from './pages/CompleteProfile';
import Dashboard from './pages/Dashboard';
import GameLayout from './pages/GameLayout';

import Friends from './pages/Friends';
import FriendProfile from './pages/FriendProfile';
import CasualPlaying from './pages/CasualPlaying';
import CasualTeamDetails from './pages/CasualPlaying/CasualTeamDetails';
import Tournament from './pages/Tournament';
import TournamentTeamDetails from './pages/Tournament/TournamentTeamDetails';
import LFG from './pages/LFG';
import LFGDetails from './pages/LFGDetails';
import Profile from './pages/Profile';

import './App.css';

// Route guards
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ color: 'var(--text-muted)', padding: '20px' }}>Verifying credentials...</div>;
  
  if (user) {
    if (!user.profileCompleted) {
      return <Navigate to="/complete-profile" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ color: 'var(--text-muted)', padding: '20px' }}>Loading TeamVerse...</div>;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!user.profileCompleted) {
    return <Navigate to="/complete-profile" replace />;
  }

  return children;
};

const ProfileCompletionRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ color: 'var(--text-muted)', padding: '20px' }}>Checking session...</div>;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.profileCompleted) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ChatProvider>
          <GameProvider>
            <Routes>
              {/* Auth check redirection to /login */}
              <Route path="/" element={<Navigate to="/login" replace />} />
              
              <Route path="/login" element={
                <PublicRoute>
                  <LoginRegister />
                </PublicRoute>
              } />
              
              <Route path="/complete-profile" element={
                <ProfileCompletionRoute>
                  <CompleteProfile />
                </ProfileCompletionRoute>
              } />

              <Route path="/dashboard" element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              } />

              {/* Profile Details Route */}
              <Route path="/profile" element={
                <PrivateRoute>
                  <Profile />
                </PrivateRoute>
              } />

              {/* Friend details accessed outside selected layouts */}
              <Route path="/friend-profile/:friendId" element={
                <PrivateRoute>
                  <FriendProfile />
                </PrivateRoute>
              } />

              {/* Game Specific Workspace Routes */}
              <Route path="/game/:gameProfileId" element={
                <PrivateRoute>
                  <GameLayout />
                </PrivateRoute>
              }>
                <Route path="friends" element={<Friends />} />
                <Route path="casual-playing" element={<CasualPlaying />} />
                <Route path="casual-team/:teamId" element={<CasualTeamDetails />} />
                <Route path="tournament" element={<Tournament />} />
                <Route path="tournament-team/:teamId" element={<TournamentTeamDetails />} />
                <Route path="lfg" element={<LFG />} />
                <Route path="lfg/:postId" element={<LFGDetails />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </GameProvider>
        </ChatProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
