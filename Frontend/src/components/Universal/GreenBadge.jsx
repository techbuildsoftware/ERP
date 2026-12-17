// import React from "react";

// function GreenBadge({ label }) {
//   return (
//     <span className="bg-green-600 text-white px-2 py-1 rounded text-xs font-normal">
//       {label}
//     </span>
//   );
// }

// export default GreenBadge;

import React from "react";

function GreenBadge({ label }) {
  const value = parseFloat(label);
  let badgeClass = "px-2 py-1 rounded text-xs font-normal";

  if (value > 0) {
    badgeClass += " bg-green-600 text-white";
  } else if(label==='Accepted'){
    badgeClass += " bg-green-200 text-green-800";
  }else if (value < 0) {
    badgeClass += " bg-red-600 text-white";
  } else {
    badgeClass += " bg-white text-gray-700"; // No badge styling for zero
  }

  return <span className={badgeClass}>{label}</span>;
}

export default GreenBadge;