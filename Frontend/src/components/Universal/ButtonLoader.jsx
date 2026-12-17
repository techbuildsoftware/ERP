import React from "react";
import { Loader2 } from "lucide-react";

const ButtonLoader = ({ className = "", size = 16, color = "currentColor" }) => {
  return (
    <Loader2 
      className={`animate-spin ${className}`} 
      size={size} 
      color={color}
    />
  );
};

export default ButtonLoader;
