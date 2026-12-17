import React from "react";

function GreenBadge({ label }) {
  const value = parseFloat(label);
  let badgeClass = "px-2 py-1 rounded text-xs font-normal";

  if (value > 0) {
    badgeClass += " bg-yellow-500 text-white"; // yellow badge for positive values
  } else {
    badgeClass += ""; // no extra styling for zero or negative values
  }

  return <span className={badgeClass}>{label}</span>;
}

export default GreenBadge;
