import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import axios from "axios";
import { useTheme } from "../context/ThemeContext";
import { toast } from "react-toastify";
import { ScaleLoader } from "react-spinners";

const PrivateRoute = ({ children, allowedRoles }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(null);
  const { backendUrl } = useTheme();
  const userRole = localStorage.getItem("role");

  const handleSessionInvalidation = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("username");
    toast.error("Session expired. Please log in again.");
    setIsAuthenticated(false);
  };

  useEffect(() => {
    const verifyToken = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setIsAuthenticated(false);
        return;
      }
      try {
        await axios.get(`${backendUrl}/api/users/protected-route`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setIsAuthenticated(true);
      } catch (error) {
        setIsAuthenticated(false);
        localStorage.removeItem("token");
      }
    };
    verifyToken();
  }, [backendUrl]);

  if (isAuthenticated === null) {
    return (
      <div className="absolute inset-0 flex justify-center items-center bg-white/30 z-10 h-full">
        <div className="flex flex-col items-center gap-4">
          <ScaleLoader
            color="#1457f5"
            aria-label="Loading Spinner"
            data-testid="loader"
          />
          <p className="text-center text-gray-600 animate-pulse">
            Please Wait While We Are Loading...
          </p>
        </div>
      </div>
    ); // Or a spinner
  }

  // No token, redirect to login
  if (!localStorage.getItem("token")) {
    return <Navigate to="/login" replace />;
  }

  // Role-based access check
  if (allowedRoles && !allowedRoles.includes(userRole)) {
    toast.error("You do not have permission to access this page.");
    return <Navigate to="/login" replace />;
  }

  return isAuthenticated ? children : <Navigate to="/login" />;
};

export default PrivateRoute;
