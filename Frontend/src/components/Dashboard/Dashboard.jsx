import React, { useState, useEffect } from "react"; 
import axios from "axios";
import * as XLSX from "xlsx";
import { Doughnut, Line, Chart } from "react-chartjs-2";
import { Chart as ChartJS, registerables } from "chart.js";
import {
  Users,
  ShoppingCart,
  Package,
  FileText,
  Factory,
  CheckCircle,
  Clock,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Eye,
  Edit3,
  Shield,
  BarChart3,
  Download,
  Filter,
  ChevronRight,
  UserCheck,
  Layers,
  Database,
  Activity,
  ArrowUpRight,
  Loader2,
  X,
  Calendar,
  Search,
  Bell,
  Settings,
  MoreVertical,
  ChevronDown,
  AlertTriangle,
  Warehouse,
  ClipboardList,
  Boxes,
  PackageCheck
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext";
import { toast } from "react-toastify";
import { canAccessRoute as canAccessRouteByPermission } from "../../utils/rolePermissions";
import { motion } from "framer-motion";

ChartJS.register(...registerables);

/* ─── Pulse Animation Plugin for Chart.js ────────────────────── */
const pulsePlugin = {
  id: 'pulsePlugin',
  afterInit(chart) {
    if (chart.config.options.plugins?.pulsePlugin === false) return;
    chart.$pulse = { radius: 4, alpha: 0.6 };
    const animate = () => {
      if (!chart.canvas) return;
      chart.$pulse.radius += 0.15;
      chart.$pulse.alpha -= 0.01;
      if (chart.$pulse.radius > 12) {
        chart.$pulse.radius = 4;
        chart.$pulse.alpha = 0.6;
      }
      chart.draw();
      chart.$pulse.frame = requestAnimationFrame(animate);
    };
    chart.$pulse.frame = requestAnimationFrame(animate);
  },
  afterDatasetsDraw(chart) {
    if (!chart.$pulse) return;
    const { ctx } = chart;
    chart.data.datasets.forEach((dataset, i) => {
      const meta = chart.getDatasetMeta(i);
      if (meta.hidden || !meta.data || (dataset.type && dataset.type !== 'line')) return;
      meta.data.forEach((element) => {
        const { x, y } = element.getProps(['x', 'y'], true);
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, chart.$pulse.radius, 0, 2 * Math.PI);
        ctx.fillStyle = dataset.borderColor; 
        ctx.globalAlpha = Math.max(0, chart.$pulse.alpha);
        ctx.fill();
        ctx.restore();
      });
    });
  },
  beforeDestroy(chart) {
    if (chart.$pulse && chart.$pulse.frame) {
      cancelAnimationFrame(chart.$pulse.frame);
    }
  }
};

/* ─── SVG Gauge Meter ─────────────────────────────────────── */
const GaugeMeter = ({ value }) => {
  const pct = Math.min(100, Math.max(0, parseInt(value) || 0));
  const spanDeg = (pct / 100) * 180;
  const endAngleDeg = 180 - spanDeg;
  const endRad = (endAngleDeg * Math.PI) / 180;
  const ex = (80 + 55 * Math.cos(endRad)).toFixed(2);
  const ey = (80 - 55 * Math.sin(endRad)).toFixed(2);
  const largeArc = spanDeg > 180 ? 1 : 0;
  const nx = (80 + 50 * Math.cos(endRad)).toFixed(2);
  const ny = (80 - 50 * Math.sin(endRad)).toFixed(2);
  const color = pct >= 70 ? "#10B981" : pct >= 40 ? "#F59E0B" : "#EF4444";
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 160 90" className="w-44">
        {/* Zone backgrounds */}
        <path d="M 25 80 A 55 55 0 0 1 80 25" fill="none" stroke="#FEE2E2" strokeWidth="10" strokeLinecap="butt" />
        <path d="M 80 25 A 55 55 0 0 1 107 69" fill="none" stroke="#FEF9C3" strokeWidth="10" strokeLinecap="butt" />
        <path d="M 107 69 A 55 55 0 0 1 135 80" fill="none" stroke="#DCFCE7" strokeWidth="10" strokeLinecap="butt" />
        {/* Filled arc */}
        {pct > 0 && pct < 100 && (
          <path d={`M 25 80 A 55 55 0 ${largeArc} 1 ${ex} ${ey}`} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" />
        )}
        {pct === 100 && (
          <path d="M 25 80 A 55 55 0 0 1 135 80" fill="none" stroke="#10B981" strokeWidth="10" strokeLinecap="round" />
        )}
        {/* Needle */}
        <line x1="80" y1="80" x2={nx} y2={ny} stroke="#1F2937" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="80" cy="80" r="5" fill="#1F2937" />
        <circle cx="80" cy="80" r="2.5" fill="white" />
        {/* Labels */}
        <text x="18" y="90" fontSize="7" fill="#9CA3AF" textAnchor="middle">0%</text>
        <text x="142" y="90" fontSize="7" fill="#9CA3AF" textAnchor="middle">100%</text>
      </svg>
      <div className="text-center -mt-1">
        <p className="text-3xl font-bold" style={{ color }}>{value}</p>
        <p className="text-[11px] text-gray-500 font-medium mt-0.5">Efficiency Rate</p>
        <p className="text-[10px] text-emerald-600 font-semibold flex items-center justify-center gap-0.5 mt-1">
          <TrendingUp className="w-3 h-3" /> +6% vs last month
        </p>
      </div>
    </div>
  );
};

