import React from "react";
import { motion } from "framer-motion";

const TabSelector = ({ tabs, activeTab, onTabChange }) => {
  return (
    <div className="flex space-x-1 rounded-lg bg-slate-100 border border-slate-200 p-1">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          className={`${
            activeTab === tab.id ? "" : "hover:text-gray-600"
          } relative rounded-md px-3 py-1 text-xs font-medium text-gray-700 outline-sky-400 transition focus-visible:outline-2`}
          style={{
            WebkitTapHighlightColor: "transparent",
          }}
        >
          {activeTab === tab.id && (
            <motion.span
              layoutId="bubble"
              className="absolute inset-0 z-10 bg-white shadow-sm border border-slate-200 rounded-md"
              transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
            />
          )}
          <span className={`relative z-20 ${activeTab === tab.id ? "text-blue-700 font-semibold" : "text-slate-500"}`}>
            {tab.label}
          </span>
        </button>
      ))}
    </div>
  );
};

export default TabSelector;
