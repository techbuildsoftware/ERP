import React, { useEffect, useState, useMemo, useCallback } from "react";
import {
  FaUsers,
  FaListAlt,
  FaWarehouse,
  FaChevronDown,
  FaSignOutAlt,
  FaEdit,
} from "react-icons/fa";
import { RiFolderReceivedFill } from "react-icons/ri";
import { useLocation, useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import { RiDashboardHorizontalFill } from "react-icons/ri";
import { MdInventory } from "react-icons/md";
import { BiSolidPurchaseTag } from "react-icons/bi";
import {
  FaTruckArrowRight,
  FaCartFlatbed,
  FaLocationDot,
  FaBuildingUser,
} from "react-icons/fa6";
import { IoMdListBox } from "react-icons/io";
import { GrTasks } from "react-icons/gr";
import {
  Anvil,
  BriefcaseBusiness,
  CircleCheckBig,
  Factory,
  ListTree,
  PackageCheck,
  ShoppingBag,
} from "lucide-react";
import {
  HiOutlineChevronDoubleRight,
  HiOutlineChevronDoubleLeft,
} from "react-icons/hi";
import { motion, AnimatePresence } from "framer-motion";
import logo from "../../assets/horLogoTp.png";
import { canAccessRoute } from "../../utils/rolePermissions";

const Sidebar = ({ isOpen, isCollapsed, toggleSidebar, isMobile }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeRoute, setActiveRoute] = useState("");
  const [openMenus, setOpenMenus] = useState({});
  const [role, setRole] = useState(localStorage.getItem("role"));
  const [timeLeft, setTimeLeft] = useState(null);
  const [tooltipContent, setTooltipContent] = useState({
    label: "",
    show: false,
    x: 0,
    y: 0,
  });

  // Update role on storage change
  useEffect(() => {
    const updateUserData = () => {
      setRole(localStorage.getItem("role"));
    };
    updateUserData();
    window.addEventListener("storage", updateUserData);
    return () => window.removeEventListener("storage", updateUserData);
  }, []);

  // Handle route changes
  useEffect(() => {
    const currentPath = location.pathname;
    setActiveRoute(currentPath);

    // Auto-open parent menu if child is active
    menuItems.forEach((item) => {
      if (item.children) {
        const isActiveChild = item.children.some(
          (child) => child.route === currentPath,
        );
        if (isActiveChild) {
          setOpenMenus((prev) => ({ ...prev, [item.tMenuName]: true }));
        }
      }
    });
  }, [location.pathname]);

  // Toggle menu
  const toggleMenu = useCallback((menu) => {
    setOpenMenus((prev) => ({
      ...prev,
      [menu]: !prev[menu],
    }));
  }, []);

  // Navigation handler
  const handleNavigate = useCallback(
    (route) => {
      setActiveRoute(route);
      navigate(route);
      if (isMobile) {
        toggleSidebar();
      }
    },
    [isMobile, navigate, toggleSidebar],
  );

  // Logout handler
  const handleLogout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("assignedMachine");
    localStorage.removeItem("user");
    localStorage.removeItem("userId");
    localStorage.removeItem("username");
    navigate("/login");
  }, [navigate]);

  // Session timer
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const decodedToken = jwtDecode(token);
      if (!decodedToken.exp) {
        navigate("/login");
        return;
      }

      const expirationTime = decodedToken.exp * 1000;
      const updateTimer = () => {
        const remainingTime = expirationTime - Date.now();
        if (remainingTime <= 0) {
          handleLogout();
        } else {
          setTimeLeft(Math.floor(remainingTime / 1000));
        }
      };

      updateTimer();
      const intervalId = setInterval(updateTimer, 1000);
      return () => clearInterval(intervalId);
    } catch (error) {
      console.error("Token decoding error:", error);
      navigate("/login");
    }
  }, [navigate, handleLogout]);

  const formatTime = (seconds) => {
    if (seconds === null || seconds <= 0) return "00:00";
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}`;
  };

  // Tooltip handlers
  const showTooltip = useCallback(
    (e, label) => {
      if (isCollapsed) {
        const rect = e.currentTarget.getBoundingClientRect();
        setTooltipContent({
          label,
          show: true,
          x: rect.right + 8,
          y: rect.top + rect.height / 2 - 10,
        });
      }
    },
    [isCollapsed],
  );

  const hideTooltip = useCallback(() => {
    setTooltipContent((prev) => ({ ...prev, show: false }));
  }, []);

  // Icon gradient generator
  const getIconGradient = (isActive = false, index = 0) => {
    const gradients = [
      "from-blue-500 to-cyan-400",
      "from-purple-500 to-pink-400",
      "from-orange-500 to-yellow-400",
      "from-emerald-500 to-teal-400",
      "from-violet-500 to-purple-400",
      "from-rose-500 to-pink-400",
    ];

    const gradientClass = gradients[index % gradients.length];

    if (isActive) {
      return `bg-gradient-to-br ${gradientClass} text-white`;
    }

    return "bg-white/10 text-slate-200";
  };

  // Menu background gradient
  const getMenuBackground = (isActive = false) => {
    if (isActive) {
      return "bg-white/10 border-l-2 !border-l-sky-400";
    }
    return "hover:bg-white/5";
  };

  // Get menu color index based on label
  const getMenuColorIndex = (label) => {
    const colorMap = {
      Dashboard: 0,
      Inventory: 1,
      "Customer Order": 2,
      Purchase: 3,
      Production: 4,
      Master: 5,
    };
    return colorMap[label] || 0;
  };

  // Memoized menu items based on role
  const menuItems = useMemo(() => {
    const baseItems = [
        {
          route: "/dashboard",
          icon: <RiDashboardHorizontalFill size={15} />,
          label: "Dashboard",
          exact: true,
        },
        {
          icon: <MdInventory size={15} />,
          label: "Inventory",
          tMenuName: "inventory",
          children: [
            {
              route: "/stock-register",
              icon: <MdInventory size={13} />,
              label: "Stock Register",
            },
            {
              route: "/stock-reconciliation",
              icon: <FaEdit size={13} />,
              label: "Stock Recon.",
            },
            {
              route: "/material-inward",
              icon: <RiFolderReceivedFill size={13} />,
              label: "Material Inward",
            },
            {
              route: "/material-issue",
              icon: <Anvil size={13} />,
              label: "Material Issue",
            },
            {
              route: "/material-issue-list",
              icon: <ListTree size={13} />,
              label: "Mat. Issued History",
            },
            {
              route: "/iqc",
              icon: <PackageCheck size={13} />,
              label: "IQC",
            },
            {
              route: "/job-worker-stock-register",
              icon: <FaWarehouse size={13} />,
              label: "Job Work Stock",
            },
            {
              route: "/vendor-item-inventory",
              icon: <FaWarehouse size={13} />,
              label: "Vendor Excess",
            },
            {
              route: "/consumable-indent",
              icon: <FaWarehouse size={13} />,
              label: "Consumable Indent",
            },
          ],
        },
        {
          icon: <BiSolidPurchaseTag size={15} />,
          label: "Customer Order",
          tMenuName: "customerorder",
          children: [
            {
              route: "/customer-order",
              icon: <BiSolidPurchaseTag size={13} />,
              label: "CPO Registration",
            },
            {
              route: "/po-pendency-report",
              icon: <GrTasks size={13} />,
              label: "CPO Pendency",
            },
            {
              route: "/production-list",
              icon: <Factory size={13} />,
              label: "Production List",
            },
            {
              route: "/dispatch-order",
              icon: <FaTruckArrowRight size={13} />,
              label: "Dispatch Order",
            },
          ],
        },
        {
          icon: <ShoppingBag size={15} />,
          label: "Purchase",
          tMenuName: "purchaseorder",
          children: [
            {
              route: "/purchase-order",
              icon: <ShoppingBag size={13} />,
              label: "Compilation",
            },
            {
              route: "/purchase-order-approval",
              icon: <CircleCheckBig size={13} />,
              label: "Draft PO",
            },
            {
              route: "/purchase-order-management",
              icon: <CircleCheckBig size={13} />,
              label: "PO Management",
            },
            {
              route: "/purchase-order-pendency-report",
              icon: <CircleCheckBig size={13} />,
              label: "PO Pendency",
            },
          ],
        },
        {
          icon: <Factory size={15} />,
          label: "Production",
          tMenuName: "production",
          children: [
            {
              route: "/job-order",
              icon: <BriefcaseBusiness size={13} />,
              label: "Job Order",
            },
            {
              route: "/job-work-register",
              icon: <FaListAlt size={13} />,
              label: "Job Work Register",
            },
            {
              route: "/job-work-material-receipt-register",
              icon: <FaCartFlatbed size={13} />,
              label: "Job Work Mat. Receipt",
            },
            {
              route: "/production-inward",
              icon: <RiFolderReceivedFill size={13} />,
              label: "Production Inward",
            },
          ],
        },
        {
          icon: <IoMdListBox size={15} />,
          label: "Master",
          tMenuName: "master",
          children: [
            {
              route: "/user-master",
              icon: <FaUsers size={13} />,
              label: "Users",
            },
            {
              route: "/rm-master",
              icon: <FaWarehouse size={13} />,
              label: "RM Master",
            },
            {
              route: "/uom-master",
              icon: <FaWarehouse size={13} />,
              label: "UOM Master",
            },
            {
              route: "/sfg-master",
              icon: <FaWarehouse size={13} />,
              label: "SFG Master",
            },
            {
              route: "/location-master",
              icon: <FaLocationDot size={13} />,
              label: "Location Master",
            },
            {
              route: "/fg-master",
              icon: <FaWarehouse size={13} />,
              label: "FG Master",
            },
            {
              route: "/vendor-master",
              icon: <FaBuildingUser size={13} />,
              label: "Vendor Master",
            },
            {
              route: "/customer-master",
              icon: <FaUsers size={13} />,
              label: "Customer Master",
            },
            {
              route: "/vertical-master",
              icon: <FaBuildingUser size={13} />,
              label: "Vertical Master",
            },
          ],
        },
      ];

    return baseItems
      .map((item) => {
        if (!item.children) {
          return canAccessRoute(role, item.route) ? item : null;
        }

        const children = item.children.filter((child) =>
          canAccessRoute(role, child.route),
        );

        if (!children.length) {
          return null;
        }

        return {
          ...item,
          children,
        };
      })
      .filter(Boolean);
  }, [role]);

  return (
    <>
      {/* Animated Tooltip */}
      <AnimatePresence>
        {tooltipContent.show && isCollapsed && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, x: -5 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed z-50 px-3 py-1.5 text-xs font-medium text-gray-800 bg-white/95 border border-gray-200/50 rounded-lg pointer-events-none"
            style={{
              left: tooltipContent.x,
              top: tooltipContent.y,
            }}
          >
            {tooltipContent.label}
            <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-0 h-0 border-t-[6px] border-b-[6px] border-r-[6px] border-t-transparent border-b-transparent border-r-white/95"></div>
            <div className="absolute -left-[5px] top-1/2 -translate-y-1/2 w-0 h-0 border-t-[7px] border-b-[7px] border-r-[7px] border-t-transparent border-b-transparent border-r-gray-200/50"></div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col h-full bg-gradient-to-b from-[#0b1b4d] via-[#0a2166] to-[#08153c] border-r border-white/10">
        <div
          className={`flex items-center ${isCollapsed ? "justify-center" : "justify-between"} p-3 border-b border-white/10 bg-white`}
        >
          {!isCollapsed && (
            <div className="flex items-center space-x-2">
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="relative"
              >
                <img
                  src={logo}
                  alt="BuildSoftware Logo"
                  className={`h-10 object-contain transition-all duration-300 relative ${isCollapsed ? "w-6" : "w-32"}`}
                />
              </motion.div>
            </div>
          )}

          {!isMobile && (
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={toggleSidebar}
              className={`p-1.5 rounded-lg bg-gradient-to-br from-gray-100 to-gray-50 hover:from-gray-200 hover:to-gray-100 transition-all duration-200 text-gray-500 hover:text-gray-700 border border-gray-200/50`}
              aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              onMouseEnter={(e) =>
                showTooltip(e, isCollapsed ? "Expand" : "Collapse")
              }
              onMouseLeave={hideTooltip}
            >
              {isCollapsed ? (
                <HiOutlineChevronDoubleRight size={13} />
              ) : (
                <HiOutlineChevronDoubleLeft size={13} />
              )}
            </motion.button>
          )}
        </div>

        {/* Navigation Menu with Gradient Effects */}
        <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-1">
          <ul className="space-y-1">
            {menuItems.map((item, index) => {
              const isActive = item.exact
                ? activeRoute === item.route
                : activeRoute.startsWith(item.route || "");
              const hasChildren = item.children && item.children.length > 0;
              const isMenuOpen = openMenus[item.tMenuName];
              const colorIndex = getMenuColorIndex(item.label);

              return (
                <motion.li
                  key={item.route || item.tMenuName}
                  initial={false}
                  animate={{ opacity: 1 }}
                >
                  {hasChildren ? (
                    <>
                      <motion.button
                        whileHover={{ x: 2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => toggleMenu(item.tMenuName)}
                        onMouseEnter={(e) => showTooltip(e, item.label)}
                        onMouseLeave={hideTooltip}
                        className={`
                          w-full flex items-center ${isCollapsed ? "justify-center" : "justify-between"} p-2.5 rounded-lg
                          transition-all duration-200 group relative border border-transparent
                          ${getMenuBackground(isActive || isMenuOpen)}
                          ${
                            isActive || isMenuOpen
                              ? ""
                              : ""
                          }
                        `}
                      >
                        <div className="flex items-center space-x-3">
                          <div className="relative">
                            <span
                              className={`
                              flex items-center justify-center w-5 h-5 p-1 rounded-lg
                              transition-all duration-200 relative z-10 ${getIconGradient(
                                isActive || isMenuOpen,
                                colorIndex,
                              )}
                            `}
                            >
                              {item.icon}
                            </span>
                          </div>
                          {!isCollapsed && (
                            <span className="text-xs font-semibold whitespace-nowrap text-slate-100">
                              {item.label}
                            </span>
                          )}
                        </div>

                        {!isCollapsed && (
                          <motion.span
                            animate={{ rotate: isMenuOpen ? 180 : 0 }}
                            transition={{ duration: 0.2 }}
                            className="text-slate-400"
                          >
                            <FaChevronDown size={10} />
                          </motion.span>
                        )}
                      </motion.button>

                      {/* Animated Submenu */}
                      <AnimatePresence>
                        {!isCollapsed && isMenuOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-1 ml-4 pl-3 border-l border-white/15 space-y-0.5 overflow-hidden"
                          >
                            {item.children.map((child, childIndex) => (
                              <motion.button
                                key={child.route}
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: childIndex * 0.05 }}
                                onClick={() => handleNavigate(child.route)}
                                className={`
                                  w-full flex items-center space-x-2.5 p-2 rounded-lg
                                  transition-all duration-150 text-xs
                                  ${
                                    activeRoute === child.route
                                      ? "bg-sky-400/15 text-sky-300"
                                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                                  }
                                `}
                              >
                                <div className="relative">
                                  <span
                                    className={`
                                    flex items-center justify-center w-5 h-5 p-1 rounded-md
                                    transition-all duration-150 relative z-10 ${getIconGradient(
                                      activeRoute === child.route,
                                      colorIndex,
                                    )}
                                    shadow-xs
                                  `}
                                  >
                                    {child.icon}
                                  </span>
                                </div>
                                <span
                                  className={`font-medium whitespace-nowrap ${
                                    activeRoute === child.route
                                      ? "text-sky-300"
                                      : "text-slate-300"
                                  }`}
                                >
                                  {child.label}
                                </span>
                              </motion.button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </>
                  ) : (
                    <motion.button
                      whileHover={{ x: 2 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleNavigate(item.route)}
                      onMouseEnter={(e) => showTooltip(e, item.label)}
                      onMouseLeave={hideTooltip}
                      className={`
                        w-full flex items-center ${isCollapsed && "justify-center"} space-x-3 p-2.5 rounded-xl
                        transition-all duration-200 group relative border border-transparent
                        ${getMenuBackground(isActive)}
                        ${
                          isActive
                            ? ""
                            : ""
                        }
                      `}
                    >
                      <div className="relative">
                        <span
                          className={`
                          flex items-center justify-center w-5 h-5 p-1 rounded-lg
                          transition-all duration-200 relative z-10 ${getIconGradient(
                            isActive,
                            colorIndex,
                          )}
                        `}
                        >
                          {item.icon}
                        </span>
                      </div>
                      {!isCollapsed && (
                        <span className="text-xs font-semibold whitespace-nowrap text-slate-100">
                          {item.label}
                        </span>
                      )}
                    </motion.button>
                  )}
                </motion.li>
              );
            })}
          </ul>
        </nav>

        {/* Sidebar Footer with Premium Design */}
        <div className="p-3 border-t border-white/10 space-y-2.5">
          {/* Logout Button with Premium Effects */}
          <motion.button
            whileHover={{ scale: 1.02, y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleLogout}
            onMouseEnter={(e) => showTooltip(e, "Logout")}
            onMouseLeave={hideTooltip}
            className={`
              w-full flex items-center justify-center space-x-2 p-2.5
              bg-gradient-to-r from-sky-500 to-blue-600 text-white rounded-xl
              hover:from-sky-400 hover:to-blue-500 
              transition-all duration-200 shadow-md hover:shadow-lg group
              relative overflow-hidden
              ${isCollapsed ? "px-2.5" : "px-3"}
            `}
          >
            <FaSignOutAlt
              size={13}
              className="relative z-10 group-hover:scale-110 transition-transform"
            />
            {!isCollapsed && (
              <span className="text-xs font-semibold relative z-10">
                Logout
              </span>
            )}
          </motion.button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
