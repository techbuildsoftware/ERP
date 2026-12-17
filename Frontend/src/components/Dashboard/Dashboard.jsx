import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  ShoppingCart, Factory, Truck, PackageX, Inbox, Briefcase, RefreshCw, ChevronLeft, ChevronRight,
  ArrowUpRight, CalendarDays, CheckCircle2, AlertTriangle, Plus, IndianRupee, Boxes, Activity,
} from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const LOW_STOCK_LIMIT = 150;

const toArr = (r) => (Array.isArray(r?.data) ? r.data : Array.isArray(r?.data?.data) ? r.data.data : []);
const ymd = (d) => {
  if (!d) return "";
  const x = new Date(d);
  if (isNaN(x)) return "";
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "-");
const inr = (n) => {
  n = Number(n) || 0;
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
  return `₹${n.toLocaleString("en-IN")}`;
};

const EVENT_TYPES = {
  production: { label: "Production", dot: "bg-indigo-400", chip: "bg-indigo-50 text-indigo-700 border-indigo-100" },
  dispatch: { label: "Dispatch", dot: "bg-sky-400", chip: "bg-sky-50 text-sky-700 border-sky-100" },
  delivery: { label: "Delivery due", dot: "bg-emerald-400", chip: "bg-emerald-50 text-emerald-700 border-emerald-100" },
  job: { label: "Job work due", dot: "bg-amber-400", chip: "bg-amber-50 text-amber-700 border-amber-100" },
};

const STATUS_STYLE = {
  "In Progress": "bg-indigo-50 text-indigo-700",
  Planned: "bg-slate-100 text-slate-600",
  Completed: "bg-emerald-50 text-emerald-700",
  Cancelled: "bg-rose-50 text-rose-600",
};

const Card = ({ className = "", children }) => (
  <div className={`bg-white rounded-xl border border-slate-300 shadow-sm flex flex-col overflow-hidden ${className}`}>{children}</div>
);

const CardHead = ({ icon: Icon, title, sub, action, onAction, right }) => (
  <div className="flex items-center justify-between px-3 py-2 border-b border-slate-200 bg-slate-50">
    <div className="flex items-center gap-2 min-w-0">
      {Icon && (
        <span className="h-6 w-6 rounded-md bg-white border border-slate-200 text-slate-600 flex items-center justify-center shrink-0">
          <Icon size={13} />
        </span>
      )}
      <div className="min-w-0">
        <h3 className="text-[13px] font-semibold text-slate-800 leading-none">{title}</h3>
        {sub && <p className="text-[10px] text-slate-500 mt-0.5 truncate">{sub}</p>}
      </div>
    </div>
    {right}
    {action && (
      <button onClick={onAction} className="text-[11px] font-medium text-blue-600 hover:text-blue-800 inline-flex items-center gap-0.5 shrink-0">
        {action} <ArrowUpRight size={11} />
      </button>
    )}
  </div>
);

const Kpi = ({ icon: Icon, label, value, note, tint, onClick }) => (
  <button
    onClick={onClick}
    className={`text-left flex items-center gap-2.5 rounded-lg border px-3 py-2 transition hover:shadow-md ${tint.card}`}
  >
    <span className={`h-8 w-8 shrink-0 rounded-lg flex items-center justify-center ${tint.icon}`}>
      <Icon size={15} />
    </span>
    <span className="min-w-0">
      <span className="block text-[9px] font-semibold uppercase tracking-wider text-slate-500 truncate">{label}</span>
      <span className="block text-lg font-bold text-slate-800 leading-tight">{value}</span>
      <span className="block text-[10px] text-slate-500 truncate">{note}</span>
    </span>
  </button>
);

