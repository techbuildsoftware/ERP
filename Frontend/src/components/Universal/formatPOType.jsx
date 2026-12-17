import React from "react";

const formatPOType = (type) => {
  let label = "-";
  let colorClasses = "bg-gray-300 text-gray-700";

  switch (type) {
    case "single-po":
      label = "Single PO";
      colorClasses = "bg-blue-100 text-blue-600";
      break;
    case "scatter-po":
      label = "Scatter PO";
      colorClasses = "bg-green-100 text-green-900";
      break;
    case "rc-po":
      label = "RC PO";
      colorClasses = "bg-yellow-100 text-yellow-900";
      break;
    default:
      label = type || "-";
      colorClasses = "bg-gray-200 text-gray-600";
      break;
  }

  return (
    <span
      className={`inline-block px-2 rounded text-[10px] font-medium ${colorClasses}`}
    >
      {label}
    </span>
  );
};

export default formatPOType;
