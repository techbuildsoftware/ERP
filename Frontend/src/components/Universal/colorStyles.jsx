export const getStyleForItemStatus = (status) => {
  switch (status) {
    case "Active":
      return "bg-green-100 text-green-700";
    case "Inactive":
      return "bg-red-100 text-red-700";
    default:
      return "bg-white text-gray-800";
  }
};

export const getStyleForItemRequired = (required) => {
  switch (required) {
    case "Required":
      return "bg-blue-100 text-blue-700";
    case "Not-required":
      return "bg-yellow-100 text-yellow-700";
    default:
      return "bg-white text-gray-800";
  }
};
