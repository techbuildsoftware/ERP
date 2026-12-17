import React, { useState, useRef, useEffect } from "react";
import PropTypes from "prop-types";
import {
  TbLayoutSidebarLeftCollapseFilled,
  TbLayoutSidebarRightCollapseFilled,
} from "react-icons/tb";

const TrimText = ({ text }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isTruncated, setIsTruncated] = useState(false);
  const textRef = useRef(null);

  const safeText = typeof text === "string" && text.trim() !== "" ? text : "-";

  const checkTruncation = () => {
    if (textRef.current && !isExpanded) {
      const { scrollHeight, clientHeight } = textRef.current;
      setIsTruncated(scrollHeight > clientHeight + 2);
    }
  };

  // Run on mount and text change
  useEffect(() => {
    checkTruncation();
    // Re-check after a short delay in case web fonts load or layout shifts
    const timer = setTimeout(checkTruncation, 100);
    window.addEventListener("resize", checkTruncation);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", checkTruncation);
    };
  }, [safeText, isExpanded]);

  const handleToggle = () => {
    setIsExpanded(!isExpanded);
  };

  return (
    <div className={`flex w-full group ${isExpanded ? "items-start" : "items-center"}`}>
      <div
        ref={textRef}
        className={`text-gray-800 break-words whitespace-normal ${isExpanded ? "" : "line-clamp-2"}`}
        style={{ flex: 1 }}
        title={!isExpanded ? safeText : undefined}
      >
        {safeText}
      </div>
      
      {(isTruncated || isExpanded) && (
        <button
          type="button"
          className={`ml-1 shrink-0 text-sm font-medium focus:outline-none ${isExpanded ? "mt-0.5" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            handleToggle();
          }}
          title={isExpanded ? "Show less" : "Show more"}
        >
          {isExpanded ? (
            <TbLayoutSidebarLeftCollapseFilled
              size={14}
              className="text-red-600 hover:text-red-800"
            />
          ) : (
            <TbLayoutSidebarRightCollapseFilled
              size={14}
              className="text-green-600 hover:text-green-800"
            />
          )}
        </button>
      )}
    </div>
  );
};

TrimText.propTypes = {
  text: PropTypes.string,
};

TrimText.defaultProps = {
  text: "",
};

export default TrimText;

// import React, { useState } from "react";
// import PropTypes from "prop-types";
// import {
//   TbLayoutSidebarLeftCollapseFilled,
//   TbLayoutSidebarRightCollapseFilled,
// } from "react-icons/tb";

// const TrimText = ({ text, index, maxLen = 20 }) => {
//   const [isExpanded, setIsExpanded] = useState(false);

//   // Handle null/undefined/empty text
//   const safeText = typeof text === "string" && text.trim() !== "" ? text : "-";

//   // Determine if text needs trimming
//   const needsTrimming = safeText.length > maxLen;

//   // Trim text to maxLen characters if not expanded and needs trimming
//   const displayText =
//     isExpanded || !needsTrimming ? safeText : `${safeText.slice(0, maxLen)}...`;

//   // Unique key for div to avoid conflicts in lists
//   const divId = `trim-text-div-${
//     index !== undefined ? index : Math.random().toString(36).substr(2, 9)
//   }`;

//   // Toggle expanded state
//   const handleToggle = (e) => {
//     e.stopPropagation();
//     setIsExpanded(!isExpanded);
//   };

//   return (
//     <div
//       className="flex items-end gap-2 cursor-pointer"
//       onClick={handleToggle}
//       role="button"
//       tabIndex={0}
//       aria-expanded={isExpanded}
//       aria-controls={divId}
//       onKeyDown={(e) => {
//         if (e.key === "Enter" || e.key === " ") {
//           e.preventDefault();
//           handleToggle(e);
//         }
//       }}
//     >
//       <span className="text-gray-800">{displayText}</span>
//       {/* {needsTrimming && (
//         <>
//           {isExpanded ? (
//             <TbLayoutSidebarLeftCollapseFilled
//               size={16}
//               className="text-red-600 hover:text-red-800"
//             />
//           ) : (
//             <TbLayoutSidebarRightCollapseFilled
//               size={16}
//               className="text-green-600 hover:text-green-800"
//             />
//           )}
//         </>
//       )} */}
//     </div>
//   );
// };

// // PropTypes for type checking
// TrimText.propTypes = {
//   text: PropTypes.string,
//   index: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
//   maxLen: PropTypes.number,
// };

// // Default props for edge cases
// TrimText.defaultProps = {
//   text: "",
//   index: undefined,
//   maxLen: 20,
// };

// export default TrimText;
