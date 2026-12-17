import React from "react";

// Page title chip (kept under its original name so every page picks it up)
const RedTextBadge = ({ label }) => {
  return (
    <span className="bsw-title inline-flex items-center gap-2 text-[15px] font-semibold text-slate-800">
      <span className="inline-block h-4 w-1 rounded-full bg-blue-500" />
      {label}
    </span>
  );
};

export default RedTextBadge;
