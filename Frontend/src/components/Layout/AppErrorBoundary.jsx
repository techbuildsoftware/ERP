import React from "react";

// Last line of defence: never show a blank white screen.
export default class AppErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error("[app error]", error, info?.componentStack);
  }
  render() {
    if (!this.state.error) return this.props.children;
    const reset = () => {
      try {
        window.bswDemo?.reset?.();
      } catch (e) {
        /* ignore */
      }
      window.location.href = "/dashboard";
    };
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f1f5f9", fontFamily: "Inter, system-ui, sans-serif" }}>
        <div style={{ maxWidth: 420, width: "100%", background: "#fff", border: "1px solid #cbd5e1", borderRadius: 16, padding: 32, textAlign: "center", boxShadow: "0 10px 30px -10px rgba(15,23,42,.2)" }}>
          <h2 style={{ margin: 0, fontSize: 18, color: "#0f172a" }}>Something went wrong</h2>
          <p style={{ color: "#64748b", fontSize: 14, margin: "8px 0 20px" }}>This screen could not be displayed. Reset the demo data and continue.</p>
          <button onClick={reset} style={{ background: "#1457f5", color: "#fff", border: 0, borderRadius: 10, padding: "10px 18px", fontSize: 14, cursor: "pointer" }}>
            Reset demo &amp; open dashboard
          </button>
        </div>
      </div>
    );
  }
}
