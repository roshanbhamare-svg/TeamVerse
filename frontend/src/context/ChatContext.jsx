import React, { createContext, useContext, useState } from 'react';

const ChatContext = createContext(null);

export const ChatProvider = ({ children }) => {
  // chatTarget = { type: 'friend'|'casualTeam'|'team', id }
  const [chatTarget, setChatTarget] = useState(null);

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
    <ChatContext.Provider value={{ chatTarget, openChatWithFriend, openChatWithTeam, clearChatTarget }}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => useContext(ChatContext);
