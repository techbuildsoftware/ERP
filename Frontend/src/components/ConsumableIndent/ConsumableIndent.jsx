import React, { useState } from "react";
import { useTheme } from "../../context/ThemeContext";
import { toast, ToastContainer } from "react-toastify";
import { FaHistory, FaPlus, FaFileAlt } from "react-icons/fa";
import RedTextBadge from "../Universal/RedTextBadge";
import TabSelector from "../Universal/TabSelector";
import ConsumableIndentForm from "./ConsumableIndentForm";
import ConsumableIndentHistory from "./ConsumableIndentHistory";
import ConsumableIssueSlip from "./ConsumableIssueSlip";

function ConsumableIndent() {
  const { backendUrl } = useTheme();
  const token = localStorage.getItem("token");

  const [activeTab, setActiveTab] = useState("form");
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleIndentCreated = () => {
    setRefreshTrigger((prev) => prev + 1);
    toast.success("Consumable indent created successfully!");
  };

  const handleIssued = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <div className="p-2 min-h-screen bg-gray-50/50">
      {/* Header and Tabs Section in a Single Row */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-4 relative w-full pt-2">
        <div className="sm:absolute left-0">
          <RedTextBadge label="Consumable Indent" />
        </div>
        
        <div className="flex justify-center z-10">
          <TabSelector
            tabs={[
              { id: "form", label: "New Indent" },
              { id: "history", label: "Indent History" },
              { id: "issue", label: "Issue Slip" },
            ]}
            activeTab={activeTab}
            onTabChange={(id) => setActiveTab(id)}
          />
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "form" && (
        <ConsumableIndentForm
          backendUrl={backendUrl}
          token={token}
          onSuccess={handleIndentCreated}
        />
      )}
      {activeTab === "history" && (
        <ConsumableIndentHistory
          backendUrl={backendUrl}
          token={token}
          refreshTrigger={refreshTrigger}
        />
      )}
      {activeTab === "issue" && (
        <ConsumableIssueSlip
          backendUrl={backendUrl}
          token={token}
          onSuccess={handleIssued}
        />
      )}

      <ToastContainer />
    </div>
  );
}

export default ConsumableIndent;
