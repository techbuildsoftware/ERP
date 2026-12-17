import React, { useState } from "react";
import { HiArrowCircleDown, HiArrowCircleUp } from "react-icons/hi";

const SFGNestedDetails = ({ item, quantity, first = true, level = 0 }) => {
  const [expanded, setExpanded] = useState(first);
  const toggleExpand = () => setExpanded((prev) => !prev);
  const indentStyle = { paddingLeft: `${level * 20}px` };

  // Calculate the scale factor from the quantity prop
  const scaleFactor = parseFloat(quantity) || 1;

  const getNestedTableColor = (lvl) => {
    const colors = ["blue", "green", "yellow", "purple", "pink"];
    return colors[lvl % colors.length];
  };

  const getLineColor = (lvl) => {
    const colors = ["#60A5FA", "#34D399", "#FBBF24", "#A78BFA", "#F472B6"];
    return colors[lvl % colors.length];
  };

  const rowHighlight =
    item.type === "SFG"
      ? "bg-gray-100 hover:bg-blue-200"
      : "bg-white hover:bg-gray-50";

  function getBorderColor(level) {
    const colors = [
      "border-blue-400",
      "border-green-400",
      "border-yellow-400",
      "border-purple-400",
      "border-pink-400",
    ];
    return colors[level % colors.length];
  }

  return (
    <>
      <tr
        onClick={toggleExpand}
        className={`${
          !first ? rowHighlight : "hidden"
        } text-[11px] border-b border-gray-200 divide-x divide-gray-200 cursor-pointer relative group`}
      >
        <td
          style={indentStyle}
          className="px-2  text-nowrap font-bold text-gray-800  relative"
        >
          <div className="flex items-center">
            <span
              className={`mr-2 text-[11px] font-semibold text-${getNestedTableColor(
                level
              )}-600`}
            >
              L{level}
            </span>
            {item.SKU_Code || item.SKU_Code}

            {item.components && item.components.length > 0 && (
              <span
                className={`ml-2 transition-transform duration-200 hover:scale-125 text-${getNestedTableColor(
                  level
                )}-600`}
              >
                {expanded ? (
                  <HiArrowCircleUp size={16} />
                ) : (
                  <HiArrowCircleDown size={16} />
                )}
              </span>
            )}
          </div>
          {!first && (
            <svg
              className="absolute left-0 top-0 group-hover:stroke-opacity-100 stroke-opacity-50 transition-opacity"
              style={{
                transform: `translateX(${level * 20 - 10}px)`,
                zIndex: 0,
              }}
              width="10"
              height="100%"
            >
              <title>
                Child of parent SKU: {item.SKU_Code || item.SKU_Code}
              </title>
              <line
                x1="5"
                y1="0"
                x2="5"
                y2="100%"
                stroke={getLineColor(level)}
                strokeWidth="2"
                strokeDasharray="4,4"
              />
            </svg>
          )}
        </td>
        <td className="px-2 ">{item.itemName}</td>
        <td className="px-2 ">{item.description}</td>
        <td className="px-2 ">{item.type}</td>
        <td className="px-2 ">{item.hsnSac || item.hsnSac || "-"}</td>
        <td className="px-2 ">{item.conversionUom || item.uom}</td>
        <td className="px-2 ">{item.qualityInspection || "-"}</td>
        <td className="px-2 ">{item.location || "-"}</td>
        <td className="px-2 ">{(parseFloat(quantity) || 0).toFixed(4)}</td>
      </tr>

      {expanded && item.components && item.components.length > 0 && (
        <tr className="w-full">
          <td
            colSpan="9"
            className={`bg-${getNestedTableColor(
              level
            )}-100 px-2  border ${getBorderColor(level)}`}
          >
            <table className="w-full border-collapse">
              <thead>
                <tr
                  className={`bg-gray-200 text-[11px] text-left text-gray-700 sticky top-0 z-7 bg-${getNestedTableColor(
                    level
                  )}-200`}
                >
                  <th className="px-2 py-0.5 font-medium text-center">
                    SKU Code
                  </th>
                  <th className="px-2 py-0.5 font-medium">Item Name</th>
                  <th className="px-2 py-0.5 font-medium">Description</th>
                  <th className="px-2 py-0.5 font-medium">Type</th>
                  <th className="px-2 py-0.5 font-medium">HSN/SAC</th>
                  <th className="px-2 py-0.5 font-medium">UOM</th>
                  <th className="px-2 py-0.5 font-medium">Qual. Insp.</th>
                  <th className="px-2 py-0.5 font-medium">Location</th>
                  <th className="px-2 py-0.5 font-medium">Qty.</th>
                </tr>
              </thead>
              <tbody>
                {item.components.map((child, index) => {
                  // Scale the child's quantity by the parent scaleFactor
                  const scaledQuantity = (
                    (parseFloat(child.quantity) || 0) * scaleFactor
                  ).toFixed(4);

                  if (child.consumed && child.consumed.type === "SFG") {
                    return (
                      <SFGNestedDetails
                        key={index}
                        first={false}
                        item={child.consumed}
                        quantity={scaledQuantity}
                        level={level + 1}
                      />
                    );
                  } else {
                    return (
                      <tr
                        key={index}
                        className="bg-white hover:bg-gray-50 divide-x divide-gray-200 text-[11px] border-b border-gray-200 relative group"
                      >
                        <td
                          style={{ paddingLeft: `${(level + 1) * 20}px` }}
                          className="px-2  text-nowrap font-bold text-gray-700 relative"
                        >
                          <div className="flex items-center">
                            <span
                              className={`mr-2 text-[11px] font-semibold text-${getNestedTableColor(
                                level + 1
                              )}-600`}
                            >
                              L{level + 1}
                            </span>
                            {child.consumed.SKU_Code || child.consumed.SKU_Code}
                          </div>
                          <svg
                            className="absolute left-0 top-0 group-hover:stroke-opacity-100 stroke-opacity-50 transition-opacity"
                            style={{
                              transform: `translateX(${
                                (level + 1) * 20 - 10
                              }px)`,
                              zIndex: 0,
                            }}
                            width="10"
                            height="100%"
                          >
                            <title>
                              Child of parent SKU:{" "}
                              {item.SKU_Code || item.SKU_Code}
                            </title>
                            <line
                              x1="5"
                              y1="0"
                              x2="5"
                              y2="100%"
                              stroke={getLineColor(level + 1)}
                              strokeWidth="2"
                              strokeDasharray="4,4"
                            />
                          </svg>
                          <svg
                            className="absolute left-0 top-50%"
                            style={{
                              transform: `translateX(${
                                (level + 1) * 20 - 20
                              }px)`,
                              zIndex: 0,
                            }}
                            width="10"
                            height="10"
                          >
                            <title>
                              Connects to parent SKU:{" "}
                              {item.SKU_Code || item.SKU_Code}
                            </title>
                            <line
                              x1="0"
                              y1="50%"
                              x2="10"
                              y2="50%"
                              stroke={getLineColor(level + 1)}
                              strokeWidth="2"
                              strokeDasharray="4,4"
                            />
                          </svg>
                        </td>
                        <td className="px-2 ">{child.consumed.itemName}</td>
                        <td className="px-2 ">{child.consumed.description}</td>
                        <td className="px-2 ">{child.consumed.type}</td>
                        <td className="px-2 ">
                          {child.consumed.hsnSac ||
                            child.consumed.hsnSac ||
                            "-"}
                        </td>
                        <td className="px-2 ">
                          {child.consumed.conversionUom || child.consumed.uom}
                        </td>
                        <td className="px-2 ">
                          {child.consumed.qualityInspection || "-"}
                        </td>
                        <td className="px-2 ">
                          {child.consumed.location || "-"}
                        </td>
                        <td className="px-2 ">{scaledQuantity}</td>
                      </tr>
                    );
                  }
                })}
              </tbody>
            </table>
          </td>
        </tr>
      )}
    </>
  );
};

export default SFGNestedDetails;