const Dashboard = () => {
  const { backendUrl } = useTheme();
  const navigate = useNavigate();
  const userRole = localStorage.getItem("role");
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [showMasterDataModal, setShowMasterDataModal] = useState(false);

  // New pendency stats state
  const [pendencyStats, setPendencyStats] = useState({
    poPendency: 0,
    poDelayed: 0,
    jobWorkInProgress: 0,
    cpoPendency: 0,
    poPendingApproval: 0,
    iqcPending: 0,
    pendencyLoading: true,
  });

  // Low Stock state
  const [lowStockItems, setLowStockItems] = useState([]);
  const [lowStockLoading, setLowStockLoading] = useState(true);
  const [showLowStockModal, setShowLowStockModal] = useState(false);

  // Filter state
  const [filters, setFilters] = useState({
    dateFrom: "",
    dateTo: "",
    orderType: "all",
    datePreset: "",
  });

  const parsePendencyDeliveryDate = (value) => {
    if (!value || value === "-") return null;

    if (typeof value === "string") {
      const trimmed = value.trim();
      const dateParts = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

      if (dateParts) {
        const [, day, month, year] = dateParts;
        const parsed = new Date(Number(year), Number(month) - 1, Number(day));
        return Number.isNaN(parsed.getTime()) ? null : parsed;
      }
    }

    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };
  const [appliedFilters, setAppliedFilters] = useState({
    dateFrom: "",
    dateTo: "",
    orderType: "all",
    datePreset: "",
  });

  // Apply date preset
  const applyDatePreset = (preset) => {
    const today = new Date();
    let fromDate = "";
    let toDate = "";

    switch (preset) {
      case "today":
        fromDate = today.toISOString().split("T")[0];
        toDate = today.toISOString().split("T")[0];
        break;
      case "week":
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - today.getDay());
        fromDate = weekStart.toISOString().split("T")[0];
        toDate = today.toISOString().split("T")[0];
        break;
      case "month":
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        fromDate = monthStart.toISOString().split("T")[0];
        toDate = today.toISOString().split("T")[0];
        break;
      case "lastMonth":
        const lastMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);
        fromDate = lastMonthStart.toISOString().split("T")[0];
        toDate = lastMonthEnd.toISOString().split("T")[0];
        break;
      case "year":
        const yearStart = new Date(today.getFullYear(), 0, 1);
        fromDate = yearStart.toISOString().split("T")[0];
        toDate = today.toISOString().split("T")[0];
        break;
      default:
        return;
    }

    setFilters((prev) => ({
      ...prev,
      dateFrom: fromDate,
      dateTo: toDate,
      datePreset: preset,
    }));
  };

  // Reset filters
  const resetFilters = () => {
    const defaultFilters = {
      dateFrom: "",
      dateTo: "",
      orderType: "all",
      datePreset: "",
    };
    setFilters(defaultFilters);
    setAppliedFilters(defaultFilters);
    setShowFilterModal(false);
  };

  // Fetch dashboard data with filters
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const params = new URLSearchParams();

      if (appliedFilters.dateFrom) params.append("dateFrom", appliedFilters.dateFrom);
      if (appliedFilters.dateTo) params.append("dateTo", appliedFilters.dateTo);
      if (appliedFilters.orderType && appliedFilters.orderType !== "all") {
        params.append("orderType", appliedFilters.orderType);
      }

      const queryString = params.toString();
      const url = `${backendUrl}/api/dashboard/stats${queryString ? `?${queryString}` : ""}`;

      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setDashboardData(response.data);
      setError(null);
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
      setError("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  // Fetch all pendency stats
  const fetchPendencyStats = async () => {
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    try {
      const [poRes, poDelayedRes, jobRes, cpoRes, poPendingRes, iqcRes] = await Promise.allSettled([
        axios.get(`${backendUrl}/api/inventory/purchase-orders/pendency-report`, {
          params: { page: 1, limit: 1 },
          headers,
        }),
        axios.get(`${backendUrl}/api/inventory/purchase-orders/pendency-report`, {
          params: { page: 1, limit: 1, delayedStatus: "Delayed" },
          headers,
        }),
        axios.get(`${backendUrl}/api/job-orders/list`, {
          params: { page: 1, limit: 1 },
          headers,
        }),
        axios.get(`${backendUrl}/api/purchaseOrders/pendency`, {
          params: { page: 1, limit: 500 },
          headers,
        }),
        axios.get(`${backendUrl}/api/inventory/purchase-orders/all`, {
          params: { status: "Pending", limit: 1 },
          headers,
        }),
        axios.get(`${backendUrl}/api/iqc`, {
          headers,
        }),
      ]);

      // PO Pendency & Overdue
      let poPendency = 0;
      let poDelayed = 0;
      
      if (poRes.status === "fulfilled") {
        const poData = poRes.value.data;
        poPendency = poData?.totalItems || poData?.total || 0;
      }
      
      if (poDelayedRes.status === "fulfilled") {
        const delayedData = poDelayedRes.value.data;
        poDelayed = delayedData?.totalItems || delayedData?.total || 0;
      }

      // Job Work In-Progress
      let jobWorkInProgress = 0;
      if (jobRes.status === "fulfilled") {
        const jobData = jobRes.value.data;
        jobWorkInProgress =
          jobData?.meta?.summary?.inProgress ||
          jobData?.summary?.inProgress ||
          jobData?.totalItems ||
          jobData?.total ||
          jobData?.data?.length ||
          jobData?.items?.length ||
          0;
      }

      // CPO Pendency — count PORs with pendingQty > 0
      let cpoPendency = 0;
      if (cpoRes.status === "fulfilled") {
        const cpoData = cpoRes.value.data;
        const cpoItems = cpoData?.data || cpoData?.items || [];
        cpoPendency = cpoItems.filter((item) => (item.pendingQty || 0) > 0).length;
      }

      // PO Pending Approval
      let poPendingApproval = 0;
      if (poPendingRes.status === "fulfilled") {
        const data = poPendingRes.value.data;
        poPendingApproval = data?.totalItems || data?.total || 0;
      }

      // IQC Pending
      let iqcPending = 0;
      if (iqcRes.status === "fulfilled") {
        const iqcData = iqcRes.value.data || [];
        iqcPending = iqcData.filter(item => item.status === "Pending").length;
      }

      setPendencyStats({
        poPendency,
        poDelayed,
        jobWorkInProgress,
        cpoPendency,
        poPendingApproval,
        iqcPending,
        pendencyLoading: false,
      });
    } catch (err) {
      console.error("Error fetching pendency stats:", err);
      setPendencyStats((prev) => ({ ...prev, pendencyLoading: false }));
    }
  };

  // Fetch Low Stock (compilation) items
  const fetchLowStockItems = async () => {
    const token = localStorage.getItem("token");
    try {
      setLowStockLoading(true);
      const response = await fetch(
        `${backendUrl}/api/inventory/negative-stock/rm?page=1&limit=500`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );
      if (!response.ok) throw new Error("Failed to fetch low stock");
      const data = await response.json();
      const items = data?.data || data?.items || [];
      setLowStockItems(items);
    } catch (err) {
      console.error("Low stock fetch error:", err);
      setLowStockItems([]);
    } finally {
      setLowStockLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [backendUrl, appliedFilters]);

  useEffect(() => {
    if (backendUrl) {
      fetchPendencyStats();
      fetchLowStockItems();
    }
  }, [backendUrl]);

  const defaultUserData = [
    { role: "Admin", count: 0, icon: <Shield className="w-5 h-5 text-white" />, color: "bg-red-500 shadow-sm shadow-red-500/20", route: "/user-master", allowedRoles: ["admin"], activeState: "Active", activeColor: "bg-green-50/80 text-green-700", activeDotColor: "bg-green-500" },
    { role: "Editor", count: 0, icon: <Edit3 className="w-5 h-5 text-white" />, color: "bg-blue-500 shadow-sm shadow-blue-500/20", route: "/user-master", allowedRoles: ["admin"], activeState: "Recently Active", activeColor: "bg-blue-50/80 text-blue-700", activeDotColor: "bg-blue-500" },
    { role: "Viewer", count: 0, icon: <Eye className="w-5 h-5 text-white" />, color: "bg-emerald-500 shadow-sm shadow-emerald-500/20", route: "/user-master", allowedRoles: ["admin"], activeState: "Last Active", activeColor: "bg-emerald-50/80 text-emerald-700", activeDotColor: "bg-emerald-500" },
  ];

  const defaultOrderData = [
    { title: "Total Orders", value: "₹0", count: 0, change: "+0%", status: "up", icon: <ShoppingCart className="w-5 h-5 text-white" />, color: "bg-blue-500", route: "/customer-order", allowedRoles: ["admin", "manager"] },
    { title: "Single PO", value: "₹0", count: 0, change: "+0%", status: "up", icon: <FileText className="w-5 h-5 text-white" />, color: "bg-emerald-500", route: "/customer-order", allowedRoles: ["admin", "manager"] },
    { title: "Scattered PO", value: "₹0", count: 0, change: "+0%", status: "down", icon: <Package className="w-5 h-5 text-white" />, color: "bg-amber-500", route: "/customer-order", allowedRoles: ["admin", "manager"] },
    { title: "RC PO", value: "₹0", count: 0, change: "+0%", status: "up", icon: <CheckCircle className="w-5 h-5 text-white" />, color: "bg-purple-500", route: "/customer-order", allowedRoles: ["admin", "manager"] },
  ];

  const defaultMasterData = [
    { name: "RM", count: 0, icon: <Package className="w-5 h-5 text-purple-600" />, color: "bg-purple-100", route: "/rm-master", allowedRoles: ["admin"] },
    { name: "SFG", count: 0, icon: <Factory className="w-5 h-5 text-blue-600" />, color: "bg-blue-100", route: "/sfg-master", allowedRoles: ["admin"] },
    { name: "FG", count: 0, icon: <CheckCircle className="w-5 h-5 text-emerald-600" />, color: "bg-emerald-100", route: "/fg-master", allowedRoles: ["admin"] },
    { name: "Users", count: 0, icon: <Users className="w-5 h-5 text-orange-600" />, color: "bg-orange-100", route: "/user-master", allowedRoles: ["admin"] },
    { name: "Warehouse", count: 0, icon: <Warehouse className="w-5 h-5 text-teal-600" />, color: "bg-teal-100", route: "/stock-register", allowedRoles: ["admin"] },
    { name: "Roles", count: 0, icon: <Shield className="w-5 h-5 text-pink-600" />, color: "bg-pink-100", route: "/role-management", allowedRoles: ["admin"] },
  ];

  const defaultQuickStats = [
    { title: "PO Pendency", count: 0, label: "Pending POs", icon: <FileText className="w-4 h-4 text-blue-600" />, color: "bg-blue-50 border border-blue-100", chartColor: "#3B82F6", chartBgColor: "rgba(59, 130, 246, 0.15)", route: "/purchase-order-pendency-report", allowedRoles: ["admin", "manager"] },
    { title: "PO Delayed", count: 0, label: "Delayed POs", icon: <AlertTriangle className="w-4 h-4 text-red-500" />, color: "bg-red-50 border border-red-100", chartColor: "#EF4444", chartBgColor: "rgba(239, 68, 68, 0.15)", route: "/purchase-order-pendency-report?delayedStatus=Delayed", allowedRoles: ["admin", "manager"] },
    { title: "Job Work Pendency", count: 0, label: "In Progress", icon: <ClipboardList className="w-4 h-4 text-purple-600" />, color: "bg-purple-50 border border-purple-100", chartColor: "#8B5CF6", chartBgColor: "rgba(139, 92, 246, 0.15)", route: "/job-work-register", allowedRoles: ["admin", "manager"] },
    { title: "CPO Pendency", count: 0, label: "Pending PORs", icon: <UserCheck className="w-4 h-4 text-orange-600" />, color: "bg-orange-50 border border-orange-100", chartColor: "#F97316", chartBgColor: "rgba(249, 115, 22, 0.15)", route: "/po-pendency-report", allowedRoles: ["admin", "manager"] },
  ];

  const canAccessRoute = (allowedRoles = [], route = "") => {
    const basePath = route ? route.split("?")[0] : "";
    return basePath
      ? canAccessRouteByPermission(userRole, basePath)
      : !allowedRoles.length || allowedRoles.includes(userRole);
  };

  const openDetailRoute = (route, allowedRoles = []) => {
    if (!route) return;
    if (!canAccessRoute(allowedRoles, route)) {
      toast.error("You do not have permission to access this page.");
      return;
    }
    navigate(route);
  };

  const formatToCr = (value) => {
    if (!value) return "₹0 Cr";
    const numStr = String(value).replace(/[^0-9.]/g, '');
    const num = parseFloat(numStr);
    if (isNaN(num)) return "₹0 Cr";
    const crValue = (num / 10000000).toFixed(2);
    return `₹${crValue} Cr`;
  };

  const userData = dashboardData
    ? [
      { role: "Admin", count: dashboardData.users.admin || 0, icon: <Shield className="w-5 h-5 text-white" />, color: "bg-red-500 shadow-sm shadow-red-500/20", route: "/user-master", allowedRoles: ["admin"], activeState: "Active", activeColor: "bg-green-50/80 text-green-700", activeDotColor: "bg-green-500" },
      { role: "Editor", count: dashboardData.users.editor || 0, icon: <Edit3 className="w-5 h-5 text-white" />, color: "bg-blue-500 shadow-sm shadow-blue-500/20", route: "/user-master", allowedRoles: ["admin"], activeState: "Recently Active", activeColor: "bg-blue-50/80 text-blue-700", activeDotColor: "bg-blue-500" },
      { role: "Viewer", count: dashboardData.users.viewer || 0, icon: <Eye className="w-5 h-5 text-white" />, color: "bg-emerald-500 shadow-sm shadow-emerald-500/20", route: "/user-master", allowedRoles: ["admin"], activeState: "Last Active", activeColor: "bg-emerald-50/80 text-emerald-700", activeDotColor: "bg-emerald-500" },
    ]
    : defaultUserData;

  const orderData = dashboardData
    ? [
      { title: "Total Orders", value: formatToCr(dashboardData.orders.total.value), count: dashboardData.orders.total.count || 0, change: dashboardData.orders.total.change || "+0%", status: dashboardData.orders.total.status || "up", icon: <ShoppingCart className="w-5 h-5 text-white" />, color: "bg-blue-500", route: "/customer-order", allowedRoles: ["admin", "manager"] },
      { title: "Single PO", value: formatToCr(dashboardData.orders.singlePO.value), count: dashboardData.orders.singlePO.count || 0, change: dashboardData.orders.singlePO.change || "+0%", status: dashboardData.orders.singlePO.status || "up", icon: <FileText className="w-5 h-5 text-white" />, color: "bg-emerald-500", route: "/customer-order", allowedRoles: ["admin", "manager"] },
      { title: "Scattered PO", value: formatToCr(dashboardData.orders.scatterPO.value), count: dashboardData.orders.scatterPO.count || 0, change: dashboardData.orders.scatterPO.change || "+0%", status: dashboardData.orders.scatterPO.status || "up", icon: <Package className="w-5 h-5 text-white" />, color: "bg-amber-500", route: "/customer-order", allowedRoles: ["admin", "manager"] },
      { title: "RC PO", value: formatToCr(dashboardData.orders.rcPO.value), count: dashboardData.orders.rcPO.count || 0, change: dashboardData.orders.rcPO.change || "+0%", status: dashboardData.orders.rcPO.status || "up", icon: <CheckCircle className="w-5 h-5 text-white" />, color: "bg-purple-500", route: "/customer-order", allowedRoles: ["admin", "manager"] },
    ]
    : defaultOrderData;

  const masterData = dashboardData
    ? [
      { name: "RM", count: dashboardData.masterData.rm || 0, icon: <Package className="w-5 h-5 text-purple-600" />, color: "bg-purple-100", route: "/rm-master", allowedRoles: ["admin"] },
      { name: "SFG", count: dashboardData.masterData.sfg || 0, icon: <Factory className="w-5 h-5 text-blue-600" />, color: "bg-blue-100", route: "/sfg-master", allowedRoles: ["admin"] },
      { name: "FG", count: dashboardData.masterData.fg || 0, icon: <CheckCircle className="w-5 h-5 text-emerald-600" />, color: "bg-emerald-100", route: "/fg-master", allowedRoles: ["admin"] },
      { name: "Users", count: dashboardData.users?.total || 0, icon: <Users className="w-5 h-5 text-orange-600" />, color: "bg-orange-100", route: "/user-master", allowedRoles: ["admin"] },
      { name: "Warehouse", count: dashboardData.masterData.warehouse || 0, icon: <Warehouse className="w-5 h-5 text-teal-600" />, color: "bg-teal-100", route: "/stock-register", allowedRoles: ["admin"] },
      { name: "Roles", count: dashboardData.masterData.roles || 0, icon: <Shield className="w-5 h-5 text-pink-600" />, color: "bg-pink-100", route: "/role-management", allowedRoles: ["admin"] },
    ]
    : defaultMasterData;

  const quickStats = [
    { title: "PO Pendency", count: pendencyStats.pendencyLoading ? "..." : pendencyStats.poPendency, label: "Pending POs", icon: <FileText className="w-4 h-4 text-blue-600" />, color: "bg-blue-50 border border-blue-100", chartColor: "#3B82F6", chartBgColor: "rgba(59, 130, 246, 0.15)", route: "/purchase-order-pendency-report", allowedRoles: ["admin", "manager"] },
    { title: "PO Delayed", count: pendencyStats.pendencyLoading ? "..." : pendencyStats.poDelayed, label: "Delayed POs", icon: <AlertTriangle className="w-4 h-4 text-red-500" />, color: "bg-red-50 border border-red-100", chartColor: "#EF4444", chartBgColor: "rgba(239, 68, 68, 0.15)", route: "/purchase-order-pendency-report?delayedStatus=Delayed", allowedRoles: ["admin", "manager"] },
    { title: "Job Work Pendency", count: pendencyStats.pendencyLoading ? "..." : pendencyStats.jobWorkInProgress, label: "In Progress", icon: <ClipboardList className="w-4 h-4 text-purple-600" />, color: "bg-purple-50 border border-purple-100", chartColor: "#8B5CF6", chartBgColor: "rgba(139, 92, 246, 0.15)", route: "/job-work-register", allowedRoles: ["admin", "manager"] },
    { title: "CPO Pendency", count: pendencyStats.pendencyLoading ? "..." : pendencyStats.cpoPendency, label: "Pending PORs", icon: <UserCheck className="w-4 h-4 text-orange-600" />, color: "bg-orange-50 border border-orange-100", chartColor: "#F97316", chartBgColor: "rgba(249, 115, 22, 0.15)", route: "/po-pendency-report", allowedRoles: ["admin", "manager"] },
    { title: "IQC Pending", count: pendencyStats.pendencyLoading ? "..." : pendencyStats.iqcPending, label: "Awaiting Inspection", icon: <PackageCheck className="w-4 h-4 text-teal-600" />, color: "bg-teal-50 border border-teal-100", chartColor: "#0D9488", chartBgColor: "rgba(13, 148, 136, 0.15)", route: "/iqc?status=Pending", allowedRoles: ["admin", "manager"], blinking: true },
    { title: "PO Approved", count: pendencyStats.pendencyLoading ? "..." : pendencyStats.poPendingApproval, label: "Awaiting Approval", icon: <Clock className="w-4 h-4 text-pink-600" />, color: "bg-pink-50 border border-pink-100", chartColor: "#EC4899", chartBgColor: "rgba(236, 72, 153, 0.15)", route: "/purchase-order-management?status=Pending", allowedRoles: ["admin", "manager"], blinking: true },
    { title: "Low Stock Alert", count: lowStockLoading ? "..." : lowStockItems.length, label: "Short items", icon: <Boxes className="w-4 h-4 text-amber-600" />, color: "bg-amber-50 border border-amber-100", chartColor: "#F59E0B", chartBgColor: "rgba(245, 158, 11, 0.15)", onClick: () => setShowLowStockModal(true), allowedRoles: ["admin", "manager"] },
  ];

  const recentActivities = dashboardData?.recentActivities || [
    { id: 1, action: "Material Inward - GRN-MATL-0294", user: "Inventory", time: "2 hours ago", type: "info" },
    { id: 2, action: "Material Inward - GRN-MATL-0293", user: "Inventory", time: "5 hours ago", type: "info" },
    { id: 3, action: "Material Inward - GRN-MATL-0292", user: "Inventory", time: "Yesterday", type: "info" },
    { id: 4, action: "Material Inward - GRN-MATL-0291", user: "Inventory", time: "Yesterday", type: "info" }
  ];

  const chartValues = dashboardData?.chartData?.values || [53.4, 20.3, 26.3];
  const chartLabels = dashboardData?.chartData?.labels || [
    "Single PO",
    "Scattered PO",
    "RC PO",
  ];

  const doughnutData = {
    labels: chartLabels,
    datasets: [
      {
        data: chartValues,
        backgroundColor: ["#3B82F6", "#F59E0B", "#10B981"],
        borderWidth: 0,
        hoverOffset: 4,
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "75%",
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "rgba(0,0,0,0.8)",
        padding: 12,
        titleFont: { size: 13, family: "Inter" },
        bodyFont: { size: 13, family: "Inter" },
        callbacks: {
          label: (context) => ` ${context.raw}%`,
        },
      },
    },
  };

  const lineChartData = {
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"],
    datasets: [
      {
        label: "Single PO",
        data: [12, 19, 15, 22, 18, 25, 28],
        borderColor: "#3B82F6",
        backgroundColor: "rgba(59, 130, 246, 0.1)",
        tension: 0.4,
        fill: true,
        pointBackgroundColor: "#3B82F6",
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
      {
        label: "Scattered PO",
        data: [8, 12, 9, 14, 11, 16, 18],
        borderColor: "#F59E0B",
        backgroundColor: "transparent",
        tension: 0.4,
        pointBackgroundColor: "#F59E0B",
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
      {
        label: "RC PO",
        data: [5, 8, 12, 10, 15, 12, 20],
        borderColor: "#10B981",
        backgroundColor: "transparent",
        tension: 0.4,
        pointBackgroundColor: "#10B981",
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  };

  const lineChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: {
        display: true,
        position: "top",
        align: "end",
        labels: {
          usePointStyle: true,
          boxWidth: 6,
          boxHeight: 6,
          padding: 20,
          font: { family: "Inter", size: 12, weight: "500" },
          color: "#6B7280",
        },
      },
      tooltip: {
        backgroundColor: "rgba(17, 24, 39, 0.9)",
        padding: 12,
        titleFont: { size: 13, family: "Inter" },
        bodyFont: { size: 13, family: "Inter" },
        cornerRadius: 8,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: "rgba(243, 244, 246, 1)", drawBorder: false },
        ticks: { font: { family: "Inter", size: 11 }, color: "#9CA3AF", padding: 10, callback: (value) => `${value} Cr` },
        border: { display: false },
      },
      x: {
        grid: { display: false, drawBorder: false },
        ticks: { font: { family: "Inter", size: 11 }, color: "#9CA3AF", padding: 10 },
        border: { display: false },
      },
    },
  };

  const monthlyChartData = {
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"],
    datasets: [
      {
        type: "bar",
        label: "Orders (Count)",
        data: [45, 60, 55, 70, 65, 80, 90],
        backgroundColor: "rgba(71, 132, 229, 0.93)",
        borderRadius: 4,
        yAxisID: "y",
      },
      {
        type: "line",
        label: "Revenue (₹ Cr)",
        data: [15, 22, 18, 28, 24, 32, 38],
        borderColor: "#10B981",
        backgroundColor: "transparent",
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: "#10B981",
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
        yAxisID: "y1",
      },
    ],
  };

  const monthlyChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: {
        display: true,
        position: "top",
        align: "end",
        labels: {
          usePointStyle: true,
          boxWidth: 6,
          boxHeight: 6,
          padding: 10,
          font: { size: 10, family: "Inter" },
          color: "#6B7280",
        },
      },
      tooltip: { backgroundColor: "rgba(17,24,39,.9)", padding: 10, cornerRadius: 8 },
    },
    scales: {
      y: {
        beginAtZero: true,
        position: "left",
        grid: { color: "rgba(243,244,246,1)", drawBorder: false },
        ticks: { font: { size: 10, family: "Inter" }, color: "#9CA3AF" },
        border: { display: false },
      },
      y1: {
        beginAtZero: true,
        position: "right",
        grid: { display: false },
        ticks: { font: { size: 10, family: "Inter" }, color: "#9CA3AF", callback: (v) => `${v}Cr` },
        border: { display: false },
      },
      x: {
        grid: { display: false },
        ticks: { font: { size: 10, family: "Inter" }, color: "#9CA3AF" },
        border: { display: false },
      },
    },
  };

  const StatCard = ({ title, value, count, change, status, icon, color, route, allowedRoles }) => {
    const canViewDetails = canAccessRoute(allowedRoles, route);
    const changeColor = status === "up" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600";
    return (
      <button
        type="button"
        onClick={() => openDetailRoute(route, allowedRoles)}
        disabled={!canViewDetails}
        className="w-full bg-white rounded-2xl p-2 shadow-sm border border-gray-200 hover:shadow-md transition-all duration-300 text-left disabled:opacity-70 disabled:cursor-not-allowed group relative overflow-hidden"
      >
        <div className="flex justify-between items-start mb-2 relative z-10">
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shadow-sm ${color}`}>
            <div className="scale-75 flex items-center justify-center text-white">{icon}</div>
          </div>
          <div className={`px-2.5 py-1 rounded-full flex items-center text-[10px] font-bold ${changeColor}`}>
            {status === "up" ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
            {change}
          </div>
        </div>
        <div className="mb-2 relative z-10">
          <p className="text-[10px] font-semibold text-gray-600 mb-0.5">{title}</p>
          <h3 className="text-xl font-bold text-gray-900">{value}</h3>
        </div>
        <div className="flex items-center justify-between border-t border-gray-100 pt-1.5 relative z-10">
          <span className="text-[10px] font-semibold text-gray-800">{count} orders</span>
          <span className="text-[11px] font-semibold text-blue-500 flex items-center group-hover:text-blue-600 transition-colors">
            View details <ChevronRight className="w-3 h-3 ml-0.5" />
          </span>
        </div>
      </button>
    );
  };

  const UserCard = ({ role, count, icon, color, route, allowedRoles, activeState, activeColor, activeDotColor }) => {
    const canViewDetails = canAccessRoute(allowedRoles, route);
    return (
      <button
        type="button"
        onClick={() => openDetailRoute(route, allowedRoles)}
        disabled={!canViewDetails}
        className="w-full bg-white rounded-2xl p-1.5 px-2 flex items-center justify-between shadow-sm border border-gray-200 hover:shadow-md transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed group relative overflow-hidden"
      >
        <div className="flex items-center gap-1.5 relative z-10">
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${color} shadow-sm`}>
            {React.cloneElement(icon, { className: "w-4 h-4 text-white" })}
          </div>
          <div className="text-left">
            <p className="text-xs font-bold text-gray-800">{role}</p>
            <p className="text-[10px] font-medium text-gray-500">{count} users</p>
          </div>
        </div>
        <div className={`px-2 py-0.5 rounded-full flex items-center gap-1 ${activeColor || 'bg-gray-100 text-gray-600'} relative z-10`}>
          <div className={`w-1 h-1 rounded-full ${activeDotColor || 'bg-gray-400'}`} />
          <span className="text-[9px] font-semibold">{activeState || 'Inactive'}</span>
        </div>
      </button>
    );
  };

  const MasterCard = ({ name, count, icon, color, route, allowedRoles }) => {
    const canViewDetails = canAccessRoute(allowedRoles, route);
    return (
      <div className="flex items-center justify-between px-2 py-1 mb-1 rounded-xl bg-white/70 backdrop-blur-md border border-white/60 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_4px_16px_rgba(0,0,0,0.06)] hover:bg-white transition-all duration-300 group">
        <div className="flex items-center gap-2">
          <div className={`p-1 rounded-lg ${color}`}>
            {icon}
          </div>
          <span className="text-xs font-semibold text-gray-800">{name}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-gray-800">{count}</span>
          <button
            onClick={() => openDetailRoute(route, allowedRoles)}
            disabled={!canViewDetails}
            className={`text-[10px] font-medium ${canViewDetails ? "text-blue-600 hover:text-blue-800" : "text-gray-400"} transition-colors`}
          >
            Details
          </button>
        </div>
      </div>
    );
  };

  const QuickStatCard = ({ title, count, label, icon, color, chartColor, route, allowedRoles, onClick, blinking }) => {
    const canViewDetails = route ? canAccessRoute(allowedRoles, route) : true;
    const isLoading = count === "...";

    // Randomize sparkline path slightly based on title length
    const seed = title.length;
    const p1 = 20 + (seed % 10);
    const p2 = 15 + ((seed * 2) % 10);
    const p3 = 20 - ((seed * 3) % 10);
    const p4 = 10 + ((seed * 5) % 15);
    const pathD = `M0,25 Q10,${p1} 20,25 T40,${p2} T60,${p3} T80,${p4} T100,10`;
    const gradientId = `spark-${title.replace(/\s+/g, '')}`;

    return (
      <button
        type="button"
        onClick={onClick ? onClick : () => openDetailRoute(route, allowedRoles)}
        disabled={!canViewDetails}
        className={`w-full bg-white rounded-2xl p-1.5 px-2 shadow-sm border hover:shadow-md transition-all duration-300 text-left disabled:opacity-70 disabled:cursor-not-allowed group relative overflow-hidden flex flex-col justify-between ${blinking && count > 0 ? "border-red-300 shadow-[0_0_15px_rgba(239,68,68,0.3)]" : "border-gray-200"}`}
      >
        {blinking && count > 0 && (
          <div className="absolute inset-0 bg-red-100/50 animate-pulse pointer-events-none z-0" />
        )}
        <div className="flex flex-col w-full relative z-10 text-left">
          <div className="mb-0.5 w-full">
            <p className="text-[11px] font-semibold text-gray-600 truncate">{title}</p>
          </div>
          <div className="flex items-center justify-between mb-1.5 w-full">
            <div className="flex items-center gap-1.5">
              <div 
                 className="w-6 h-6 rounded-md flex items-center justify-center shrink-0 shadow-sm"
                 style={{ backgroundColor: chartColor }}
              >
                {React.cloneElement(icon, { className: "w-3 h-3 text-white" })}
              </div>
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
              ) : (
                <h3 className="text-xl font-bold text-gray-900 leading-none truncate">{count}</h3>
              )}
            </div>
            
            <div className="hidden lg:block w-12 h-6 opacity-60 group-hover:opacity-100 transition-opacity ml-1">
              <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="w-full h-full">
                <defs>
                  <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor={chartColor} stopOpacity="0.4" />
                    <stop offset="100%" stopColor={chartColor} stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d={`${pathD} L100,30 L0,30 Z`}
                  fill={`url(#${gradientId})`}
                />
                <path
                  d={pathD}
                  fill="none"
                  stroke={chartColor}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
        </div>
        <div className="pt-1 border-t border-gray-100 relative z-10 w-full">
          <p className="text-[9px] font-medium text-gray-400 truncate text-left">{label}</p>
        </div>
      </button>
    );
  };


  const ActivityItem = ({ action, user, time, type }) => (
    <div className="relative pl-5 py-1.5 group">
      <div className="absolute left-0 top-2.5 w-2 h-2 rounded-full bg-blue-500 ring-2 ring-blue-50 shadow-sm" />
      <div className="absolute left-1 top-4 bottom-0 w-px bg-gray-100 group-last:hidden" />
      <div className="flex justify-between items-start">
        <div>
          <p className="text-xs font-medium text-gray-900">{action}</p>
          <p className="text-[10px] text-gray-500 font-medium">{user}</p>
        </div>
        <span className="text-[10px] font-medium text-gray-400 whitespace-nowrap">{time}</span>
      </div>
    </div>
  );

  const handleExport = () => {
    if (!dashboardData) {
      toast.warning("No data to export");
      return;
    }

    setExporting(true);
    try {
      const exportData = [
        ["Dashboard Report", "", "", `Generated: ${new Date().toLocaleDateString()}`],
        [""],
        ["User Statistics", "", "", ""],
        ["Role", "Count", "", ""],
        ["Admin", dashboardData.users?.admin || 0, "", ""],
        ["Editor", dashboardData.users?.editor || 0, "", ""],
        ["Viewer", dashboardData.users?.viewer || 0, "", ""],
        ["Total Users", dashboardData.users?.total || 0, "", ""],
        [""],
        ["Order Statistics", "", "", ""],
        ["Order Type", "Value", "Count", "Change"],
        ["Total Orders", dashboardData.orders?.total?.value || "₹0", dashboardData.orders?.total?.count || 0, dashboardData.orders?.total?.change || "+0%"],
        ["Single PO", dashboardData.orders?.singlePO?.value || "₹0", dashboardData.orders?.singlePO?.count || 0, dashboardData.orders?.singlePO?.change || "+0%"],
        ["Scattered PO", dashboardData.orders?.scatterPO?.value || "₹0", dashboardData.orders?.scatterPO?.count || 0, dashboardData.orders?.scatterPO?.change || "+0%"],
        ["RC PO", dashboardData.orders?.rcPO?.value || "₹0", dashboardData.orders?.rcPO?.count || 0, dashboardData.orders?.rcPO?.change || "+0%"],
        [""],
        ["Master Data", "", "", ""],
        ["Type", "Count", "", ""],
        ["RM", dashboardData.masterData?.rm || 0, "", ""],
        ["SFG", dashboardData.masterData?.sfg || 0, "", ""],
        ["FG", dashboardData.masterData?.fg || 0, "", ""],
        [""],
        ["Quick Stats", "", "", ""],
        ["Category", "Total", "Pending", ""],
        ["Material Inward", dashboardData.quickStats?.materialInward?.count || 0, dashboardData.quickStats?.materialInward?.pending || 0, ""],
        ["Purchase Order", dashboardData.quickStats?.purchaseOrder?.count || 0, dashboardData.quickStats?.purchaseOrder?.pending || 0, ""],
        ["Job Order", dashboardData.quickStats?.jobOrder?.count || 0, dashboardData.quickStats?.jobOrder?.pending || 0, ""],
        ["Customer Order", dashboardData.quickStats?.customerOrder?.count || 0, dashboardData.quickStats?.customerOrder?.pending || 0, ""],
        [""],
        ["Summary", "", "", ""],
        ["Today's Performance", dashboardData.summary?.todayPerformance || "₹0", "", ""],
        ["Total Orders", dashboardData.summary?.totalOrders || 0, "", ""],
        ["Completed", dashboardData.summary?.completed || 0, "", ""],
        ["Efficiency", dashboardData.summary?.efficiency || "0%", "", ""],
        [""],
        ["Recent Activities", "", "", ""],
        ["Action", "User", "Time", "Type"],
        ...(dashboardData.recentActivities || []).map(activity => [
          activity.action || "",
          activity.user || "",
          activity.time || "",
          activity.type || ""
        ])
      ];

      const ws = XLSX.utils.aoa_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Dashboard Report");
      ws['!cols'] = [{ wch: 25 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];
      const fileName = `Dashboard_Report_${new Date().toISOString().split("T")[0]}.xlsx`;
      XLSX.writeFile(wb, fileName);
      toast.success("Dashboard data exported successfully!");
    } catch (error) {
      console.error("Export error:", error);
      toast.error("Failed to export dashboard data");
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <Loader2 className="w-10 h-10 text-blue-600 animate-spin mb-4" />
          <p className="text-gray-500 font-medium">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F8FC] font-sans text-gray-900 relative overflow-hidden">
      {/* Activity Modal */}
      {showActivityModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm transition-all">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[80vh] animate-in fade-in zoom-in duration-200">
            <div className="px-5 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h3 className="text-base font-bold text-gray-800 flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-500" />
                All Recent Activities
              </h3>
              <button onClick={() => setShowActivityModal(false)} className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">
              <div className="space-y-4">
                {recentActivities.length > 0 ? recentActivities.map((activity) => (
                  <div key={activity.id} className="relative pl-6 py-2 group">
                    <div className="absolute left-0 top-3.5 w-2.5 h-2.5 rounded-full bg-blue-500 ring-4 ring-blue-50" />
                    <div className="absolute left-1 top-6 bottom-[-16px] w-0.5 bg-gray-100 group-last:hidden" />
                    <div className="bg-gray-50 border border-gray-100 p-3 rounded-xl hover:bg-white hover:shadow-md transition-all duration-300">
                      <div className="flex justify-between items-start mb-1">
                        <p className="text-sm font-semibold text-gray-800">{activity.action}</p>
                        <span className="text-[11px] font-medium text-gray-500 bg-gray-200/50 px-2 py-0.5 rounded-md whitespace-nowrap">{activity.time}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-[10px] font-bold">
                          {activity.user ? activity.user.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <p className="text-xs font-medium text-gray-600">{activity.user}</p>
                      </div>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-8">
                    <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 font-medium">No recent activities found.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="p-4 max-w-[1600px] mx-auto space-y-5 relative z-10">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <p className="text-gray-500 font-medium text-sm">Welcome back! Here's what's happening today. 👋</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setShowFilterModal(true)}
              className="flex items-center px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-md hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
            >
              <Filter className="w-3.5 h-3.5 mr-1.5" />
              Filter
            </button>
            <button
              onClick={handleExport}
              disabled={exporting}
              className="flex items-center px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 rounded-md hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm disabled:opacity-50"
            >
              {exporting ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Download className="w-3.5 h-3.5 mr-1.5" />}
              Export
            </button>
          </div>
        </div>

        {/* TOP ROW: Quick Stats (Full Width) */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-blue-500" />
              Quick Stats
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
            {quickStats.map((stat, index) => (
              <QuickStatCard key={index} {...stat} />
            ))}
          </div>
        </div>

        {/* ROW 2: Orders Trend, Master Data, Today's Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mb-4">
            {/* Orders Trend Chart */}
            <div className="lg:col-span-3 bg-white p-4 rounded-3xl shadow-[0_4px_24px_rgba(0,0,0,0.04)] border border-gray-200 hover:shadow-md transition-all duration-300 relative overflow-hidden flex flex-col h-full">
              <div className="flex items-center justify-between mb-4 relative z-10">
                <div>
                  <h3 className="text-base font-semibold text-gray-800">Orders Trend</h3>
                  <p className="text-xs font-medium text-gray-500 mt-0.5">Revenue analysis across time</p>
                </div>
              </div>
              <div className="flex-1 w-full min-h-[150px]">
                <Line data={lineChartData} options={lineChartOptions} plugins={[pulsePlugin]} />
              </div>
            </div>

            {/* Master Data */}
            <div className="lg:col-span-1 bg-white p-4 rounded-3xl shadow-[0_4px_24px_rgba(0,0,0,0.04)] border border-gray-200 hover:shadow-md transition-all duration-300 relative overflow-hidden flex flex-col h-full">
              <div className="flex items-center justify-between mb-4 relative z-10">
                <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                  <Database className="w-4 h-4 text-purple-600" />
                  Master Data
                </h3>
                <button
                  onClick={() => setShowMasterDataModal(true)}
                  className="px-3 py-1.5 text-[10px] sm:text-xs font-bold text-white bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg shadow-[0_2px_10px_rgba(59,130,246,0.3)] hover:shadow-[0_4px_15px_rgba(59,130,246,0.4)] hover:from-blue-600 hover:to-blue-700 transition-all duration-300 flex items-center gap-1 group"
                >
                  View all <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
              <div className="space-y-2 flex-1 flex flex-col justify-center">
                {masterData.map((item, index) => (
                  <MasterCard key={index} {...item} />
                ))}
              </div>
            </div>

            {/* Today's Summary */}
            <div className="lg:col-span-1 bg-white rounded-3xl p-4 text-gray-900 border border-gray-200 hover:shadow-md transition-all duration-300 shadow-[0_4px_24px_rgba(0,0,0,0.04)] relative overflow-hidden flex flex-col h-full">
              <div className="absolute top-0 right-0 p-4 opacity-10 text-purple-600 pointer-events-none">
                <TrendingUp className="w-24 h-24" />
              </div>
              <div className="relative z-10 flex flex-col h-full">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-gray-500 font-medium text-xs flex items-center gap-1.5 mb-1">
                      <ClipboardList className="w-3.5 h-3.5 text-purple-600" /> Today's Summary
                    </h3>
                    <p className="text-xl font-semibold tracking-tight text-gray-800">{formatToCr(dashboardData?.summary?.todayPerformance)}</p>
                    <p className="text-gray-400 text-[10px] mt-0.5 font-medium">Total Orders Value</p>
                  </div>
                </div>

                <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-100 flex-1 flex flex-col justify-between">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 font-medium">Total Orders</span>
                    <span className="text-sm font-semibold bg-white text-gray-800 border border-gray-200 px-2 py-0.5 rounded-md shadow-sm">{dashboardData?.summary?.totalOrders || 0}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 font-medium">Completed</span>
                    <span className="text-sm font-semibold bg-white text-gray-800 border border-gray-200 px-2 py-0.5 rounded-md shadow-sm">{dashboardData?.summary?.completed || 0}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 font-medium">Pending</span>
                    <span className="text-sm font-semibold bg-white text-gray-800 border border-gray-200 px-2 py-0.5 rounded-md shadow-sm">{dashboardData?.summary?.pending || 42}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600 font-medium">Cancelled</span>
                    <span className="text-sm font-semibold bg-white text-gray-800 border border-gray-200 px-2 py-0.5 rounded-md shadow-sm">{dashboardData?.summary?.cancelled || 8}</span>
                  </div>
                  <div className="pt-2 mt-2 border-t border-gray-100">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-sm text-gray-600 font-medium">Efficiency</span>
                      <span className="text-sm font-semibold text-gray-800">{dashboardData?.summary?.efficiency || "0%"}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                      <div className="bg-blue-600 h-1.5 rounded-full relative" style={{ width: dashboardData?.summary?.efficiency || "0%" }}>
                        <div className="absolute top-0 right-0 bottom-0 left-0 bg-gradient-to-r from-transparent to-white/30 animate-pulse"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* LEFT PANEL */}
          <div className="lg:col-span-8 space-y-4">

            {/* Order Statistics (Full Width Row) */}
            <div>
              <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-1.5 mb-3">
                <ShoppingCart className="w-4 h-4 text-blue-500" />
                Order Statistics
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {orderData.map((order, index) => (
                  <StatCard key={index} {...order} />
                ))}
              </div>
            </div>

            {/* User Statistics (Full Width Row) */}
            <div>
              <h2 className="text-sm font-semibold text-gray-800 flex items-center gap-1.5 mb-3">
                <Users className="w-4 h-4 text-blue-500" />
                User Statistics
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {userData.map((user, index) => (
                  <UserCard key={index} {...user} />
                ))}
              </div>
            </div>

            {/* Bottom Row: Monthly Overview & Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              
              {/* Monthly Overview (Moved from right panel) */}
              <div className="bg-white p-4 rounded-3xl shadow-[0_4px_24px_rgba(0,0,0,0.04)] border border-gray-200 hover:shadow-md transition-all duration-300 relative overflow-hidden flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-gray-800">Monthly Overview</h3>
                  <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">This Month</span>
                </div>
                <div className="h-[320px] w-full flex-1">
                  <Chart type="bar" data={monthlyChartData} options={monthlyChartOptions} />
                </div>
              </div>

              {/* Recent Activity */}
              <div className="bg-white p-4 rounded-3xl shadow-[0_4px_24px_rgba(0,0,0,0.04)] border border-gray-200 hover:shadow-md transition-all duration-300 relative overflow-hidden flex flex-col">
                <div className="flex items-center justify-between mb-4 relative z-10">
                  <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-blue-500" />
                    Recent Activity
                  </h3>
                  <button
                    onClick={() => setShowActivityModal(true)}
                    className="px-3 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg shadow-[0_2px_10px_rgba(59,130,246,0.3)] hover:shadow-[0_4px_15px_rgba(59,130,246,0.4)] hover:from-blue-600 hover:to-blue-700 transition-all duration-300 flex items-center gap-1 group"
                  >
                    View all <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
                <div className="pl-2 flex-1 overflow-y-auto pr-2" style={{ maxHeight: "320px" }}>
                  {recentActivities.map((activity) => (
                    <ActivityItem key={activity.id} {...activity} />
                  ))}
                </div>
              </div>

            </div>

          </div>

          {/* RIGHT PANEL */}
          <div className="lg:col-span-4 space-y-5">



            {/* Value Distribution */}
            <div className="bg-white p-4 rounded-3xl shadow-[0_4px_24px_rgba(0,0,0,0.04)] border border-gray-200 hover:shadow-md transition-all duration-300 relative overflow-hidden">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-sm font-semibold text-gray-800">Value Distribution</h3>
              </div>
              <div className="flex flex-col items-center justify-center">
                <div className="relative h-48 w-48 mb-6">
                  <Doughnut data={doughnutData} options={doughnutOptions} />
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-xs font-semibold text-gray-400 mb-0.5">Total Value</span>
                    <span className="text-base font-semibold text-gray-800">{formatToCr(dashboardData?.orders?.total?.value)}</span>
                  </div>
                </div>
                <div className="w-full space-y-3">
                  {chartLabels.map((label, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: doughnutData.datasets[0].backgroundColor[index] }} />
                        <span className="text-sm font-medium text-gray-600">{label}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm font-medium text-gray-400">{Number(chartValues[index]).toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Performance Overview */}
            <div className="bg-white p-4 rounded-3xl shadow-[0_4px_24px_rgba(0,0,0,0.04)] border border-gray-200 hover:shadow-md transition-all duration-300 relative overflow-hidden">
              <h3 className="text-sm font-semibold text-gray-800 mb-12">Performance Overview</h3>
              <div className="flex justify-center">
                <GaugeMeter value={dashboardData?.summary?.efficiency || "0%"} />
              </div>
            </div>





          </div>
        </div>
      </main>


      {showFilterModal && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-gray-900/30 backdrop-blur-sm"
            onClick={() => setShowFilterModal(false)}
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="w-full max-w-md bg-white h-full shadow-2xl relative z-10 flex flex-col"
          >
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <Filter className="w-4 h-4 text-blue-600" />
                Filter Dashboard
              </h2>
              <button
                onClick={() => setShowFilterModal(false)}
                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-full transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-2">Quick Date Filters</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: "today", label: "Today" },
                    { value: "week", label: "This Week" },
                    { value: "month", label: "This Month" },
                    { value: "lastMonth", label: "Last Month" },
                    { value: "year", label: "This Year" },
                  ].map((preset) => (
                    <button
                      key={preset.value}
                      onClick={() => applyDatePreset(preset.value)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all ${filters.datePreset === preset.value
                        ? "bg-blue-50 text-blue-700 border-blue-200 shadow-sm"
                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50 hover:border-gray-300"
                        }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-900 mb-2">Custom Date Range</label>
                <div className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-medium text-gray-500 mb-1">From Date</label>
                    <div className="relative">
                      <Calendar className="absolute left-2.5 top-1/2 transform -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                      <input
                        type="date"
                        value={filters.dateFrom}
                        onChange={(e) => setFilters((prev) => ({ ...prev, dateFrom: e.target.value, datePreset: "" }))}
                        className="w-full pl-8 pr-3 py-1.5 text-xs font-medium border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all shadow-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-gray-500 mb-1">To Date</label>
                    <div className="relative">
                      <Calendar className="absolute left-2.5 top-1/2 transform -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                      <input
                        type="date"
                        value={filters.dateTo}
                        onChange={(e) => setFilters((prev) => ({ ...prev, dateTo: e.target.value, datePreset: "" }))}
                        min={filters.dateFrom}
                        className="w-full pl-8 pr-3 py-1.5 text-xs font-medium border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all shadow-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-900 mb-2">Order Type</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: "all", label: "All Orders" },
                    { value: "single-po", label: "Single PO" },
                    { value: "scatter-po", label: "Scattered PO" },
                    { value: "rc-po", label: "RC PO" },
                  ].map((type) => (
                    <button
                      key={type.value}
                      onClick={() => setFilters((prev) => ({ ...prev, orderType: type.value }))}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all ${filters.orderType === type.value
                        ? "bg-blue-50 text-blue-700 border-blue-200 shadow-sm"
                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50 hover:border-gray-300"
                        }`}
                    >
                      {type.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-gray-100 bg-gray-50 flex gap-2">
              <button
                onClick={resetFilters}
                className="flex-1 px-3 py-2 text-xs font-bold text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all shadow-sm"
              >
                Reset
              </button>
              <button
                onClick={() => {
                  setShowFilterModal(false);
                  setAppliedFilters(filters);
                }}
                className="flex-1 px-3 py-2 text-xs font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-all shadow-sm shadow-blue-500/20"
              >
                Apply Filters
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {showActivityModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm"
            onClick={() => setShowActivityModal(false)}
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl relative z-10 flex flex-col max-h-[85vh] overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-blue-50 to-white">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-600" />
                All Recent Activities
              </h2>
              <button
                onClick={() => setShowActivityModal(false)}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-white rounded-full transition-all shadow-sm"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {recentActivities.length > 0 ? recentActivities.map((activity) => (
                <div key={activity.id} className="p-4 bg-gray-50 rounded-xl border border-gray-100 hover:bg-blue-50/50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{activity.action}</p>
                      <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5" /> {activity.user}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-blue-600 bg-blue-100/50 px-2.5 py-1 rounded-full">{activity.time}</span>
                  </div>
                </div>
              )) : (
                <p className="text-center text-gray-500 py-8">No recent activities found.</p>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* Low Stock Modal */}
      {showLowStockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm"
            onClick={() => setShowLowStockModal(false)}
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl relative z-10 flex flex-col max-h-[85vh] overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-200">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Boxes className="w-5 h-5 text-amber-600" />
                Low Stock — Compilation
                <span className="ml-2 text-xs font-semibold text-amber-700 border-2 pb-1 border-amber-600 px-2 py-0.5 rounded-full">
                  {lowStockItems.length} items
                </span>
              </h2>
              <button
                onClick={() => setShowLowStockModal(false)}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-white rounded-full transition-all shadow-sm"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto">
              {lowStockLoading ? (
                <div className="flex items-center justify-center py-16">
                  <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
                </div>
              ) : lowStockItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                  <Boxes className="w-12 h-12 mb-3 text-gray-200" />
                  <p className="font-medium">No short-stock items found</p>
                </div>
              ) : (
                <table className="w-full text-left">
                  <thead className="sticky top-0 bg-gray-50 border-b border-gray-200 z-10">
                    <tr>
                      <th className="px-4 py-3 text-[11px] font-bold text-gray-600 uppercase tracking-wider w-12">#</th>
                      <th className="px-4 py-3 text-[11px] font-bold text-gray-600 uppercase tracking-wider">SKU Code</th>
                      <th className="px-4 py-3 text-[11px] font-bold text-gray-600 uppercase tracking-wider">Item Name</th>
                      <th className="px-4 py-3 text-[11px] font-bold text-gray-600 uppercase tracking-wider">Description</th>
                      <th className="px-4 py-3 text-[11px] font-bold text-red-600 uppercase tracking-wider text-right">Short Stk.</th>
                      <th className="px-4 py-3 text-[11px] font-bold text-gray-600 uppercase tracking-wider">Stk. Uom</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {lowStockItems.map((item, idx) => {
                      const itemId = item.itemId || item;
                      const skuCode = itemId?.SKU_Code || item?.SKU_Code || "—";
                      const itemName = itemId?.Item_Name || item?.Item_Name || itemId?.itemName || "—";
                      const description = itemId?.Description || item?.Description || itemId?.description || "—";
                      const shortStock = Math.abs(item.availableQty ?? item.shortStock ?? 0);
                      const stkUom = itemId?.conversionUom || itemId?.uom || item?.uom || "—";
                      return (
                        <tr key={item._id || idx} className="hover:bg-amber-50/40 transition-colors">
                          <td className="px-4 py-2.5 text-xs text-gray-400 font-medium">{idx + 1}</td>
                          <td className="px-4 py-2.5">
                            <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">{skuCode}</span>
                          </td>
                          <td className="px-4 py-2.5 text-xs font-semibold text-gray-800 max-w-[160px]">
                            <p className="truncate" title={itemName}>{itemName}</p>
                          </td>
                          <td className="px-4 py-2.5 text-xs text-gray-500 max-w-[180px]">
                            <p className="truncate" title={description}>{description}</p>
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded">
                              {shortStock.toFixed ? shortStock.toFixed(2) : shortStock}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-xs text-gray-600 font-medium">{stkUom}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {showMasterDataModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm"
            onClick={() => setShowMasterDataModal(false)}
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl relative z-10 flex flex-col max-h-[85vh] overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-blue-50 to-white">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Database className="w-5 h-5 text-blue-600" />
                All Master Data
              </h2>
              <button
                onClick={() => setShowMasterDataModal(false)}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-white rounded-full transition-all shadow-sm"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {[
                  { name: "Raw Material (RM)", icon: <Package className="w-6 h-6 text-purple-600" />, color: "bg-purple-100 text-purple-600", route: "/rm-master", allowedRoles: ["admin"] },
                  { name: "Semi-Finished Goods", icon: <Factory className="w-6 h-6 text-blue-600" />, color: "bg-blue-100 text-blue-600", route: "/sfg-master", allowedRoles: ["admin"] },
                  { name: "Finished Goods (FG)", icon: <CheckCircle className="w-6 h-6 text-emerald-600" />, color: "bg-emerald-100 text-emerald-600", route: "/fg-master", allowedRoles: ["admin"] },
                  { name: "User Master", icon: <Users className="w-6 h-6 text-red-500" />, color: "bg-red-100 text-red-500", route: "/user-master", allowedRoles: ["admin"] },
                  { name: "Vendor Master", icon: <UserCheck className="w-6 h-6 text-orange-500" />, color: "bg-orange-100 text-orange-500", route: "/vendor-master", allowedRoles: ["admin", "manager"] },
                  { name: "Location Master", icon: <Layers className="w-6 h-6 text-teal-600" />, color: "bg-teal-100 text-teal-600", route: "/location-master", allowedRoles: ["admin"] },
                  { name: "UOM Master", icon: <TrendingUp className="w-6 h-6 text-indigo-500" />, color: "bg-indigo-100 text-indigo-500", route: "/uom-master", allowedRoles: ["admin"] },
                  { name: "Machine Master", icon: <Settings className="w-6 h-6 text-gray-600" />, color: "bg-gray-200 text-gray-600", route: "/machine-master", allowedRoles: ["admin"] },
                ].map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setShowMasterDataModal(false);
                      openDetailRoute(item.route, item.allowedRoles);
                    }}
                    className="flex flex-col items-center justify-center p-4 bg-gray-50 rounded-xl border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all hover:shadow-md group"
                  >
                    <div className={`p-3 rounded-full mb-3 ${item.color} group-hover:scale-110 transition-transform`}>
                      {item.icon}
                    </div>
                    <span className="text-sm font-semibold text-gray-700 group-hover:text-blue-700 text-center">{item.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