const Donut = ({ parts, center, sub }) => {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  const R = 36, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="flex items-center gap-4">
      <svg width="104" height="104" viewBox="0 0 104 104" className="shrink-0">
        <circle cx="52" cy="52" r={R} fill="none" stroke="#f1f5f9" strokeWidth="12" />
        {parts.map((p) => {
          const len = (p.value / total) * C;
          const el = (
            <circle key={p.label} cx="52" cy="52" r={R} fill="none" stroke={p.color} strokeWidth="12"
              strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc} transform="rotate(-90 52 52)" />
          );
          acc += len;
          return el;
        })}
        <text x="52" y="53" textAnchor="middle" className="fill-slate-800" style={{ fontSize: 18, fontWeight: 700 }}>{center}</text>
        <text x="52" y="66" textAnchor="middle" className="fill-slate-400" style={{ fontSize: 8 }}>{sub}</text>
      </svg>
      <ul className="space-y-1.5 text-[11px] flex-1">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />{p.label}
            </span>
            <span className="font-semibold text-slate-800">{p.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const Dashboard = () => {
  const { backendUrl } = useTheme();
  const navigate = useNavigate();
  const today = new Date();
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(ymd(today));
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ orders: [], plans: [], inventory: [], procurement: [], jobs: [], dispatches: [], inwards: [], stats: null });

  const load = useCallback(async () => {
    setLoading(true);
    const get = (u) => axios.get(`${backendUrl}/api${u}`).catch(() => null);
    const [orders, plans, inv, proc, jobs, disp, stats] = await Promise.all([
      get("/purchaseOrders"), get("/purchaseOrders/production-list"), get("/inventory"),
      get("/inventory/purchase-orders/all"), get("/job-orders/list"), get("/dispatch-orders"), get("/dashboard/stats"),
    ]);
    setData({
      orders: toArr(orders), plans: toArr(plans), inventory: toArr(inv), procurement: toArr(proc),
      jobs: toArr(jobs), dispatches: toArr(disp), inwards: stats?.data?.recentActivities || [], stats: stats?.data || null,
    });
    setLoading(false);
  }, [backendUrl]);

  useEffect(() => { load(); }, [load]);

  const username = localStorage.getItem("username") || "there";
  const hour = today.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const { orders, plans, inventory, procurement, jobs, dispatches } = data;
  const openOrders = orders.filter((o) => !["Completed", "Cancelled"].includes(o.status));
  const activePlans = plans.filter((p) => p.status === "In Progress");
  const lowStock = useMemo(
    () => inventory.filter((i) => Number(i.availableQty) < LOW_STOCK_LIMIT).sort((a, b) => a.availableQty - b.availableQty),
    [inventory],
  );
  const pendingPO = procurement.filter((p) => p.status === "Pending");
  const openJobs = jobs.filter((j) => !["Completed", "Cancelled"].includes(j.status));

  // ------- calendar events
  const events = useMemo(() => {
    const map = {};
    const add = (date, type, text) => {
      const k = ymd(date);
      if (!k) return;
      (map[k] = map[k] || []).push({ type, text });
    };
    plans.forEach((p) => {
      add(p.endDate, "production", `${p.productionId} · ${p.itemName}`);
      add(p.dispatchDate, "dispatch", `Dispatch ${p.porNo} · ${p.customer}`);
      add(p.expectedDeliveryDate, "delivery", `Deliver ${p.porNo} · ${p.itemName}`);
    });
    jobs.forEach((j) => add(j.jobDueDate, "job", `${j.jobOrderNo} · ${j.vendor}`));
    return map;
  }, [plans, jobs]);

  const y = cursor.getFullYear(), m = cursor.getMonth();
  const first = new Date(y, m, 1).getDay();
  const daysIn = new Date(y, m + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: daysIn }, (_, i) => i + 1)];
  const keyOf = (d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

  const monthCounts = Object.keys(EVENT_TYPES).reduce((acc, t) => {
    acc[t] = Object.entries(events).filter(([k]) => k.startsWith(`${y}-${String(m + 1).padStart(2, "0")}`)).reduce((s, [, v]) => s + v.filter((e) => e.type === t).length, 0);
    return acc;
  }, {});

  const selectedEvents = events[selected] || [];
  const upcoming = useMemo(() => {
    const now = ymd(today);
    return Object.entries(events)
      .filter(([k]) => k >= now)
      .sort(([a], [b]) => a.localeCompare(b))
      .flatMap(([k, v]) => v.map((e) => ({ ...e, date: k })))
      .slice(0, 5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events]);

  // ------- order status donut + monthly value
  const byType = { "single-po": 0, "scatter-po": 0, "rc-po": 0 };
  orders.forEach((o) => { if (byType[o.typeOfPO] !== undefined) byType[o.typeOfPO] += 1; });
  const monthly = useMemo(() => {
    const out = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      out.push({ label: MONTHS[d.getMonth()].slice(0, 3), value: orders.filter((o) => ymd(o.poDate).startsWith(key)).reduce((s, o) => s + (Number(o.poOrRcValue) || 0), 0) });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders]);
  const maxMonthly = Math.max(...monthly.map((x) => x.value), 1);
  const totalValue = orders.reduce((s, o) => s + (Number(o.poOrRcValue) || 0), 0);

  const btn = "text-[11px] font-medium bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-600 hover:bg-slate-50";
  const inwardsRecent = data.inwards || [];
  const doneCount = plans.filter((p) => p.status === "Completed").length;

  return (
    <div className="p-3 space-y-3 bg-slate-100 min-h-full">
      {/* header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-3">
          <h1 className="text-lg font-bold text-slate-800">
            {greeting}, <span className="text-blue-600 capitalize">{username}</span>
          </h1>
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            {today.toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "short", year: "numeric" })}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={load} className={`${btn} inline-flex items-center gap-1`}>
            <RefreshCw size={11} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
          <button onClick={() => navigate("/customer-order")} className="inline-flex items-center gap-1 text-[11px] font-medium bg-blue-600 text-white rounded-md px-2.5 py-1.5 hover:bg-blue-700">
            <Plus size={11} /> New Order
          </button>
          <button onClick={() => navigate("/production-list")} className={btn}>Production</button>
          <button onClick={() => navigate("/dispatch-order")} className={btn}>Dispatch</button>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-2">
        <Kpi icon={ShoppingCart} label="Open orders" value={openOrders.length} note={`${orders.length} total`} onClick={() => navigate("/customer-order")}
          tint={{ card: "bg-blue-50 border-blue-200", icon: "bg-blue-100 text-blue-600" }} />
        <Kpi icon={IndianRupee} label="Order value" value={inr(totalValue)} note="all customer orders" onClick={() => navigate("/po-pendency-report")}
          tint={{ card: "bg-slate-50 border-slate-300", icon: "bg-slate-200 text-slate-600" }} />
        <Kpi icon={Factory} label="Production" value={activePlans.length} note={`${plans.length} plans · ${doneCount} done`} onClick={() => navigate("/production-list")}
          tint={{ card: "bg-indigo-50 border-indigo-200", icon: "bg-indigo-100 text-indigo-600" }} />
        <Kpi icon={Truck} label="Dispatched" value={dispatches.length} note="dispatch orders" onClick={() => navigate("/dispatch-order")}
          tint={{ card: "bg-sky-50 border-sky-200", icon: "bg-sky-100 text-sky-600" }} />
        <Kpi icon={PackageX} label="Low stock" value={lowStock.length} note={`below ${LOW_STOCK_LIMIT} units`} onClick={() => navigate("/stock-register")}
          tint={{ card: "bg-amber-50 border-amber-200", icon: "bg-amber-100 text-amber-600" }} />
        <Kpi icon={Inbox} label="Draft POs" value={pendingPO.length} note="awaiting approval" onClick={() => navigate("/purchase-order-approval")}
          tint={{ card: "bg-violet-50 border-violet-200", icon: "bg-violet-100 text-violet-600" }} />
        <Kpi icon={Briefcase} label="Job work" value={openJobs.length} note="with vendors" onClick={() => navigate("/job-work-register")}
          tint={{ card: "bg-emerald-50 border-emerald-200", icon: "bg-emerald-100 text-emerald-600" }} />
        <Kpi icon={Boxes} label="Items" value={inventory.length} note="RM · SFG · FG" onClick={() => navigate("/stock-register")}
          tint={{ card: "bg-teal-50 border-teal-200", icon: "bg-teal-100 text-teal-600" }} />
      </div>

      {/* row A */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3">
        <Card className="xl:col-span-5">
          <CardHead
            icon={CalendarDays}
            title="Work Calendar"
            sub={`${MONTHS[m]} ${y}`}
            right={
              <div className="flex items-center gap-1 ml-auto mr-1">
                <button onClick={() => { setCursor(new Date(today.getFullYear(), today.getMonth(), 1)); setSelected(ymd(today)); }} className="text-[10px] font-medium border border-slate-300 bg-white rounded px-2 py-0.5 text-slate-600 hover:bg-slate-50">Today</button>
                <button onClick={() => setCursor(new Date(y, m - 1, 1))} className="p-0.5 border border-slate-300 bg-white rounded text-slate-500 hover:bg-slate-50"><ChevronLeft size={13} /></button>
                <button onClick={() => setCursor(new Date(y, m + 1, 1))} className="p-0.5 border border-slate-300 bg-white rounded text-slate-500 hover:bg-slate-50"><ChevronRight size={13} /></button>
              </div>
            }
          />
          <div className="px-3 pt-2 flex flex-wrap gap-1.5">
            {Object.entries(EVENT_TYPES).map(([k, t]) => (
              <span key={k} className={`inline-flex items-center gap-1 text-[10px] font-medium border rounded-full px-2 py-0.5 ${t.chip}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${t.dot}`} /> {t.label} {monthCounts[k]}
              </span>
            ))}
          </div>
          <div className="p-3">
            <div className="grid grid-cols-7 gap-1 mb-1">
              {DOW.map((d, i) => (
                <div key={d} className={`text-center text-[9px] font-semibold uppercase tracking-wider ${i === 0 ? "text-rose-400" : "text-slate-400"}`}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((d, i) => {
                if (!d) return <div key={`b${i}`} />;
                const k = keyOf(d);
                const ev = events[k] || [];
                const isToday = k === ymd(today);
                const isSel = k === selected;
                const sunday = new Date(y, m, d).getDay() === 0;
                return (
                  <button
                    key={k}
                    onClick={() => setSelected(k)}
                    className={`h-11 rounded-md border px-1.5 py-1 text-left flex items-start justify-between transition
                      ${isSel ? "border-blue-500 ring-1 ring-blue-200 bg-blue-50/40" : "border-slate-200 hover:border-slate-400"}
                      ${sunday && !isSel ? "bg-slate-50" : ""}`}
                  >
                    <span className={`text-[11px] font-semibold h-4 min-w-4 px-0.5 rounded-full inline-flex items-center justify-center ${isToday ? "bg-blue-600 text-white" : sunday ? "text-rose-400" : "text-slate-700"}`}>{d}</span>
                    <span className="flex flex-col gap-0.5 items-end pt-0.5">
                      {ev.slice(0, 3).map((e, j) => <span key={j} className={`h-1.5 w-1.5 rounded-full ${EVENT_TYPES[e.type].dot}`} />)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        <Card className="xl:col-span-4">
          <CardHead icon={Factory} title="Production Floor" sub="Batches and current status" action="Open" onAction={() => navigate("/production-list")} />
          <ul className="divide-y divide-slate-100 flex-1">
            {plans.slice(0, 6).map((p) => {
              const pct = Math.min(100, Math.round((Number(p.productionQty) / Math.max(Number(p.scheduleQty), 1)) * 100));
              return (
                <li key={p._id} className="px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold text-slate-800 truncate">{p.productionId} · {p.itemName}</p>
                    <span className={`text-[9px] font-medium rounded-full px-1.5 py-0.5 shrink-0 ${STATUS_STYLE[p.status] || "bg-slate-100 text-slate-600"}`}>{p.status}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="h-1.5 flex-1 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-indigo-400 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-[10px] text-slate-500 w-8 text-right">{pct}%</span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5 truncate">{p.customer} · {p.productionQty}/{p.scheduleQty} · due {fmtDate(p.endDate)}</p>
                </li>
              );
            })}
            {plans.length === 0 && <li className="px-3 py-4 text-xs text-slate-500">No production plans yet.</li>}
          </ul>
        </Card>

        <Card className="xl:col-span-3">
          <CardHead icon={CheckCircle2} title="Today's Work" sub={fmtDate(selected)} />
          <div className="p-3 space-y-2.5 flex-1">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 min-h-[48px]">
              {selectedEvents.length === 0 ? (
                <p className="text-[11px] text-slate-500 text-center py-1">Nothing scheduled for this date</p>
              ) : (
                <ul className="space-y-1">
                  {selectedEvents.map((e, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-[11px] text-slate-700">
                      <span className={`mt-1 h-1.5 w-1.5 rounded-full shrink-0 ${EVENT_TYPES[e.type].dot}`} />
                      <span><b>{EVENT_TYPES[e.type].label}</b> — {e.text}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Coming up</p>
            <ul className="space-y-1">
              {upcoming.length === 0 && <li className="text-[11px] text-slate-500">No upcoming items.</li>}
              {upcoming.slice(0, 6).map((e, i) => (
                <li key={i} className="flex items-center justify-between gap-2 text-[11px] rounded-md px-2 py-1.5 bg-white border border-slate-200">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${EVENT_TYPES[e.type].dot}`} />
                    <span className="truncate text-slate-700">{e.text}</span>
                  </span>
                  <span className="text-slate-400 shrink-0">{new Date(e.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      {/* row B */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        <Card>
          <CardHead icon={ShoppingCart} title="Order Status" sub="Customer orders by type" action="Orders" onAction={() => navigate("/customer-order")} />
          <div className="p-3 flex-1 flex items-center">
            <Donut
              center={orders.length}
              sub="orders"
              parts={[
                { label: "Single PO", value: byType["single-po"], color: "#6366f1" },
                { label: "Scattered PO", value: byType["scatter-po"], color: "#38bdf8" },
                { label: "RC PO", value: byType["rc-po"], color: "#94a3b8" },
              ]}
            />
          </div>
        </Card>

        <Card>
          <CardHead icon={IndianRupee} title="Order Value" sub="Last 6 months" />
          <div className="p-3 flex-1 flex items-end gap-2">
            {monthly.map((b) => (
              <div key={b.label} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[9px] text-slate-500">{b.value ? inr(b.value).replace("₹", "") : "-"}</span>
                <div className="w-full bg-slate-100 border border-slate-200 rounded-t flex items-end" style={{ height: 64 }}>
                  <div className="w-full rounded-t bg-blue-400/80" style={{ height: `${(b.value / maxMonthly) * 100}%` }} />
                </div>
                <span className="text-[10px] text-slate-400">{b.label}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHead icon={AlertTriangle} title="Stock Alerts" sub={`Below ${LOW_STOCK_LIMIT} units`} action="Inventory" onAction={() => navigate("/stock-register")} />
          <ul className="divide-y divide-slate-100 flex-1">
            {lowStock.slice(0, 5).map((i) => {
              const pct = Math.max(3, Math.min(100, (Number(i.availableQty) / LOW_STOCK_LIMIT) * 100));
              return (
                <li key={i._id} className="px-3 py-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="truncate text-slate-800 font-medium">{i.itemName}</span>
                    <span className="text-slate-500 shrink-0">{i.availableQty} {i.uom}</span>
                  </div>
                  <div className="h-1 rounded-full bg-slate-100 mt-1 overflow-hidden">
                    <div className={`h-full rounded-full ${pct < 35 ? "bg-rose-300" : "bg-amber-300"}`} style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
            {lowStock.length === 0 && <li className="px-3 py-3 text-xs text-slate-500">All items well stocked.</li>}
          </ul>
        </Card>

        <Card>
          <CardHead icon={Activity} title="Recent Activity" sub="Latest material inwards" action="Inward" onAction={() => navigate("/material-inward")} />
          <ul className="divide-y divide-slate-100 flex-1">
            {inwardsRecent.slice(0, 5).map((a) => (
              <li key={a.id} className="px-3 py-2 flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 min-w-0">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-400 shrink-0" />
                  <span className="text-[11px] text-slate-700 truncate">{a.action}</span>
                </span>
                <span className="text-[10px] text-slate-400 shrink-0">{a.time}</span>
              </li>
            ))}
            {inwardsRecent.length === 0 && <li className="px-3 py-3 text-xs text-slate-500">No recent activity.</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
