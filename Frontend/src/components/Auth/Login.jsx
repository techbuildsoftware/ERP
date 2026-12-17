import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import logo from "../../assets/horLogoTp.png";
import { toast } from "react-toastify";
import { motion } from "framer-motion";
import axios from "axios";
import { useTheme } from "../../context/ThemeContext";
import { HiEye, HiEyeOff, HiOutlineUser, HiOutlineLockClosed, HiArrowRight, HiCheckCircle, HiOutlineExclamation } from "react-icons/hi";
import mark from "../../assets/mark.png";
import Loader from "../Universal/Loader";
import { canAccessRoute } from "../../utils/rolePermissions";

// Demo credentials are fixed for this showcase build.
const DEMO_ID = "admin";
const DEMO_PASS = "admin";

const BARS = [38, 62, 48, 78, 58, 90, 70];
const FEATURES = ["Real-time RM, SFG & FG stock", "Orders to dispatch in one flow", "Production & job-work tracking"];

const Login = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const { backendUrl } = useTheme();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    try {
      const response = await axios.post(`${backendUrl}/api/users/login`, {
        login: DEMO_ID,
        pswd: DEMO_PASS,
      });
      if (response.data?.token) {
        localStorage.setItem("token", response.data.token);
        localStorage.setItem("role", response.data.role);
        localStorage.setItem("username", response.data.name || "User");
        navigate(canAccessRoute(response.data.role, "/dashboard") ? "/dashboard" : "/login");
        toast.success("Login Successful");
      } else {
        setError(response.data?.message || "Invalid credentials");
      }
    } catch (err) {
      setError("Unable to sign in right now. Please try again.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const fieldCls =
    "w-full pl-10 pr-10 py-3 rounded-lg border border-slate-200 bg-slate-100 text-slate-700 text-sm cursor-not-allowed select-none focus:outline-none";

  return (
    <div className="min-h-screen flex w-full bg-slate-100">
      <Loader loading={isLoading} />

      {/* Left – brand + animated preview */}
      <div className="hidden lg:flex lg:w-[58%] h-screen relative overflow-hidden bg-gradient-to-br from-blue-50 via-white to-sky-50">
        <motion.div
          className="absolute -top-32 -left-24 h-[28rem] w-[28rem] rounded-full bg-blue-200/50 blur-3xl"
          animate={{ x: [0, 60, 0], y: [0, 40, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute bottom-[-6rem] right-[-4rem] h-[30rem] w-[30rem] rounded-full bg-sky-200/50 blur-3xl"
          animate={{ x: [0, -50, 0], y: [0, -50, 0] }}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage: "linear-gradient(#334155 1px, transparent 1px), linear-gradient(90deg, #334155 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
          animate={{ backgroundPosition: ["0px 0px", "44px 44px"] }}
          transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
        />

        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="absolute top-6 right-6 z-20 bg-white rounded-xl shadow-md border border-slate-200 px-4 py-2.5"
        >
          <img src={logo} alt="BuildSoftware" className="h-9 w-auto" />
        </motion.div>

        <div className="relative z-10 flex flex-col justify-center w-full px-14 xl:px-20 gap-8">
          <div>
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] uppercase text-blue-700 bg-blue-100/70 border border-blue-200 rounded-full px-3 py-1"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-blue-500" /> BuildSoftware ERP
            </motion.span>
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.7 }}
              className="mt-4 text-4xl xl:text-[44px] font-bold text-slate-800 leading-[1.12]"
            >
              Every order, stock and batch.
              <br />
              <span className="text-blue-600">One clear workspace.</span>
            </motion.h1>
            <motion.ul initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-5 space-y-2">
              {FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-2 text-slate-600 text-sm">
                  <HiCheckCircle className="text-blue-500" size={18} /> {f}
                </li>
              ))}
            </motion.ul>
          </div>

          {/* animated product preview */}
          <div className="relative max-w-xl">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.8 }}
              className="rounded-2xl bg-white border border-slate-200 shadow-[0_30px_60px_-20px_rgba(30,64,175,0.25)] overflow-hidden"
            >
              <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-slate-100 bg-slate-50">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="ml-3 text-[11px] text-slate-400">Dashboard · Overview</span>
              </div>
              <div className="p-4 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  {[["Open orders", "8", "bg-blue-50 border-blue-100 text-blue-700"], ["In production", "5", "bg-indigo-50 border-indigo-100 text-indigo-700"], ["Dispatched", "24", "bg-emerald-50 border-emerald-100 text-emerald-700"]].map(([l, v, c], i) => (
                    <motion.div
                      key={l}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.8 + i * 0.12 }}
                      className={`rounded-lg border px-3 py-2 ${c}`}
                    >
                      <p className="text-[10px] uppercase tracking-wider opacity-70">{l}</p>
                      <p className="text-xl font-bold">{v}</p>
                    </motion.div>
                  ))}
                </div>
                <div className="rounded-lg border border-slate-100 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-semibold text-slate-700">Order value · last 7 months</p>
                    <span className="text-[10px] text-emerald-600 bg-emerald-50 rounded-full px-2 py-0.5">+12.4%</span>
                  </div>
                  <div className="flex items-end gap-2 h-24">
                    {BARS.map((h, i) => (
                      <motion.div
                        key={i}
                        className="flex-1 rounded-t bg-gradient-to-t from-blue-500 to-sky-300"
                        initial={{ height: 0 }}
                        animate={{ height: [`${h * 0.55}%`, `${h}%`, `${h * 0.7}%`, `${h}%`] }}
                        transition={{ duration: 6, delay: 1 + i * 0.1, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }}
                      />
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  {[["POR-008 · Control Cabinet", 72], ["POR-007 · Metering Unit", 45]].map(([t, p], i) => (
                    <div key={t}>
                      <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                        <span>{t}</span>
                        <span>{p}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <motion.div
                          className="h-full rounded-full bg-indigo-400"
                          initial={{ width: 0 }}
                          animate={{ width: `${p}%` }}
                          transition={{ delay: 1.2 + i * 0.2, duration: 1.4, ease: "easeOut" }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>

            <motion.div
              className="absolute -right-8 -top-5 bg-white rounded-xl border border-slate-200 shadow-lg px-3 py-2 flex items-center gap-2"
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
            >
              <span className="h-7 w-7 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center"><HiCheckCircle size={16} /></span>
              <span className="text-[11px] leading-tight"><b className="text-slate-800">Dispatch complete</b><br /><span className="text-slate-500">POR-004 delivered</span></span>
            </motion.div>
            <motion.div
              className="absolute -left-8 -bottom-5 bg-white rounded-xl border border-slate-200 shadow-lg px-3 py-2 flex items-center gap-2"
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
            >
              <span className="h-7 w-7 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center"><HiOutlineExclamation size={16} /></span>
              <span className="text-[11px] leading-tight"><b className="text-slate-800">Low stock</b><br /><span className="text-slate-500">3 items below limit</span></span>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Right – sign in */}
      <div className="w-full lg:w-[42%] flex flex-col items-center justify-center px-6 py-10 bg-gradient-to-b from-slate-50 to-slate-100">
        <img src={logo} alt="BuildSoftware" className="lg:hidden h-10 mb-8" />
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55 }}
          className="w-full max-w-[400px] bg-white rounded-2xl border border-slate-200 shadow-[0_25px_60px_-20px_rgba(15,23,42,0.25)] p-8"
        >
          <div className="flex items-center gap-3">
            <img src={mark} alt="" className="h-11 w-11 rounded-xl border border-slate-200 p-1.5 bg-white" />
            <div>
              <h2 className="text-xl font-bold text-slate-900 leading-tight">Welcome back</h2>
              <p className="text-xs text-slate-500">Sign in to your BuildSoftware workspace</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">User ID</label>
              <div className="relative">
                <HiOutlineUser className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input type="text" value={DEMO_ID} readOnly tabIndex={-1} className={fieldCls} />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-slate-600">Password</label>
                <Link to="/forgot-password" className="text-xs text-blue-600 hover:text-blue-800">Forgot password?</Link>
              </div>
              <div className="relative">
                <HiOutlineLockClosed className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input type={showPassword ? "text" : "password"} value={DEMO_PASS} readOnly tabIndex={-1} className={fieldCls} />
                <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" aria-label="Toggle password visibility">
                  {showPassword ? <HiEyeOff size={18} /> : <HiEye size={18} />}
                </button>
              </div>
            </div>

            {error && <p className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-3 py-2">{error}</p>}

            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 text-white text-sm font-semibold shadow-md shadow-blue-600/25 hover:shadow-lg hover:shadow-blue-600/30 transition-shadow disabled:opacity-60"
            >
              {isLoading ? "Signing in…" : "Sign in"}
              {!isLoading && <HiArrowRight size={16} />}
            </motion.button>
          </form>

          <div className="mt-6 flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-500">
            <span className="shrink-0 font-semibold text-slate-700">Demo</span>
            <span className="font-mono text-slate-800 bg-white border border-slate-200 rounded px-1.5 py-0.5">{DEMO_ID}</span>
            <span>/</span>
            <span className="font-mono text-slate-800 bg-white border border-slate-200 rounded px-1.5 py-0.5">{DEMO_PASS}</span>
            <span className="ml-auto text-slate-400">pre-filled</span>
          </div>
        </motion.div>
        <p className="mt-8 text-xs text-slate-400">© 2026 BuildSoftware · Custom Software. Built for You.</p>
      </div>
    </div>
  );
};

export default Login;
