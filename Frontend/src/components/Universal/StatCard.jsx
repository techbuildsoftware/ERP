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

const TONES = {
  blue: { card: "bg-blue-50 border-blue-200", tile: "bg-blue-100 text-blue-600", num: "text-blue-700", bar: "bg-blue-400" },
  green: { card: "bg-emerald-50 border-emerald-200", tile: "bg-emerald-100 text-emerald-600", num: "text-emerald-700", bar: "bg-emerald-400" },
  orange: { card: "bg-amber-50 border-amber-200", tile: "bg-amber-100 text-amber-600", num: "text-amber-700", bar: "bg-amber-400" },
  yellow: { card: "bg-amber-50 border-amber-200", tile: "bg-amber-100 text-amber-600", num: "text-amber-700", bar: "bg-amber-400" },
  purple: { card: "bg-violet-50 border-violet-200", tile: "bg-violet-100 text-violet-600", num: "text-violet-700", bar: "bg-violet-400" },
  red: { card: "bg-rose-50 border-rose-200", tile: "bg-rose-100 text-rose-600", num: "text-rose-700", bar: "bg-rose-400" },
  indigo: { card: "bg-indigo-50 border-indigo-200", tile: "bg-indigo-100 text-indigo-600", num: "text-indigo-700", bar: "bg-indigo-400" },
  gray: { card: "bg-slate-50 border-slate-300", tile: "bg-slate-200 text-slate-600", num: "text-slate-700", bar: "bg-slate-400" },
};

/**
 * StatCard – light tinted summary card with accent bar, icon tile and compact figures.
 */
const StatCard = ({ icon, iconColor = "text-gray-600", label = "", value = "", sub = "", onClick }) => {
  const family = (iconColor.match(/text-([a-z]+)-/) || [])[1] || "gray";
  const t = TONES[family] || TONES.gray;
  return (
    <motion.div
      onClick={onClick}
      whileHover={{ y: -2 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className={`relative overflow-hidden flex items-center gap-3 rounded-lg pl-4 pr-3 py-2.5 min-w-[150px] border ${t.card} shadow-sm hover:shadow-md transition-shadow ${onClick ? "cursor-pointer" : ""}`}
    >
      <span className={`absolute left-0 top-0 bottom-0 w-1 ${t.bar}`} />
      <div className={`shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${t.tile}`}>{icon}</div>
      <div className="flex flex-col min-w-0 justify-center">
        <span className="text-[9px] font-semibold text-slate-500 tracking-wider truncate uppercase">{label}</span>
        <div className={`text-[18px] font-bold leading-tight truncate ${t.num}`}>
          <AnimatedNumber value={value} />
        </div>
        {sub && <span className="text-[10px] text-slate-500 truncate">{sub}</span>}
      </div>
    </motion.div>
  );
};

export default StatCard;
