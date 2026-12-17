// Status styling function
const getProdStatusStyles = (status) => {
  switch (status) {
    case "Planned":
      return "bg-blue-100 text-blue-800";
    case "In Progress":
      return "bg-yellow-100 text-yellow-800";
    case "On Hold":
      return "bg-gray-100 text-gray-800";
    case "Produced":
    case "Completed":
    case "Fully Dispatched":
      return "bg-green-100 text-green-800";
    case "Delivered":
      return "bg-teal-100 text-teal-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

export default getProdStatusStyles;
