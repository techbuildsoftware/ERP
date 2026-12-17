import React, { useEffect, useState } from "react";
import { motion, useSpring, useTransform } from "framer-motion";

const AnimatedNumber = ({ value }) => {
  const [isNumber, setIsNumber] = useState(false);
  const [prefix, setPrefix] = useState("");
  const [suffix, setSuffix] = useState("");
  const [targetNum, setTargetNum] = useState(0);
  const [decimals, setDecimals] = useState(0);

  useEffect(() => {
    if (typeof value === "number") {
      setIsNumber(true);
      setTargetNum(value);
      setPrefix("");
      setSuffix("");
      setDecimals(Number.isInteger(value) ? 0 : 2);
    } else if (typeof value === "string") {
      const cleanStr = value.replace(/,/g, '');
      const match = cleanStr.match(/^([^\d-]*)(-?\d+(?:\.\d+)?)([^\d]*)$/);
      if (match) {
        setIsNumber(true);
        setPrefix(match[1]);
        setTargetNum(parseFloat(match[2]));
        setSuffix(match[3]);
        const decimalPart = match[2].split('.')[1];
        setDecimals(decimalPart ? decimalPart.length : 0);
      } else {
        setIsNumber(false);
      }
    }
  }, [value]);

  const spring = useSpring(0, { duration: 1500, bounce: 0 });

  useEffect(() => {
    if (isNumber) {
      spring.set(targetNum);
    }
  }, [isNumber, targetNum, spring]);

  const display = useTransform(spring, (current) => {
    if (!isNumber) return value;
    const formatted = current.toLocaleString('en-IN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    return `${prefix}${formatted}${suffix}`;
  });

  if (!isNumber) {
    return <>{value}</>;
  }

  return <motion.span>{display}</motion.span>;
};

/**
 * StatCard – Premium 3D summary card with glassmorphism, animations, and hover effects.
 */
const StatCard = ({
  icon,
  iconBg = "bg-white",
  iconColor = "text-gray-800",
  label = "",
  value = "",
  sub = "",
  onClick,
}) => {
  return (
    <motion.div
      onClick={onClick}
      whileHover={{ y: -5, scale: 1.02 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className={`
        relative overflow-hidden
        flex items-center gap-2.5 bg-white rounded-xl px-3 py-2.5 min-w-[150px]
        border border-gray-300 shadow-sm
        hover:shadow-md
        transition-all duration-300
        ${onClick ? "cursor-pointer" : ""}
      `}
    >
      {/* 3D Right Icon */}
      <div className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transform rotate-[-12deg] drop-shadow-md ${iconColor}`}>
        {React.cloneElement(icon, { size: 28 })}
      </div>

      {/* Icon Box */}
      <div
        className={`shrink-0 w-9 h-9 rounded-xl flex items-center justify-center ${iconBg} ${iconColor} transition-transform duration-300 group-hover:scale-105`}
      >
        <div>
          {icon}
        </div>
      </div>

      {/* Text Content */}
      <div className="flex flex-col min-w-0 justify-center">
        <span className="text-[9px] font-bold text-gray-500 tracking-wider mb-0.5 truncate uppercase">
          {label}
        </span>
        <div className={`text-[18px] font-extrabold tracking-tight leading-none truncate ${iconColor} mb-0.5`}>
          <AnimatedNumber value={value} />
        </div>
        {sub && (
          <span className="text-[9px] text-gray-400 font-medium truncate">
            {sub}
          </span>
        )}
      </div>
    </motion.div>
  );
};

export default StatCard;
