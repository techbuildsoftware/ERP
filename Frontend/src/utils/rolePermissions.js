const ALL_ACTIONS = ["view", "edit", "download", "delete", "generate_issue_slip", "issue_sfg"];

export const ROLE_LABELS = {
  admin: "Admin",
  marketing: "Marketing",
  purchase: "Purchase",
  production: "Production",
  inventory: "Inventory",
  accounts: "Accounts",
  "sales executive": "Sales Executive",
  finance: "Finance",
  client: "Client",
  manager: "Manager",
  viewer: "Viewer",
};

export const ROUTE_PERMISSIONS = {
  "/dashboard": {
    admin: ["view"],
    marketing: ["view"],
    purchase: ["view"],
    production: ["view"],
    inventory: ["view"],
    accounts: ["view"],
    manager: ["view"],
    viewer: ["view"],
    "sales executive": ["view"],
    finance: ["view"],
    client: ["view"],
  },
  "/user-master": { admin: ["view", "edit"] },
  "/add-rm": { admin: ["view", "edit"] },
  "/uom-master": { admin: ["view", "edit"] },
  "/vertical-master": { admin: ["view", "edit"] },
  "/location-master": { admin: ["view", "edit"] },
  "/sfg-inventory": {
    admin: ["view"],
    manager: ["view"],
    viewer: ["view"],
  },
  "/customer-order": {
    admin: ["view", "edit", "download", "delete"],
    marketing: ["view", "edit"],
    production: ["view", "download"],
    accounts: ["view"],
  },
  "/po-pendency-report": {
    admin: ["view", "edit"],
    marketing: ["view"],
    production: ["view", "edit"],
  },
  "/production-list": {
    admin: ["view", "edit"],
    marketing: ["view"],
    production: ["view", "edit"],
  },
  "/production-details/:productionPlanId": {
    admin: ["view", "edit"],
    production: ["view", "edit"],
  },
  "/dispatch-order": {
    admin: ["view", "edit"],
    marketing: ["view"],
    production: ["view", "edit"],
    inventory: ["view", "edit"],
  },
  "/purchase-order": {
    admin: ["view", "edit"],
    purchase: ["view", "edit"],
  },
  "/purchase-order-approval": {
    admin: ["view", "edit"],
    purchase: ["view", "edit"],
  },
  "/purchase-order-management": {
    admin: ["view"],
    purchase: ["view"],
    accounts: ["view"],
  },
  "/purchase-order-pendency-report": {
    admin: ["view"],
    purchase: ["view"],
    production: ["view"],
    inventory: ["view"],
  },
  "/stock-register": {
    admin: ["view", "edit"],
    purchase: ["view"],
    production: ["view"],
    inventory: ["view", "edit"],
    manager: ["view"],
    viewer: ["view"],
  },
  "/stock-reconciliation": {
    admin: ["view", "edit"],
    inventory: ["view", "edit"],
    manager: ["view", "edit"],
  },
  "/material-inward": {
    admin: ["view", "edit", "download", "delete"],
    purchase: ["view", "download"],
    inventory: ["view", "edit", "download"],
    accounts: ["view", "download"],
  },
  "/material-issue": {
    admin: ["view", "edit"],
    production: ["view"],
    inventory: ["view", "edit"],
  },
  "/material-issue/:prodId/:id": {
    admin: ["view", "edit", "generate_issue_slip", "issue_sfg"],
    production: ["view", "generate_issue_slip", "issue_sfg"],
    inventory: ["view", "edit", "generate_issue_slip", "issue_sfg"],
  },
  "/material-issue-list": {
    admin: ["view", "edit"],
    inventory: ["view", "edit"],
  },
  "/iqc": {
    admin: ["view", "edit"],
    production: ["view", "edit"],
    inventory: ["view", "edit"],
  },
  "/job-worker-stock-register": {
    admin: ["view", "edit"],
    production: ["view"],
    inventory: ["view", "edit"],
  },
  "/vendor-item-inventory": {
    admin: ["view", "edit"],
    inventory: ["view", "edit"],
  },
  "/consumable-indent": {
    admin: ["view", "edit"],
    inventory: ["view", "edit"],
  },
  "/job-order": {
    admin: ["view", "edit"],
    production: ["view", "edit"],
  },
  "/job-work-register": {
    admin: ["view", "edit"],
    production: ["view"],
    inventory: ["view", "edit"],
  },
  "/job-work-material-issue-register": {
    admin: ["view", "edit"],
  },
  "/job-work-material-receipt-register": {
    admin: ["view", "edit"],
    production: ["view"],
  },
  "/production-inward": {
    admin: ["view", "edit"],
    production: ["view", "edit"],
  },
  "/production-planning/:poId/:itemId": {
    admin: ["view", "edit"],
    production: ["view", "edit"],
  },
  "/rm-master": {
    admin: ["view", "edit"],
    purchase: ["view"],
    inventory: ["view"],
  },
  "/sfg-master": {
    admin: ["view", "edit", "download", "delete"],
    marketing: ["view", "download"],
    production: ["view", "edit", "download"],
  },
  "/fg-master": {
    admin: ["view", "edit", "download", "delete"],
    marketing: ["view", "download"],
    production: ["view", "edit", "download"],
  },
  "/vendor-master": {
    admin: ["view", "edit"],
    purchase: ["view"],
    accounts: ["view"],
    manager: ["view"],
  },
  "/customer-master": {
    admin: ["view", "edit"],
    marketing: ["view"],
    accounts: ["view"],
    manager: ["view"],
  },
};

const getExplicitActions = (role, route) =>
  ROUTE_PERMISSIONS[route]?.[role] || [];

export const getRouteActions = (role, route) => {
  if (!role) return [];
  if (role === "admin") {
    return ROUTE_PERMISSIONS[route]?.admin || ALL_ACTIONS;
  }
  return getExplicitActions(role, route);
};

export const canAccessRoute = (role, route, action = "view") => {
  const actions = getRouteActions(role, route);

  if (action === "view") {
    return actions.length > 0;
  }

  if (action === "download") {
    return actions.includes("download") || actions.includes("edit");
  }

  if (action === "generate_issue_slip") {
    return (
      actions.includes("generate_issue_slip") || actions.includes("edit")
    );
  }

  return actions.includes(action);
};

export const getAllowedRoles = (route, action = "view") =>
  Object.keys(ROLE_LABELS).filter((role) => canAccessRoute(role, route, action));

export const getRoleLabel = (role) => ROLE_LABELS[role] || role;
