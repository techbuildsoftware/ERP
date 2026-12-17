import React from "react";

const RedTextBadge = ({ label }) => {
  return (
    <span
      className="inline-block px-2 py-0.5 rounded text-[15px] font-semibold bg-red-100 text-red-600"
    >
      {label}
    </span>
  );
};

export default RedTextBadge;
