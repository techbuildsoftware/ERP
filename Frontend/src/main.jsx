import { StrictMode } from "react";
import AppErrorBoundary from "./components/Layout/AppErrorBoundary";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import { installMockBackend } from "./mock/install";

installMockBackend();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeProvider>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </ThemeProvider>
  </StrictMode>
);
