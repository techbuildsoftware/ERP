import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import Login from "./components/Auth/Login";
import ForgotPassword from "./components/Auth/ForgotPassword";
import ResetPassword from "./components/Auth/ResetPassword";
import Dashboard from "./components/Dashboard/Dashboard";
import PrivateRoute from "./components/PrivateRoute";
import Layout from "./components/Layout/Layout";
import RMMaster from "./components/RM/RMMaster";
import UOMMaster from "./components/UOM/UOMMaster";
import SFGMaster from "./components/SFG/SFGMaster";
import FGMaster from "./components/FG/FGMaster";
import VendorMaster from "./components/Vendor/VendorMaster";
import CustomerMaster from "./components/Customer/CustomerMaster";
import StockRegister from "./components/Stock/StockRegister";
import StockReconciliation from "./components/Stock/StockReconciliation";
import LocationMaster from "./components/Location/LocationMaster";
import PurchaseOrder from "./components/PurchaseOrder/PurchaseOrder";
import CustomerOrder from "./components/CustomerOrder/CustomerOrder";
import POPendencyReport from "./components/CustomerOrder/POPendencyReport";
import AddRMModal from "./components/RM/AddRMModal";
import ProductionPlanning from "./components/ProductionPlanning/ProductionPlanning";
import Users from "./components/Users/Users";
import JobOrder from "./components/JobOrder/JobOrder";
import JobWorkRegister from "./components/JobOrder/JobWorkRegister";
import JobWorkMaterialIssueRegister from "./components/JobOrder/JobWorkMaterialIssueRegister";
import JobWorkMaterialReceiptRegister from "./components/JobOrder/JobWorkMaterialReceiptRegister";
import JobWorkerStockRegister from "./components/JobOrder/JobWorkerStockRegister";
import MaterialInward from "./components/MaterialInward/MaterialInward";
import MaterialIssue from "./components/MaterialIssue/MaterialIssue";
import MaterialIssueDetail from "./components/MaterialIssue/MaterialIssueDetail";
import ProductionList from "./components/ProductionList/ProductionList";
import ProductionDetails from "./components/ProductionList/ProductionDetails";
import MaterialIssuedList from "./components/MaterialIssue/MaterialIssuedList";
import PurchaseOrderApproval from "./components/PurchaseOrder/PurchaseOrderApproval";
import PurchaseOrderManagement from "./components/PurchaseOrder/PurchaseOrderManagement";
import PurchaseOrderPendencyReport from "./components/PurchaseOrder/POPendencyReport";
import VerticalMaster from "./components/Vertical/VerticalMaster";
import IQC from "./components/IQC/IQC";
import VendorItemInventory from "./components/JobOrder/VendorItemInventory";
import DispatchOrder from "./components/DispatchOrder/DispatchOrder";
import SFGInventory from "./components/SFGInventory/SFGInventory";
import ProductionInward from "./components/ProductionInward/ProductionInward";
import ConsumableIndent from "./components/ConsumableIndent/ConsumableIndent";
import { getAllowedRoles } from "./utils/rolePermissions";

