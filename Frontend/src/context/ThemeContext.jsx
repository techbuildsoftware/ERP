import { createContext, useContext } from "react";

const ThemeContext = createContext();

export const useTheme = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }) => {
  const backendUrl =
    import.meta.env.VITE_BACKEND_URL || "";

  return (
    <ThemeContext.Provider value={{ backendUrl }}>
      {children}
    </ThemeContext.Provider>
  );
};
