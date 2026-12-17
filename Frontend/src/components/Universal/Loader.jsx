import React from "react";
import { FadeLoader, ScaleLoader } from "react-spinners";
function Loader({ loading }) {
  if (!loading) return null;

  return (
    <div className="absolute inset-0 flex justify-center items-center bg-white/30 z-10 h-full">
      <ScaleLoader
        color="#1457f5"
        aria-label="Loading Spinner"
        data-testid="loader"
      />
    </div>
  );
}

export default Loader;
