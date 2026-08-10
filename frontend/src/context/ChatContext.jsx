import React, { createContext, useContext, useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const ChatContext = createContext(null);

export const ChatProvider = ({ children }) => {
  const { user } = useAuth();
  // chatTarget = { type: 'friend'|'casualTeam'|'team', id }
  const [chatTarget, setChatTarget] = useState(null);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    let newSocket;
    if (user) {
      const token = localStorage.getItem('accessToken');
      if (token) {
        const socketUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
        newSocket = io(socketUrl, {
          auth: { token },
          query: { userId: user._id },
          transports: ['websocket'],
        });
        setSocket(newSocket);
      }
    }
    return () => {
      if (newSocket) newSocket.disconnect();
    };
  }, [user]);

  const openChatWithFriend = (friendId) => {
    setChatTarget({ type: 'friend', id: friendId });
  };

  const openChatWithTeam = (teamId, teamType = 'casualTeam') => {
    setChatTarget({ type: teamType, id: teamId });
  };

  const clearChatTarget = () => {
    setChatTarget(null);
  };

  return (
    <ChatContext.Provider value={{ chatTarget, openChatWithFriend, openChatWithTeam, clearChatTarget, socket }}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => useContext(ChatContext);
