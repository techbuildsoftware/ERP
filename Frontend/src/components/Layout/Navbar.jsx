import React, { useEffect, useRef, useState } from "react";
import { HiOutlineMenuAlt2, HiOutlineSearch, HiOutlineBell } from "react-icons/hi";
import { FaChevronDown, FaSignOutAlt, FaSyncAlt } from "react-icons/fa";
import { useLocation, useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import logo from "../../assets/horLogoTp.png";
import { NAV_LABELS } from "../../utils/navLabels";

const titleFromPath = (path) =>
  NAV_LABELS["/" + path.split("/").filter(Boolean)[0]] ||
  path
    .split("/")
    .filter(Boolean)[0]
    ?.replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase()) || "Dashboard";

const Navbar = ({ toggleSidebar, sidebarOpen }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const username = localStorage.getItem("username") || "User";
  const role = localStorage.getItem("role") || "";
  const token = localStorage.getItem("token");
  const [timeLeft, setTimeLeft] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const clearSession = () => {
    ["token", "role", "assignedMachine", "user", "userId", "username"].forEach((k) => localStorage.removeItem(k));
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    try {
      const decoded = jwtDecode(token);
      if (!decoded.exp) {
        navigate("/login");
        return;
      }
      const expiry = decoded.exp * 1000;
      const tick = () => {
        const left = expiry - Date.now();
        if (left <= 0) {
          clearSession();
          setTimeLeft(0);
          window.location.href = "/login";
        } else setTimeLeft(Math.floor(left / 1000));
      };
      tick();
      const id = setInterval(tick, 1000);
      return () => clearInterval(id);
    } catch (e) {
      navigate("/login");
    }
  }, [token, navigate]);

  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenuOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const formatTime = (s) => {
    if (s === null || s <= 0) return "00:00:00";
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };

  const initials = username
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <nav className="flex items-center gap-3 px-4 py-2 bg-white">
      <button
        onClick={toggleSidebar}
        className="p-2 rounded-lg text-slate-600 hover:bg-blue-50 hover:text-blue-700 transition-colors"
        aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
      >
        <HiOutlineMenuAlt2 className="text-xl" />
      </button>

      <div className="hidden md:flex flex-col leading-tight">
        <span className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">BuildSoftware Workspace</span>
        <span className="text-sm font-bold text-slate-800">{titleFromPath(location.pathname)}</span>
      </div>
      <img src={logo} alt="BuildSoftware Logo" className="md:hidden h-6 w-auto" />

      <div className="hidden lg:flex items-center flex-1 max-w-md mx-auto bg-slate-100 rounded-full px-3 py-1.5 gap-2 text-slate-400 focus-within:ring-2 focus-within:ring-blue-300">
        <HiOutlineSearch />
        <input className="bg-transparent outline-none text-xs flex-1 text-slate-700 placeholder-slate-400" placeholder="Search anything…" />
        <kbd className="text-[10px] bg-white border border-slate-200 rounded px-1">/</kbd>
      </div>

      <div className="flex items-center gap-2 ml-auto">
        <div className="hidden sm:flex items-center gap-2 bg-blue-50 text-blue-700 px-3 py-1.5 rounded-full">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500" />
          </span>
          <span className="text-[11px] font-semibold">Session</span>
          <span className="font-mono text-xs font-bold">{formatTime(timeLeft)}</span>
        </div>

        <button className="relative p-2 rounded-full text-slate-500 hover:bg-slate-100" aria-label="Notifications">
          <HiOutlineBell className="text-xl" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-blue-600" />
        </button>

        <div className="relative" ref={menuRef}>
          <button onClick={() => setMenuOpen((v) => !v)} className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-slate-100">
            <span className="h-8 w-8 rounded-full bg-gradient-to-br from-sky-400 to-blue-700 text-white text-xs font-bold flex items-center justify-center">
              {initials}
            </span>
            <span className="hidden sm:block text-left leading-tight">
              <span className="block text-xs font-semibold text-slate-800">{username}</span>
              <span className="block text-[10px] text-slate-500 capitalize">{role}</span>
            </span>
            <FaChevronDown size={9} className="text-slate-400" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-white border border-slate-200 rounded-xl shadow-xl py-1 z-50">
              <button
                onClick={() => window.bswDemo?.reset()}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-blue-50"
              >
                <FaSyncAlt size={11} /> Reset demo data
              </button>
              <button
                onClick={() => {
                  clearSession();
                  navigate("/login");
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-700 hover:bg-blue-50"
              >
                <FaSignOutAlt size={11} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
