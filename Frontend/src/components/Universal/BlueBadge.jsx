import React from "react";

function BlueBadge({ label }) {
  const value = parseFloat(label);
  let badgeClass = "px-2 py-1 rounded text-xs font-normal";

  if (value > 0) {
    badgeClass += " bg-blue-500 text-white"; // yellow badge for positive values
  } else {
    badgeClass += ""; // no extra styling for zero or negative values
  }

  return <span className={badgeClass}>{label}</span>;
}

export default BlueBadge;
