import React, { createContext, useState, useContext, useEffect } from 'react';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [activeProfileContext, setActiveProfileContext] = useState(null);

  const switchActiveProfile = (profile) => {
    setActiveProfileContext(profile);
  };

  return (
    <AppContext.Provider value={{ activeProfileContext, switchActiveProfile }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);
