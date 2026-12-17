import ErrorBoundary from "./ErrorBoundary";
import React, { useEffect, useState, useCallback, useRef } from "react";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";

const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const resizeTimeout = useRef(null);

  // Handle responsive behavior
  const handleResize = useCallback(() => {
    const mobile = window.innerWidth < 768;
    const tablet = window.innerWidth < 1024;

    setIsMobile(mobile);

    if (mobile) {
      setSidebarOpen(false);
      setIsCollapsed(false);
    } else if (tablet) {
      setSidebarOpen(true);
      setIsCollapsed(true);
    } else {
      setSidebarOpen(true);
      setIsCollapsed(false);
    }
  }, []);

  useEffect(() => {
    handleResize();

    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener("scroll", handleScroll);

    const debouncedHandleResize = () => {
      if (resizeTimeout.current) clearTimeout(resizeTimeout.current);
      resizeTimeout.current = setTimeout(handleResize, 150);
    };

    window.addEventListener("resize", debouncedHandleResize);
    return () => {
      window.removeEventListener("resize", debouncedHandleResize);
      window.removeEventListener("scroll", handleScroll);
      if (resizeTimeout.current) clearTimeout(resizeTimeout.current);
    };
  }, [handleResize]);

  const toggleSidebar = useCallback(() => {
    if (isMobile) {
      setSidebarOpen((prev) => !prev);
    } else {
      setIsCollapsed((prev) => !prev);
    }
  }, [isMobile]);

  const sidebarWidth = isCollapsed ? "w-16" : "w-56";

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Glass Sidebar */}
      <div
        className={`
          fixed inset-y-0 left-0 z-50
          transform transition-all duration-300 ease-out
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          ${sidebarWidth}
        `}
      >
        <Sidebar
          isOpen={sidebarOpen}
          isCollapsed={isCollapsed}
          toggleSidebar={toggleSidebar}
          isMobile={isMobile}
        />
      </div>

      {/* Mobile backdrop with blur */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-gray-900/60 backdrop-blur-sm transition-all duration-300"
          onClick={toggleSidebar}
        />
      )}

      {/* Main Content Area */}
      <div
        className={`
          flex-1 flex flex-col min-h-screen min-w-0
          transition-all duration-300 ease-out
          ${!isMobile && sidebarOpen && !isCollapsed ? "ml-56" : ""}
          ${!isMobile && sidebarOpen && isCollapsed ? "ml-16" : ""}
        `}
      >
        {/* Glass Navbar */}
        <div
          className={`
          sticky top-0 z-40 transition-all duration-300
          ${
            isScrolled
              ? "bg-white shadow-md border-b border-slate-200"
              : "bg-white border-b border-slate-200"
          }
        `}
        >
          <Navbar
            toggleSidebar={toggleSidebar}
            sidebarOpen={sidebarOpen}
            isCollapsed={isCollapsed}
            isScrolled={isScrolled}
          />
        </div>

        {/* Main Content */}
        <main className="flex-1 w-full max-w-full overflow-x-hidden"><ErrorBoundary>{children}</ErrorBoundary></main>

        {/* Premium Footer */}
        <footer className="text-slate-500 py-2 px-3 text-center sm:text-right mt-auto">
          <p className="text-xs">
            © 2026 <span className="font-semibold text-blue-700">BuildSoftware</span> · Custom Software. Built for You.
          </p>
        </footer>
      </div>
    </div>
  );
};

export default Layout;