const routes = [
  {
    path: "/dashboard",
    element: <Dashboard />,
    allowedRoles: ["admin", "sales executive", "viewer"],
    title: "Dashboard",
  },
  {
    group: "Master Data",
    routes: [
      {
        path: "/user-master",
        element: <Users />,
        allowedRoles: ["admin"],
        title: "User Master",
      },
      {
        path: "/rm-master",
        element: <RMMaster />,
        allowedRoles: ["admin"],
        title: "Raw Material Master",
      },
      {
        path: "/add-rm",
        element: <AddRMModal />,
        allowedRoles: ["admin"],
        title: "Add Raw Material",
      },
      {
        path: "/uom-master",
        element: <UOMMaster />,
        allowedRoles: ["admin"],
        title: "Unit of Measure Master",
      },
      {
        path: "/sfg-master",
        element: <SFGMaster />,
        allowedRoles: ["admin"],
        title: "Semi-Finished Goods Master",
      },
      {
        path: "/fg-master",
        element: <FGMaster />,
        allowedRoles: ["admin"],
        title: "Finished Goods Master",
      },
      {
        path: "/vendor-master",
        element: <VendorMaster />,
        allowedRoles: ["admin", "manager"],
        title: "Vendor Master",
      },
      {
        path: "/customer-master",
        element: <CustomerMaster />,
        allowedRoles: ["admin", "manager"],
        title: "Customer Master",
      },
      {
        path: "/vertical-master",
        element: <VerticalMaster />,
        allowedRoles: ["admin"],
        title: "Vertical Master",
      },
      {
        path: "/location-master",
        element: <LocationMaster />,
        allowedRoles: ["admin"],
        title: "Location Master",
      },
    ],
  },
  {
    group: "Transactions",
    routes: [
      {
        path: "/stock-register",
        element: <StockRegister />,
        allowedRoles: ["admin", "manager", "viewer"],
        title: "Stock Register",
      },
      {
        path: "/stock-reconciliation",
        element: <StockReconciliation />,
        allowedRoles: ["admin", "manager"],
        title: "Stock Reconciliation",
      },
      {
        path: "/sfg-inventory",
        element: <SFGInventory />,
        allowedRoles: ["admin", "manager", "viewer"],
        title: "SFG Inventory",
      },
      {
        path: "/customer-order",
        element: <CustomerOrder />,
        allowedRoles: ["admin", "manager"],
        title: "Customer Order",
      },
      {
        path: "/purchase-order",
        element: <PurchaseOrder />,
        allowedRoles: ["admin", "manager"],
        title: "Purchase Order",
      },
      {
        path: "/po-pendency-report",
        element: <POPendencyReport />,
        allowedRoles: ["admin", "manager"],
        title: "PO Pendency Report",
      },
      {
        path: "/purchase-order-approval",
        element: <PurchaseOrderApproval />,
        allowedRoles: ["admin", "manager"],
        title: "Purchase Order Approval",
      },
      {
        path: "/purchase-order-management",
        element: <PurchaseOrderManagement />,
        allowedRoles: ["admin", "manager"],
        title: "Purchase Order Management",
      },
      {
        path: "/purchase-order-pendency-report",
        element: <PurchaseOrderPendencyReport />,
        allowedRoles: ["admin", "manager"],
        title: "PO Pendency Report",
      },
      {
        path: "/job-order",
        element: <JobOrder />,
        allowedRoles: ["admin", "manager"],
        title: "Job Order",
      },
      {
        path: "/material-inward",
        element: <MaterialInward />,
        allowedRoles: ["admin", "manager"],
        title: "Material Inward",
      },
      {
        path: "/production-inward",
        element: <ProductionInward />,
        allowedRoles: ["admin", "manager"],
        title: "Production Inward",
      },
      {
        path: "/iqc",
        element: <IQC />,
        allowedRoles: ["admin", "manager"],
        title: "IQC",
      },
      {
        path: "/material-issue",
        element: <MaterialIssue />,
        allowedRoles: ["admin", "manager"],
        title: "Material Issue",
      },
      {
        path: "/material-issue-list",
        element: <MaterialIssuedList />,
        allowedRoles: ["admin", "manager"],
        title: "Material Issue",
      },
      {
        path: "/production-list",
        element: <ProductionList />,
        allowedRoles: ["admin", "manager"],
        title: "Production List",
      },
      {
        path: "/production-details/:productionPlanId",
        element: <ProductionDetails />,
        allowedRoles: ["admin", "manager"],
        title: "Production Details",
      },
      {
        path: "/material-issue/:prodId/:id",
        element: <MaterialIssueDetail />,
        allowedRoles: ["admin", "manager"],
        title: "Material Issue",
      },
      {
        path: "/job-work-register",
        element: <JobWorkRegister />,
        allowedRoles: ["admin", "manager"],
        title: "Job Work Register",
      },
      {
        path: "/job-work-material-issue-register",
        element: <JobWorkMaterialIssueRegister />,
        allowedRoles: ["admin", "manager"],
        title: "Job Work Material Issue Register",
      },
      {
        path: "/job-work-material-receipt-register",
        element: <JobWorkMaterialReceiptRegister />,
        allowedRoles: ["admin", "manager"],
        title: "Job Work Material Receipt Register",
      },
      {
        path: "/job-worker-stock-register",
        element: <JobWorkerStockRegister />,
        allowedRoles: ["admin", "manager"],
        title: "Job Worker Stock Register",
      },
      {
        path: "/vendor-item-inventory",
        element: <VendorItemInventory />,
        allowedRoles: ["admin", "manager"],
        title: "Vendor Item Inventory",
      },
      {
        path: "/production-planning/:poId/:itemId",
        element: <ProductionPlanning />,
        allowedRoles: ["admin", "manager"],
        title: "Production Planning",
      },
      {
        path: "/dispatch-order",
        element: <DispatchOrder />,
        allowedRoles: ["admin", "manager"],
        title: "Dispatch Order",
      },
      {
        path: "/consumable-indent",
        element: <ConsumableIndent />,
        allowedRoles: ["admin", "manager"],
        title: "Consumable Indent",
      },
    ],
  },
];

function App() {
  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />

        {/* Protected Routes */}
        {routes.map((route, index) => {
          if (route.group) {
            // Handle grouped routes
            return route.routes.map((subRoute, subIndex) => (
              <Route
                key={`${index}-${subIndex}`}
                path={subRoute.path}
                element={
                  <PrivateRoute allowedRoles={getAllowedRoles(subRoute.path)}>
                    <Layout>{subRoute.element}</Layout>
                  </PrivateRoute>
                }
              />
            ));
          }
          // Handle standalone routes
          return (
            <Route
              key={index}
              path={route.path}
              element={
                <PrivateRoute allowedRoles={getAllowedRoles(route.path)}>
                  <Layout>{route.element}</Layout>
                </PrivateRoute>
              }
            />
          );
        })}

        {/* Fallback Route */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
