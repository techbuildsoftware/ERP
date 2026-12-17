import React from "react";
import { useLocation } from "react-router-dom";

class Boundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error("[page error]", error, info?.componentStack);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex items-center justify-center p-10">
        <div className="max-w-md w-full bg-white border border-slate-300 rounded-2xl shadow-sm p-8 text-center">
          <div className="mx-auto h-12 w-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center text-xl font-bold">!</div>
          <h2 className="mt-4 text-lg font-semibold text-slate-800">This page could not be displayed</h2>
          <p className="mt-1 text-sm text-slate-500">The data for this screen is not available right now. You can go back or reload the demo data.</p>
          <div className="mt-6 flex justify-center gap-2">
            <button onClick={() => window.history.back()} className="px-4 py-2 text-sm rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50">Go back</button>
            <button
              onClick={() => {
                try { window.bswDemo?.reset?.(); } catch (e) { /* ignore */ }
                window.location.href = "/dashboard";
              }}
              className="px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700"
            >
              Reset demo &amp; open dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }
}

// keyed by route so navigating away clears the error
const ErrorBoundary = ({ children }) => {
  const location = useLocation();
  return <Boundary key={location.pathname}>{children}</Boundary>;
};

export default ErrorBoundary;
