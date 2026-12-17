// In-browser mock REST API. Replaces the original remote backend with a
// JSON-seeded, localStorage-persisted store that supports full CRUD.
import { getDb, persist, newId, nowIso } from "./store";

/* ------------------------------------------------------------------ helpers */
class HttpError extends Error {
  constructor(status, message, extra) {
    super(message);
    this.status = status;
    this.body = { success: false, message, ...(extra || {}) };
  }
}

const num = (v, d = 0) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : d;
};
const lc = (v) => String(v ?? "").toLowerCase();
const byId = (list, id) => list.find((x) => x._id === id);
const arr = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]);

function matchSearch(obj, q, fields) {
  if (!q) return true;
  const s = lc(q).trim();
  if (!s) return true;
  return fields.some((f) => {
    const v = f.split(".").reduce((a, k) => (a == null ? a : a[k]), obj);
    return lc(v).includes(s);
  });
}

function paginate(list, query, extra = {}) {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.max(1, parseInt(query.limit) || 30);
  const total = list.length;
  const totalPages = Math.ceil(total / limit);
  const data = list.slice((page - 1) * limit, page * limit);
  return {
    success: true,
    data,
    total,
    totalItems: total,
    totalPages,
    page,
    limit,
    currentPage: page,
    pagination: {
      currentPage: page,
      totalPages,
      totalItems: total,
      itemsPerPage: limit,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
    meta: { summary: {}, ...extra },
    ...(extra.summary ? { summary: extra.summary } : {}),
  };
}

function sortBy(list, field, order = "asc") {
  if (!field) return list;
  const dir = order === "desc" ? -1 : 1;
  return [...list].sort((a, b) => {
    const av = a[field];
    const bv = b[field];
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
    return String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: "base" }) * dir;
  });
}

function nextSeq(prefix, kind, pad = 3) {
  const db = getDb();
  db._meta.counters[kind] = (db._meta.counters[kind] || 0) + 1;
  return `${prefix}${String(db._meta.counters[kind]).padStart(pad, "0")}`;
}

function fakeUploadUrl(file) {
  const name = (file && file.name) || "document";
  return `https://files.buildsoftware.demo/uploads/${Date.now()}-${encodeURIComponent(name)}`;
}

/* Parse axios/fetch bodies (JSON, FormData, URLSearchParams) into plain objects */
function parseFormData(fd) {
  const out = {};
  const files = {};
  const setDeep = (key, value) => {
    const parts = key.replace(/\]/g, "").split("[");
    let cur = out;
    parts.forEach((p, i) => {
      if (i === parts.length - 1) {
        if (cur[p] !== undefined) {
          cur[p] = Array.isArray(cur[p]) ? [...cur[p], value] : [cur[p], value];
        } else cur[p] = value;
      } else {
        cur[p] = cur[p] && typeof cur[p] === "object" ? cur[p] : {};
        cur = cur[p];
      }
    });
  };
  for (const [k, v] of fd.entries()) {
    if (typeof File !== "undefined" && v instanceof File) {
      files[k] = [...(files[k] || []), v];
      setDeep(k, fakeUploadUrl(v));
    } else if (typeof v === "string" && /^[\[{]/.test(v.trim())) {
      try {
        setDeep(k, JSON.parse(v));
      } catch (_) {
        setDeep(k, v);
      }
    } else setDeep(k, v);
  }
  return { body: out, files };
}

/* --------------------------------------------------------------- populators */
function expandItem(it, depth = 0) {
  if (!it) return it;
  const db = getDb();
  const out = { ...it };
  if (Array.isArray(it.components)) {
    out.components = it.components.map((c) => {
      const child = byId(db.items, c.consumedId || c.consumed?._id);
      return {
        ...c,
        consumedId: c.consumedId || c.consumed?._id,
        consumed: depth < 6 ? expandItem(child, depth + 1) : child,
      };
    });
  }
  return out;
}

const itemDoc = (id) => {
  const it = typeof id === "object" && id ? byId(getDb().items, id._id) : byId(getDb().items, id);
  return it ? expandItem(it) : typeof id === "object" ? id : null;
};

function withMappings(doc) {
  return {
    ...doc,
    mappings: (doc.mappings || []).map((m) => ({
      ...m,
      item: m.item && typeof m.item === "object" ? m.item : itemDoc(m.item) || m.item,
    })),
  };
}

function populatePO(po) {
  const db = getDb();
  const pop = (x) => ({ ...x, itemId: itemDoc(x.itemId) || x.itemId });
  const cust = typeof po.customer === "object" ? po.customer : byId(db.customers, po.customer);
  return {
    ...po,
    customer: cust ? { _id: cust._id, customerName: cust.customerName, customerCode: cust.customerCode, gstin: cust.gstin, aliasName: cust.aliasName } : po.customer,
    items: (po.items || []).map(pop),
    releaseOrders: (po.releaseOrders || []).map((ro) => ({ ...ro, items: (ro.items || []).map(pop) })),
  };
}

function poLines(po) {
  // flatten schedulable lines of a customer order
  const lines = [];
  (po.items || []).forEach((x) => lines.push({ ...x, releaseOrderId: null }));
  (po.releaseOrders || []).forEach((ro) => (ro.items || []).forEach((x) => lines.push({ ...x, releaseOrderId: ro._id, roNo: ro.roNo })));
  return lines;
}

function lineStats(po, line) {
  const db = getDb();
  const plans = db.productionPlans.filter(
    (p) => p.poId === po._id && p.itemId === (line.itemId?._id || line.itemId) && !["Cancelled"].includes(p.status) && (p.lineItemId ? p.lineItemId === line._id : true)
  );
  const produced = plans.reduce((s, p) => s + num(p.productionQty), 0);
  const dispatched = db.dispatchOrders
    .filter((d) => d.poId === po._id)
    .flatMap((d) => d.items || [])
    .filter((i) => (i.itemId?._id || i.itemId) === (line.itemId?._id || line.itemId))
    .reduce((s, i) => s + num(i.dispatchQty), 0);
  const scheduleQty = num(line.scheduleQty);
  return {
    plans,
    totalProductionQty: produced,
    deliveredQty: dispatched,
    allocatedQty: produced,
    pendingQty: Math.max(0, scheduleQty - produced),
  };
}

/* ------------------------------------------------------------------- auth */
const b64 = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
function makeToken(user) {
  const exp = Math.floor(Date.now() / 1000) + 8 * 60 * 60;
  return `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ id: user._id, role: user.role, name: user.name, exp })}.demo-signature`;
}
const publicUser = (u) => {
  const { pswd, ...rest } = u;
  return rest;
};

/* ------------------------------------------------------------------ routes */
const routes = [];
const route = (method, pattern, handler) => {
  const keys = [];
  const re = new RegExp(
    "^" +
      pattern.replace(/:([A-Za-z]+)/g, (_, k) => {
        keys.push(k);
        return "([^/]+)";
      }) +
      "/?$",
    "i"
  );
  routes.push({ method, re, keys, handler });
};

const ok = (data, status = 200) => ({ status, data });

/* ---- users / auth */
route("POST", "/users/login", ({ body }) => {
  const db = getDb();
  const login = lc(body.login).trim();
  const u = db.users.find((x) => (lc(x.email) === login || lc(x.username) === login) && x.pswd === body.pswd);
  if (!u) throw new HttpError(401, "Invalid credentials");
  if (u.accountStatus !== "active") throw new HttpError(403, "Account is deactivated");
  return ok({ token: makeToken(u), role: u.role, name: u.name, id: u._id, email: u.email, message: "Login successful" });
});
route("GET", "/users/protected-route", () => ok({ message: "ok" }));
route("POST", "/users/forgot-password", () => ok({ message: "Password reset link sent" }));
route("POST", "/users/reset-password", () => ok({ message: "Password reset successfully" }));
route("GET", "/users/users", () => ok(getDb().users.map(publicUser)));
route("POST", "/users/register", ({ body }) => {
  const db = getDb();
  if (db.users.some((u) => lc(u.email) === lc(body.email) || lc(u.username) === lc(body.username)))
    throw new HttpError(400, "User with this email or username already exists");
  const u = { _id: newId(), accountStatus: "active", ...body, createdAt: nowIso(), updatedAt: nowIso() };
  db.users.push(u);
  persist();
  return ok(publicUser(u), 201);
});
route("PUT", "/users/edit-user/:id", ({ params, body }) => {
  const db = getDb();
  const u = byId(db.users, params.id);
  if (!u) throw new HttpError(404, "User not found");
  const patch = { ...body };
  if (!patch.pswd) delete patch.pswd;
  Object.assign(u, patch, { updatedAt: nowIso() });
  persist();
  return ok(publicUser(u));
});
route("PUT", "/users/update-status", ({ body }) => {
  const u = byId(getDb().users, body.userId);
  if (!u) throw new HttpError(404, "User not found");
  u.accountStatus = body.accountStatus;
  persist();
  return ok(publicUser(u));
});
route("DELETE", "/users/delete-user/:id", ({ params }) => {
  const db = getDb();
  db.users = db.users.filter((u) => u._id !== params.id);
  persist();
  return ok({ message: "User deleted" });
});

/* ---- generic simple masters */
function simpleMaster(base, key, opts = {}) {
  const listPath = opts.listPath || base;
  route("GET", listPath, () => ok(getDb()[key]));
  route("POST", base, ({ body }) => {
    const db = getDb();
    const rows = arr(body).map((r) => ({ _id: newId(), ...r, createdBy: { _id: "x", name: "Admin User" }, createdAt: nowIso(), updatedAt: nowIso(), lastUpdated: nowIso() }));
    if (opts.validate) rows.forEach((r) => opts.validate(r, db));
    db[key].push(...rows);
    persist();
    return ok(Array.isArray(body) ? rows : rows[0], 201);
  });
  route("PUT", `${base}/:id`, ({ params, body }) => {
    const row = byId(getDb()[key], params.id);
    if (!row) throw new HttpError(404, "Not found");
    Object.assign(row, body, { _id: row._id, updatedAt: nowIso(), lastUpdated: nowIso() });
    persist();
    return ok(row);
  });
  route("DELETE", `${base}/:id`, ({ params }) => {
    const db = getDb();
    db[key] = db[key].filter((r) => r._id !== params.id);
    persist();
    return ok({ message: "Deleted successfully" });
  });
}
simpleMaster("/uoms", "uoms", {
  listPath: "/uoms/uoms",
  validate: (r, db) => {
    if (db.uoms.some((u) => lc(u.unitName) === lc(r.unitName))) throw new HttpError(400, `UOM ${r.unitName} already exists`);
  },
});
simpleMaster("/locations", "locations");
route("GET", "/verticals/all", () => ok(getDb().verticals));
simpleMaster("/verticals", "verticals");

/* ---- items (RM / SFG / FG) */
const ITEM_TYPES = { rmproducts: "RM", sfgproducts: "SFG", fgproducts: "FG" };
Object.entries(ITEM_TYPES).forEach(([base, type]) => {
  route("GET", `/${base}`, ({ query }) => {
    const db = getDb();
    let list = db.items.filter((i) => i.type === type);
    if (query.status && query.status !== "All") list = list.filter((i) => i.status === query.status);
    list = list.filter((i) => matchSearch(i, query.search, ["SKU_Code", "itemName", "description", "hsnSac", "location"]));
    list = sortBy(list, query.sortBy || "itemName", query.sortOrder || "asc");
    if (query.page === undefined) return ok({ success: true, data: list.map(expandItem) });
    const res = paginate(list.map(expandItem), query);
    return ok(res);
  });
  route("GET", `/${base}/nextsku`, () => {
    const db = getDb();
    const max = db.items.filter((i) => i.type === type).reduce((m, i) => Math.max(m, parseInt(String(i.SKU_Code).split("-")[1]) || 0), 0);
    return ok({ nextSku: `${type}-${String(max + 1).padStart(3, "0")}` });
  });
  route("GET", `/${base}/search`, ({ query }) => {
    const it = getDb().items.find((i) => i.type === type && lc(i.SKU_Code) === lc(query.skuCode));
    if (!it) throw new HttpError(404, "Item not found");
    return ok({ success: true, data: expandItem(it) });
  });
  route("GET", `/${base}/:id`, ({ params }) => {
    const it = byId(getDb().items, params.id);
    if (!it) throw new HttpError(404, "Item not found");
    return ok({ success: true, data: expandItem(it), ...expandItem(it) });
  });
  const create = (rows) => {
    const db = getDb();
    const made = rows.map((r) => {
      const comps = (r.components || [])
        .map((c) => ({ _id: newId(), consumedId: c.consumedId || c.consumed?._id, quantity: String(c.quantity ?? "") }))
        .filter((c) => c.consumedId);
      const doc = {
        ...r,
        _id: newId(),
        type,
        status: r.status || "Active",
        approvedStatus: false,
        createdBy: { _id: "x", name: "Admin User", username: "admin" },
        createdAt: nowIso(),
        updatedAt: nowIso(),
        file: r.file && typeof r.file === "string" ? r.file : null,
      };
      if (type !== "RM") doc.components = comps;
      if (db.items.some((i) => i.type === type && i.SKU_Code === doc.SKU_Code)) throw new HttpError(400, `SKU ${doc.SKU_Code} already exists`);
      db.items.push(doc);
      if (type === "RM") db.inventory.push({ _id: newId(), itemId: doc._id, SKU_Code: doc.SKU_Code, itemName: doc.itemName, description: doc.description, hsnSac: doc.hsnSac, type, uom: doc.uom, conversionUom: doc.conversionUom, basePrice: num(doc.basePrice), availableQty: 0, physicalQty: 0, allocatedQty: 0, mipQty: 0, excessQty: 0, rejectedQty: 0, damagedQty: 0, lostQty: 0, materialIssueQty: 0, vendorExcessQty: 0, requiredOpeningQty: 0, openingDate: nowIso(), updatedAt: nowIso() });
      if (type === "SFG") db.sfgInventory.push({ _id: newId(), itemId: doc._id, SKU_Code: doc.SKU_Code, itemName: doc.itemName, description: doc.description, hsnSac: doc.hsnSac, type, uom: doc.uom, sfgStockQty: 0, madeToStockQty: 0, updatedAt: nowIso() });
      if (type === "FG") db.fgInventory.push({ _id: newId(), itemId: doc._id, SKU_Code: doc.SKU_Code, itemName: doc.itemName, description: doc.description, hsnSac: doc.hsnSac, type, uom: doc.uom, fgStockQty: 0, madeToStockQty: 0, sfgStockQty: 0, updatedAt: nowIso() });
      return doc;
    });
    persist();
    return made;
  };
  route("POST", `/${base}`, ({ body }) => ok(create(arr(body)), 201));
  route("POST", `/${base}/batch`, ({ body }) => {
    const rows = body.rmItems || body.sfgItems || body.fgItems || body.items || arr(body);
    return ok({ success: true, data: create(rows) }, 201);
  });
  route("PUT", `/${base}/:id`, ({ params, body }) => {
    const db = getDb();
    const it = byId(db.items, params.id);
    if (!it) throw new HttpError(404, "Item not found");
    const patch = { ...body };
    if (patch.components) {
      patch.components = patch.components
        .map((c) => ({ _id: c._id || newId(), consumedId: c.consumedId || c.consumed?._id, quantity: String(c.quantity ?? "") }))
        .filter((c) => c.consumedId);
    }
    if (typeof patch.file !== "string") delete patch.file;
    Object.assign(it, patch, { _id: it._id, type: it.type, updatedAt: nowIso() });
    persist();
    return ok({ success: true, ...expandItem(it) });
  });
  route("DELETE", `/${base}/:id`, ({ params }) => {
    const db = getDb();
    db.items = db.items.filter((i) => i._id !== params.id);
    db.inventory = db.inventory.filter((i) => i.itemId !== params.id);
    db.sfgInventory = db.sfgInventory.filter((i) => i.itemId !== params.id);
    db.fgInventory = db.fgInventory.filter((i) => i.itemId !== params.id);
    persist();
    return ok({ message: "Deleted successfully" });
  });
});
route("GET", "/nextsku", () => {
  const db = getDb();
  const max = db.items.filter((i) => i.type === "RM").reduce((m, i) => Math.max(m, parseInt(String(i.SKU_Code).split("-")[1]) || 0), 0);
  return ok({ nextSku: `RM-${String(max + 1).padStart(3, "0")}` });
});
const availableComponents = () => ok(getDb().items.filter((i) => i.type !== "FG").map(expandItem));
route("GET", "/availableComponents", availableComponents);
route("GET", "/fg/availableComponents", availableComponents);
route("GET", "/material-issues/rm/availableComponents", () => ok(getDb().items.filter((i) => i.type === "RM")));
route("GET", "/items", () => ok({ success: true, data: getDb().items.filter((i) => i.type !== "RM").map(expandItem) }));
route("GET", "/items/customer/:id", ({ params }) => {
  const db = getDb();
  const c = byId(db.customers, params.id);
  const data = (c?.mappings || []).map((m) => itemDoc(m.item)).filter(Boolean);
  return ok({ success: true, data });
});

/* ---- vendors & customers */
function partyMaster(base, key) {
  route("GET", `/${base}`, () => ok(getDb()[key].map(withMappings)));
  route("POST", `/${base}`, ({ body }) => {
    const db = getDb();
    const rows = arr(body).map((r) => {
      const codePrefix = key === "vendors" ? "VEND" : "CUST";
      return {
        ...r,
        _id: newId(),
        [key === "vendors" ? "vendorCode" : "customerCode"]: nextSeq(codePrefix, key === "vendors" ? "vendorCode" : "customerCode", 4),
        mappings: (r.mappings || []).map((m) => ({ ...m, _id: newId(), item: m.item?._id || m.item })),
        createdBy: { _id: "x", name: "Admin User" },
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
    });
    db[key].push(...rows);
    persist();
    return ok(rows.map(withMappings), 201);
  });
  route("PUT", `/${base}/:id`, ({ params, body }) => {
    const row = byId(getDb()[key], params.id);
    if (!row) throw new HttpError(404, "Not found");
    const patch = { ...body };
    if (patch.mappings) patch.mappings = patch.mappings.map((m) => ({ ...m, _id: m._id || newId(), item: m.item?._id || m.item }));
    Object.assign(row, patch, { _id: row._id, updatedAt: nowIso() });
    persist();
    return ok(withMappings(row));
  });
  route("DELETE", `/${base}/:id`, ({ params }) => {
    const db = getDb();
    db[key] = db[key].filter((r) => r._id !== params.id);
    persist();
    return ok({ message: "Deleted successfully" });
  });
}
route("GET", "/customers/paginated", ({ query }) => {
  const db = getDb();
  const list = db.customers.filter((c) => matchSearch(c, query.search, ["customerName", "customerCode"]));
  return ok(paginate(list, { ...query, limit: query.limit || 20 }));
});
partyMaster("vendors", "vendors");
partyMaster("customers", "customers");

/* ---- upload */
route("POST", "/upload", ({ files }) => {
  const all = Object.values(files || {}).flat();
  const urls = all.length ? all.map(fakeUploadUrl) : [fakeUploadUrl({ name: "file.pdf" })];
  return ok({ success: true, fileUrls: urls, filePath: urls[0], message: "Uploaded" });
});

/* ---- customer orders (purchaseOrders) */
function normalizeItemsPayload(items) {
  return arr(items).map((x) => ({
    _id: x._id || newId(),
    itemId: x.itemId?._id || x.itemId || x.item?._id || "",
    ratePerUnit: x.ratePerUnit,
    salesCategory: x.salesCategory,
    scheduleQty: x.scheduleQty,
    fAndIPerUnit: x.fAndIPerUnit,
    gstPerUnit: x.gstPerUnit,
    lastDeliveryDate: x.lastDeliveryDate,
    batchQtyTotal: x.batchQtyTotal,
  }));
}
function normalizeRO(ro) {
  return {
    _id: ro._id || newId(),
    roNo: ro.roNo,
    roCopy: arr(ro.roCopy).filter((x) => typeof x === "string"),
    items: normalizeItemsPayload(ro.items),
  };
}
function poValue(po) {
  const lines = poLines(po);
  return lines.reduce((s, l) => s + num(l.ratePerUnit) * num(l.scheduleQty) + num(l.fAndIPerUnit) * num(l.scheduleQty), 0);
}

route("GET", "/purchaseOrders", ({ query }) => {
  const db = getDb();
  let list = db.purchaseOrders.map(populatePO);
  if (query.search || query.searchQuery) {
    const q = query.search || query.searchQuery;
    list = list.filter((p) => matchSearch(p, q, ["porNo", "poOrRcNo", "customer.customerName", "typeOfPO"]));
  }
  if (query.poType && query.poType !== "all") list = list.filter((p) => p.typeOfPO === query.poType);
  list = sortBy(list, "createdAt", "desc");
  if (query.page === undefined) return ok(list);
  return ok(paginate(list, query));
});
route("GET", "/purchaseOrders/last-por-number", () => {
  const db = getDb();
  const max = db.purchaseOrders.reduce((m, p) => Math.max(m, parseInt(String(p.porNo).replace(/\D/g, "")) || 0), 0);
  return ok({ lastPorNo: `POR-${String(max).padStart(3, "0")}`, nextPorNo: `POR-${String(max + 1).padStart(3, "0")}` });
});
route("GET", "/purchaseOrders/rc-po-report", ({ query }) => {
  const db = getDb();
  let list = db.purchaseOrders.filter((p) => p.typeOfPO === "rc-po").map(populatePO);
  list = list.filter((p) => matchSearch(p, query.search || query.searchQuery, ["porNo", "poOrRcNo", "customer.customerName"]));
  return ok(paginate(list, query));
});

function pendencyRows() {
  const db = getDb();
  const rows = [];
  db.purchaseOrders.forEach((po) => {
    const cust = byId(db.customers, po.customer);
    poLines(po).forEach((line) => {
      const item = byId(db.items, line.itemId?._id || line.itemId);
      if (!item) return;
      const st = lineStats(po, line);
      rows.push({
        _id: `${po._id}-${line._id}`,
        poId: po._id,
        porNo: po.porNo,
        typeOfPO: po.typeOfPO,
        customer: cust?.customerName || "",
        itemId: item._id,
        itemCode: item.SKU_Code,
        itemName: item.itemName,
        lineItemId: line._id,
        releaseOrderId: line.releaseOrderId,
        scheduleQty: num(line.scheduleQty),
        productionQty: st.totalProductionQty,
        allocatedQty: st.allocatedQty,
        deliveredQty: st.deliveredQty,
        pendingQty: Math.max(0, num(line.scheduleQty) - st.deliveredQty),
        lastDeliveryDate: line.lastDeliveryDate,
        createdAt: po.createdAt,
        productionData: st.plans.map((p) => ({ _id: p._id, productionId: p.productionId, productionQty: p.productionQty, startDate: p.startDate, endDate: p.endDate, inspectionDate: p.inspectionDate, dispatchDate: p.dispatchDate, expectedDeliveryDate: p.expectedDeliveryDate, status: p.status })),
      });
    });
  });
  return rows;
}
route("GET", "/purchaseOrders/pendency", ({ query }) => {
  let rows = pendencyRows();
  rows = rows.filter((r) => matchSearch(r, query.searchQuery || query.search, ["porNo", "customer", "itemCode", "itemName"]));
  if (query.poType) rows = rows.filter((r) => r.typeOfPO === query.poType);
  rows = sortBy(rows, query.sortField || "lastDeliveryDate", query.sortOrder || "asc");
  const summary = {
    totalScheduleQty: rows.reduce((s, r) => s + r.scheduleQty, 0),
    totalPendingQty: rows.reduce((s, r) => s + r.pendingQty, 0),
    totalDeliveredQty: rows.reduce((s, r) => s + r.deliveredQty, 0),
  };
  if (query.page === undefined) return ok({ success: true, data: rows, total: rows.length });
  return ok(paginate(rows, query, { summary }));
});
route("GET", "/purchaseOrders/production-list", ({ query }) => {
  const db = getDb();
  let list = db.productionPlans.map((p) => ({ ...p, id: p._id }));
  list = list.filter((p) => matchSearch(p, query.searchQuery || query.search, ["porNo", "itemCode", "itemName", "customer", "productionId"]));
  return ok(sortBy(list, "createdAt", "desc"));
});
route("GET", "/purchaseOrders/production-details/:planId", ({ params }) => {
  const db = getDb();
  const plan = byId(db.productionPlans, params.planId);
  if (!plan) throw new HttpError(404, "Production plan not found");
  const item = byId(db.items, plan.itemId);
  const po = byId(db.purchaseOrders, plan.poId) || {};
  const customer = byId(db.customers, po.customer) || db.customers.find((c) => c.customerName === plan.customer) || {};
  const uomName = (u) => (u && typeof u === "object" ? u.unitName || u.name : u) || "Nos";
  const qty = Number(plan.productionQty) || 0;
  const components = ((item && item.components) || []).map((c) => {
    const child = byId(db.items, c.consumedId || c.consumed?._id) || {};
    return {
      SKU_Code: child.SKU_Code,
      itemName: child.itemName,
      type: child.type,
      requiredQty: Number((Number(c.quantity || 0) * qty).toFixed(2)),
      itemDetails: { SKU_Code: child.SKU_Code, itemName: child.itemName, type: child.type, uom: uomName(child.uom) },
    };
  });
  const compIds = new Set(((item && item.components) || []).map((c) => c.consumedId));
  const purchase = db.materialInwards
    .filter((m) => (m.items || []).some((i) => compIds.has(i.itemId)))
    .slice(0, 3)
    .map((m) => ({ ...m, inwardNo: m.grnNo, date: m.receivedAt, createdAt: m.receivedAt }));
  const jobOrders = db.jobOrders
    .filter((j) => j.productionId === plan.productionId)
    .map((j) => ({ ...j, vendor: { companyName: j.vendor } }));
  const productionPlan = {
    ...plan,
    poId: { _id: po._id, porNo: plan.porNo, customer: { customerName: customer.customerName || plan.customer } },
    itemDetails: { SKU_Code: plan.itemCode, itemName: plan.itemName, type: plan.itemType },
    itemInfo: { SKU_Code: plan.itemCode, itemName: plan.itemName, type: plan.itemType },
    components,
  };
  const materialIssues = plan.status === "Planned" ? [] : [{
    _id: plan._id,
    issueId: `ISS-${String(plan.productionId).split("/").pop()}`,
    productionPlanId: { _id: plan._id, productionId: plan.productionId },
    SKU_Code: plan.itemCode,
    itemName: plan.itemName,
    type: plan.itemType || "FG",
    status: plan.status,
    createdAt: plan.createdAt,
  }];
  return ok({
    productionPlan,
    materialIssues,
    materialIssueHistory: [],
    jobOrders,
    materialInwards: { purchase, jobWork: [] },
    productionInwards: [],
    summary: {
      productionQty: qty,
      totalMaterialIssued: materialIssues.length ? components.reduce((s, c) => s + c.requiredQty, 0) : 0,
      totalJobWorkIssued: jobOrders.reduce((s, j) => s + (j.items || []).reduce((x, i) => x + (Number(i.issuedQty ?? i.quantity ?? i.qty) || 0), 0), 0),
      totalMaterialInward: purchase.reduce((s, m) => s + (m.items || []).reduce((x, i) => x + (Number(i.receivedQty ?? i.quantity ?? i.qty) || 0), 0), 0),
    },
  });
});
route("GET", "/purchaseOrders/production-plan/:planId/can-cancel", ({ params }) => {
  const plan = byId(getDb().productionPlans, params.planId);
  return ok({ canCancel: true, hasProductionActivity: false, currentStatus: plan?.status || "Planned" });
});
route("GET", "/purchaseOrders/production-plan/:planId/job-work-status", () => ok({ hasJobWork: false, status: "Not Started" }));
route("PUT", "/purchaseOrders/production-plan/:planId/status", ({ params, body }) => {
  const plan = byId(getDb().productionPlans, params.planId);
  if (!plan) throw new HttpError(404, "Production plan not found");
  plan.status = body.status;
  plan.statusReason = body.reason || "";
  persist();
  return ok({ success: true, message: `Production ${String(body.status).toLowerCase()} successfully`, productionPlan: plan });
});
route("PUT", "/purchaseOrders/production-plan/bulk-status", ({ body }) => {
  const db = getDb();
  const ids = body.planIds || body.productionPlanIds || [];
  ids.forEach((id) => {
    const p = byId(db.productionPlans, id);
    if (p) p.status = body.status;
  });
  persist();
  return ok({ success: true, message: "Status updated", successCount: ids.length, failedCount: 0, results: { success: ids, failed: [] } });
});
route("POST", "/purchaseOrders/production-plan", ({ body }) => {
  const db = getDb();
  const po = byId(db.purchaseOrders, body.poId);
  const item = byId(db.items, body.itemId?._id || body.itemId);
  const count = db.productionPlans.filter((p) => p.poId === body.poId).length + 1;
  const plan = {
    _id: newId(),
    poId: body.poId,
    porNo: po?.porNo || "",
    typeOfPO: po?.typeOfPO || "",
    customer: byId(db.customers, po?.customer)?.customerName || "",
    itemId: item?._id || body.itemId,
    itemCode: item?.SKU_Code || body.itemCode,
    itemName: item?.itemName || body.itemName,
    itemType: item?.type || "FG",
    scheduleQty: num(body.scheduleQty),
    productionQty: num(body.productionQty),
    productionId: `${po?.porNo || "POR"}/PRD-${String(count).padStart(3, "0")}`,
    startDate: body.startDate,
    endDate: body.endDate,
    inspectionDate: body.inspectionDate,
    dispatchDate: body.dispatchDate,
    expectedDeliveryDate: body.expectedDeliveryDate,
    lineItemId: body.lineItemId || undefined,
    releaseOrderId: body.releaseOrderId || undefined,
    status: "Planned",
    jobWorkStatus: "Not Started",
    createdAt: nowIso(),
  };
  db.productionPlans.push(plan);
  persist();
  return ok({ success: true, message: "Production plan saved", productionPlan: plan }, 201);
});
route("POST", "/purchaseOrders/raise-po", () => ok({ success: true, message: "PO and Job Order planned successfully" }));
route("GET", "/purchaseOrders/dispatch/customers-with-pending", () => {
  const db = getDb();
  const rows = pendencyRows().filter((r) => r.pendingQty > 0);
  const ids = [...new Set(db.purchaseOrders.filter((p) => rows.some((r) => r.poId === p._id)).map((p) => p.customer))];
  return ok({ success: true, data: ids.map((id) => byId(db.customers, id)).filter(Boolean).map((c) => ({ _id: c._id, customerName: c.customerName, customerCode: c.customerCode })) });
});
route("GET", "/purchaseOrders/dispatch/pending-by-customer/:id", ({ params }) => {
  const db = getDb();
  const list = db.purchaseOrders.filter((p) => p.customer === params.id).map(populatePO);
  return ok({ success: true, data: list });
});
route("GET", "/purchaseOrders/:id/full", ({ params }) => {
  const po = byId(getDb().purchaseOrders, params.id);
  if (!po) throw new HttpError(404, "Purchase order not found");
  return ok(populatePO(po));
});
route("GET", "/purchaseOrders/:poId/:itemId", ({ params, query }) => {
  const db = getDb();
  const po = byId(db.purchaseOrders, params.poId);
  if (!po) throw new HttpError(404, "Purchase order not found");
  let lines = poLines(po).filter((l) => (l.itemId?._id || l.itemId) === params.itemId);
  if (query.lineItemId) lines = lines.filter((l) => l._id === query.lineItemId) || lines;
  if (query.releaseOrderId) lines = lines.filter((l) => l.releaseOrderId === query.releaseOrderId) || lines;
  const line = lines[0] || poLines(po)[0];
  const item = byId(db.items, params.itemId) || byId(db.items, line?.itemId);
  const st = lineStats(po, line || {});
  const cust = byId(db.customers, po.customer);
  return ok({
    _id: po._id,
    poId: po._id,
    porNo: po.porNo,
    typeOfPO: po.typeOfPO,
    customer: cust?.customerName,
    itemId: item?._id,
    itemCode: item?.SKU_Code,
    itemName: item?.itemName,
    type: item?.type || "FG",
    scheduleQty: num(line?.scheduleQty),
    lastDeliveryDate: line?.lastDeliveryDate,
    totalProductionQty: st.totalProductionQty,
    allocatedQty: st.allocatedQty,
    deliveredQty: st.deliveredQty,
    pendingQty: st.pendingQty,
    productionPlans: st.plans.map((p) => ({ ...p, id: p._id })),
  });
});
function savePO(existing, raw, files) {
  const db = getDb();
  const b = raw.purchaseOrder || raw;
  const base = {
    porNo: b.porNo,
    typeOfPO: b.typeOfPO,
    customer: b.customer?._id || b.customer,
    poOrRcNo: b.poOrRcNo,
    poDate: b.poDate,
    remarks: b.remarks,
    warrentyPeriod: b.warrentyPeriod,
    rcValidity: b.rcValidity,
    pbgSecurityAmt: b.pbgSecurityAmt,
    pbgNo: b.pbgNo,
    ldConditions: b.ldConditions,
    enquiryRegistrationNo: b.enquiryRegistrationNo,
  };
  Object.keys(base).forEach((k) => base[k] === undefined && delete base[k]);
  const target = existing || { _id: newId(), items: [], releaseOrders: [], linkPOCopy: [], linkTS_DRG_GTP: [], createdBy: { _id: "x", name: "Admin User" }, createdAt: nowIso() };
  Object.assign(target, base, { updatedAt: nowIso() });
  if (b.items !== undefined) target.items = normalizeItemsPayload(b.items);
  if (b.releaseOrders !== undefined) {
    const incoming = arr(b.releaseOrders).map(normalizeRO);
    const kept = (target.releaseOrders || []).filter((r) => !incoming.some((i) => i.roNo === r.roNo));
    target.releaseOrders = [...kept, ...incoming];
  }
  ["linkPOCopy", "linkTS_DRG_GTP"].forEach((k) => {
    const v = arr(b[k]).filter((x) => typeof x === "string");
    if (v.length) target[k] = [...(existing ? target[k] || [] : []), ...v];
  });
  target.poOrRcValue = poValue(target);
  target.calculatedValues = { totalValue: target.poOrRcValue };
  if (!existing) db.purchaseOrders.push(target);
  persist();
  return target;
}
route("POST", "/purchaseOrders", ({ body, files }) => ok({ success: true, message: "Purchase order created", purchaseOrder: populatePO(savePO(null, body, files)) }, 201));
route("PUT", "/purchaseOrders/:id", ({ params, body, files }) => {
  const po = byId(getDb().purchaseOrders, params.id);
  if (!po) throw new HttpError(404, "Purchase order not found");
  return ok({ success: true, message: "Purchase order updated", purchaseOrder: populatePO(savePO(po, body, files)) });
});
route("DELETE", "/purchaseOrders/:id", ({ params }) => {
  const db = getDb();
  db.purchaseOrders = db.purchaseOrders.filter((p) => p._id !== params.id);
  db.productionPlans = db.productionPlans.filter((p) => p.poId !== params.id);
  persist();
  return ok({ message: "Purchase order deleted" });
});
route("POST", "/purchaseOrders/:id/releaseOrders", ({ params, body }) => {
  const po = byId(getDb().purchaseOrders, params.id);
  if (!po) throw new HttpError(404, "Purchase order not found");
  const ro = normalizeRO(body.releaseOrder || body);
  po.releaseOrders = [...(po.releaseOrders || []), ro];
  po.poOrRcValue = poValue(po);
  persist();
  return ok({ success: true, message: "Release order created", purchaseOrder: populatePO(po) }, 201);
});
route("PUT", "/purchaseOrders/:id/releaseOrders/:roId", ({ params, body }) => {
  const po = byId(getDb().purchaseOrders, params.id);
  if (!po) throw new HttpError(404, "Purchase order not found");
  const idx = (po.releaseOrders || []).findIndex((r) => r._id === params.roId);
  if (idx < 0) throw new HttpError(404, "Release order not found");
  const next = normalizeRO({ ...(body.releaseOrder || body), _id: params.roId });
  po.releaseOrders[idx] = { ...po.releaseOrders[idx], ...next, roCopy: [...(po.releaseOrders[idx].roCopy || []), ...next.roCopy] };
  po.poOrRcValue = poValue(po);
  persist();
  return ok({ success: true, message: "Release order updated", purchaseOrder: populatePO(po) });
});
route("DELETE", "/purchaseOrders/:id/releaseOrders/:roId", ({ params }) => {
  const po = byId(getDb().purchaseOrders, params.id);
  if (!po) throw new HttpError(404, "Purchase order not found");
  po.releaseOrders = (po.releaseOrders || []).filter((r) => r._id !== params.roId);
  po.poOrRcValue = poValue(po);
  persist();
  return ok({ message: "Release order deleted" });
});

/* ---- dispatch orders */
route("GET", "/dispatch-orders", ({ query }) => {
  const db = getDb();
  const docs = db.dispatchOrders.map((d) => {
    const po = byId(db.purchaseOrders, d.poId);
    const cust = byId(db.customers, d.customerId || po?.customer);
    return { ...d, porNo: po?.porNo, customerName: cust?.customerName, customerId: cust ? { _id: cust._id, customerName: cust.customerName } : d.customerId };
  });
  return ok({ success: true, data: { docs, totalDocs: docs.length, page: 1, limit: docs.length || 10, totalPages: 1 } });
});
route("POST", "/dispatch-orders", ({ body }) => {
  const db = getDb();
  const d = { _id: newId(), dispatchOrderNo: nextSeq("DO-", "do", 4), dispatchDate: body.dispatchDate || nowIso(), ...body, createdAt: nowIso() };
  db.dispatchOrders.push(d);
  persist();
  return ok({ success: true, message: "Dispatch order created", data: d }, 201);
});

/* ---- stock register */
function invSummary(list) {
  const total = list.reduce((s, i) => s + Math.max(0, num(i.availableQty)) * num(i.basePrice), 0);
  return {
    totalItems: list.length,
    totalValue: total,
    zeroStock: list.filter((i) => num(i.availableQty) === 0).length,
    positiveStock: list.filter((i) => num(i.availableQty) > 0).length,
    excessItems: list.filter((i) => num(i.excessQty) > 0).length,
    totalExcessQty: list.reduce((s, i) => s + num(i.excessQty), 0),
    totalExcessValue: list.reduce((s, i) => s + num(i.excessQty) * num(i.basePrice), 0),
    totalExcessWipQty: 0,
    totalExcessPhysicalQty: list.reduce((s, i) => s + num(i.excessQty), 0),
  };
}
const popInv = (r) => ({ ...r, itemId: byId(getDb().items, r.itemId) || r.itemId });
function invList(query) {
  let list = getDb().inventory;
  list = list.filter((i) => matchSearch(i, query.searchQuery || query.search, ["SKU_Code", "itemName", "description", "hsnSac"]));
  if (query.type && query.type !== "All") list = list.filter((i) => i.type === query.type);
  if (query.uom && query.uom !== "All") list = list.filter((i) => i.uom === query.uom);
  if (query.stockStatus === "zero") list = list.filter((i) => num(i.availableQty) === 0);
  if (query.stockStatus === "negative") list = list.filter((i) => num(i.availableQty) < 0);
  return list;
}
route("GET", "/inventory/filter-options", () => ok({ types: ["RM", "SFG"], uoms: getDb().uoms.map((u) => u.unitName) }));
route("GET", "/inventory/negative-stock/rm", ({ query }) => {
  const list = getDb().inventory.filter((i) => num(i.availableQty) <= num(i.mipQty) || num(i.availableQty) < 0);
  const rows = list.map((i) => ({ ...i, shortQty: Math.max(0, num(i.mipQty) - num(i.availableQty)), requiredQty: Math.max(0, num(i.mipQty) - num(i.availableQty)) }));
  return ok(paginate(rows, query));
});
route("GET", "/inventory/purchase-orders/pendency-report", ({ query }) => {
  const db = getDb();
  const rows = [];
  db.procurementPOs
    .filter((p) => p.status === "Approved")
    .forEach((po) => {
      const v = byId(db.vendors, po.vendor);
      po.items.forEach((it) => {
        const inwarded = db.materialInwards
          .filter((m) => m.poNumber === po.purchaseOrderNo)
          .flatMap((m) => m.items)
          .filter((x) => x.SKU_Code === it.SKU_Code)
          .reduce((s, x) => s + num(x.receiveStock), 0);
        const rate = num(it.lastPurchaseRate);
        const bal = Math.max(0, num(it.quantity) - inwarded);
        rows.push({
          _id: `${po._id}-${it.SKU_Code}`,
          poNo: po.purchaseOrderNo,
          item: it.itemName,
          SKU_Code: it.SKU_Code,
          supplierName: v?.vendorName || "",
          rate,
          poQty: num(it.quantity),
          inwardQty: inwarded,
          balQty: bal,
          inwardedAmount: inwarded * rate,
          pendingAmount: bal * rate,
          exDeliveryDate: po.lastDeliveryDate,
          createdAt: po.createdAt,
          delayedStatus: bal > 0 && new Date(po.lastDeliveryDate) < new Date() ? "Delayed" : "On Time",
        });
      });
    });
  let list = rows.filter((r) => matchSearch(r, query.searchQuery, ["poNo", "item", "SKU_Code", "supplierName"]));
  if (query.delayedStatus) list = list.filter((r) => r.delayedStatus === query.delayedStatus);
  list = list.filter((r) => r.balQty > 0 || query.includeCompleted);
  const summary = {
    poQty: list.reduce((s, r) => s + r.poQty, 0),
    receivedAmt: list.reduce((s, r) => s + r.inwardedAmount, 0),
    pendingQty: list.reduce((s, r) => s + r.balQty, 0),
    pendingAmt: list.reduce((s, r) => s + r.pendingAmount, 0),
  };
  if (query.export) return ok("PO No,Item,Supplier,PO Qty,Balance\n" + list.map((r) => `${r.poNo},${r.item},${r.supplierName},${r.poQty},${r.balQty}`).join("\n"));
  return ok(paginate(list, query, { summary }));
});
route("GET", "/inventory/mip-breakdown/:id", ({ params }) => {
  const i = byId(getDb().inventory, params.id);
  return ok({ success: true, item: i, breakdown: [], mipQty: i?.mipQty || 0, data: [] });
});
route("POST", "/inventory/transfer-excess-to-physical", ({ body }) => {
  const i = byId(getDb().inventory, body.itemId || body.inventoryId);
  if (i) {
    i.physicalQty = num(i.physicalQty) + num(i.excessQty);
    i.excessQty = 0;
    persist();
  }
  return ok({ success: true, message: "Transferred" });
});
route("POST", "/inventory/add-opening-stock", ({ body }) => {
  const db = getDb();
  arr(body.items || body).forEach((r) => {
    const id = r.itemId?._id || r.itemId || r._id;
    const q = num(r.quantity ?? r.openingQty ?? r.qty);
    const inv = db.inventory.find((x) => x.itemId === id);
    const sfg = db.sfgInventory.find((x) => x.itemId === id);
    const fg = db.fgInventory.find((x) => x.itemId === id);
    if (inv) {
      inv.availableQty = num(inv.availableQty) + q;
      inv.physicalQty = num(inv.physicalQty) + q;
    } else if (sfg) sfg.sfgStockQty = num(sfg.sfgStockQty) + q;
    else if (fg) fg.fgStockQty = num(fg.fgStockQty) + q;
  });
  persist();
  return ok({ success: true, message: "Opening stock added" });
});
route("GET", "/inventory", ({ query }) => {
  const list = invList(query);
  if (query.page === undefined) return ok(list.map(popInv));
  return ok(paginate(sortBy(list, query.sortBy || "SKU_Code", query.sortOrder).map(popInv), query, { summary: invSummary(list) }));
});
function stockEndpoint(path, key) {
  route("GET", `/${path}`, ({ query }) => {
    const list = getDb()[key].filter((i) => matchSearch(i, query.searchQuery || query.search, ["SKU_Code", "itemName", "description"]));
    return ok(paginate(list.map(popInv), query, { summary: { totalItems: list.length } }));
  });
  route("GET", `/${path}/export-excel`, () => ok({ success: true, data: getDb()[key].map(popInv) }));
  route("GET", `/${path}/by-item/:id`, ({ params }) => ok(getDb()[key].find((i) => i.itemId === params.id) || {}));
}
stockEndpoint("sfg-inventory", "sfgInventory");
stockEndpoint("fg-inventory", "fgInventory");

/* ---- stock reconciliation */
route("GET", "/stock-reconciliation/items", ({ query }) => {
  const db = getDb();
  const list = db.items.filter((i) => matchSearch(i, query.search, ["SKU_Code", "itemName"])).slice(0, 25);
  return ok(list);
});
route("GET", "/stock-reconciliation/stock-report/search-items", ({ query }) => ok(getDb().items.filter((i) => matchSearch(i, query.search, ["SKU_Code", "itemName"])).slice(0, 25)));
route("GET", "/stock-reconciliation/inventory/:id", ({ params }) => {
  const db = getDb();
  const inv = db.inventory.find((i) => i.itemId === params.id);
  const sfg = db.sfgInventory.find((i) => i.itemId === params.id);
  const fg = db.fgInventory.find((i) => i.itemId === params.id);
  const it = byId(db.items, params.id);
  return ok({ success: true, item: it, inventory: inv || sfg || fg || {}, ...(inv || sfg || fg || {}), physicalQty: inv?.physicalQty ?? sfg?.sfgStockQty ?? fg?.fgStockQty ?? 0 });
});
route("POST", "/stock-reconciliation/calculate-impact", ({ body }) => ok({ success: true, impact: { difference: num(body.newQty ?? body.physicalQty) - num(body.currentQty), value: 0 }, affected: [] }));
route("POST", "/stock-reconciliation/accept", ({ body }) => {
  const db = getDb();
  const id = body.itemId?._id || body.itemId;
  const it = byId(db.items, id);
  const inv = db.inventory.find((i) => i.itemId === id);
  const newQty = num(body.physicalQty ?? body.newQty ?? body.newPhysicalQty);
  const prev = num(inv?.physicalQty);
  if (inv) {
    inv.availableQty = num(inv.availableQty) + (newQty - prev);
    inv.physicalQty = newQty;
  }
  db.reconHistory.unshift({ _id: newId(), itemId: id, SKU_Code: it?.SKU_Code, itemName: it?.itemName, type: it?.type, uom: it?.uom, previousQty: prev, newQty, difference: newQty - prev, reason: body.reason || body.remarks || "", createdAt: nowIso(), createdBy: { name: "Admin User" } });
  persist();
  return ok({ success: true, message: "Stock reconciled" });
});
route("GET", "/stock-reconciliation/history", ({ query }) => {
  const list = getDb().reconHistory.filter((h) => matchSearch(h, query.search || query.searchQuery, ["SKU_Code", "itemName", "reason"]));
  return ok(paginate(list, query));
});
route("GET", "/stock-reconciliation/stock-report", ({ query }) => {
  const it = byId(getDb().items, query.itemId);
  return ok({ success: true, item: it, openingBalance: 0, closingBalance: 0, transactions: [], data: [] });
});
route("GET", "/stock-reconciliation/stock-report-datewise", () => ok({ success: true, data: [], transactions: [], summary: {} }));
route("GET", "/stock-reconciliation/items-for-return", () => ok(getDb().inventory.filter((i) => num(i.rejectedQty) > 0)));
route("GET", "/stock-reconciliation/return-challans", () => ok(getDb().returnChallans));
route("GET", "/stock-reconciliation/return-challans/pending/for-inward", () => ok([]));
route("POST", "/stock-reconciliation/create-return-challan", ({ body }) => {
  const db = getDb();
  const ch = { _id: newId(), challanNo: nextSeq("RC-", "challan", 4), ...body, vendor: byId(db.vendors, body.vendorId || body.vendor) || body.vendor, createdAt: nowIso(), status: "Pending" };
  db.returnChallans.push(ch);
  persist();
  return ok({ success: true, message: "Return challan created", challan: ch }, 201);
});
route("GET", "/return-challans", () => ok(getDb().returnChallans));
route("GET", "/return-challans/pending/for-inward", () => ok([]));
route("GET", "/return-challans/:id", ({ params }) => ok(byId(getDb().returnChallans, params.id) || {}));

/* ---- procurement purchase orders */
function popProcPO(p) {
  const v = byId(getDb().vendors, p.vendor);
  return { ...p, vendor: v ? { _id: v._id, vendorName: v.vendorName, vendorCode: v.vendorCode, gstin: v.gstin, address: v.address, city: v.city, state: v.state, stateCode: v.stateCode, email: v.email, contacts: v.contacts, paymentTerms: v.paymentTerms } : p.vendor };
}
function procList(query, filter) {
  const db = getDb();
  let list = db.procurementPOs.filter(filter);
  if (query.status && query.status !== "All") list = list.filter((p) => p.status === query.status);
  list = list.filter((p) => matchSearch(p, query.searchQuery || query.search, ["enquireNo", "purchaseOrderNo"]) || matchSearch(byId(db.vendors, p.vendor) || {}, query.searchQuery || query.search, ["vendorName"]));
  return paginate(sortBy(list, "createdAt", "desc").map(popProcPO), query);
}
route("GET", "/inventory/purchase-orders/all", ({ query }) => ok(procList(query, () => true)));
route("GET", "/inventory/purchase-orders/pending", ({ query }) => ok(procList(query, (p) => p.status === "Pending")));
route("POST", "/inventory/purchase-orders/save", ({ body }) => {
  const po = byId(getDb().procurementPOs, body.id || body._id || body.poId);
  if (!po) throw new HttpError(404, "Purchase order not found");
  Object.assign(po, { ...body, vendor: po.vendor, _id: po._id, updatedAt: nowIso() });
  persist();
  return ok({ success: true, purchaseOrder: popProcPO(po) });
});
route("POST", "/inventory/purchase-orders/approve", ({ body }) => {
  const db = getDb();
  const po = byId(db.procurementPOs, body.id || body._id || body.poId);
  if (!po) throw new HttpError(404, "Purchase order not found");
  const status = body.status || "Approved";
  Object.assign(po, { poVertical: body.poVertical || po.poVertical, poRejectionReason: body.poRejectionReason || "", status, updatedAt: nowIso() });
  if (Array.isArray(body.items)) po.items = po.items.map((it) => ({ ...it, ...(body.items.find((x) => x.SKU_Code === it.SKU_Code) || {}) }));
  if (status === "Approved" && !po.purchaseOrderNo) po.purchaseOrderNo = nextSeq("PO-BS-", "po", 4).replace("PO-BS-", "PO-BS-");
  persist();
  return ok({ success: true, message: `Purchase order ${status.toLowerCase()}`, purchaseOrder: popProcPO(po) });
});
route("POST", "/inventory/raise-po/purchase-order", ({ body }) => {
  const db = getDb();
  const po = {
    _id: newId(),
    enquireNo: nextSeq("ENQ-BS-", "enq", 4),
    purchaseOrderNo: "",
    status: "Pending",
    poVertical: body.poVertical || "BuildSoftware Pvt Ltd.",
    vendor: body.vendorId || body.vendor?._id || body.vendor,
    items: arr(body.items).map((x) => ({ _id: newId(), ...x, itemStatus: "Pending", totalPrice: num(x.totalPrice ?? num(x.lastPurchaseRate) * num(x.quantity)), amount: num(x.totalPrice ?? num(x.lastPurchaseRate) * num(x.quantity)) })),
    date: nowIso().slice(0, 10),
    createdAt: nowIso(),
    updatedAt: nowIso(),
    lastDeliveryDate: body.lastDeliveryDate || "",
    createdBy: { _id: "x", name: "Admin User" },
  };
  db.procurementPOs.push(po);
  persist();
  return ok({ success: true, purchaseOrder: popProcPO(po), purchaseOrderNo: po.purchaseOrderNo, enquireNo: po.enquireNo, pdfData: {}, _id: po._id }, 201);
});
route("PATCH", "/inventory/raise-po/purchase-order/:id", () => ok({ success: true, emailSent: false }));

/* ---- material inward + IQC */
const popInward = (m) => ({ ...m });
route("GET", "/material-inward", () => ok(sortBy(getDb().materialInwards, "createdAt", "desc").map(popInward)));
route("GET", "/material-inward/orders/material", () => {
  const db = getDb();
  const purchaseOrderPlannings = db.procurementPOs
    .filter((p) => p.status === "Approved")
    .map((p) => {
      const v = byId(db.vendors, p.vendor);
      return {
        ...popProcPO(p),
        poNo: p.purchaseOrderNo,
        vendor: { _id: v?._id, vendorName: v?.vendorName, vendorCode: v?.vendorCode, companyName: v?.vendorName, internalId: v?.vendorCode },
        items: p.items.map((it) => {
          const rec = db.materialInwards.filter((m) => m.poNumber === p.purchaseOrderNo).flatMap((m) => m.items).filter((x) => x.SKU_Code === it.SKU_Code).reduce((s, x) => s + num(x.receiveStock), 0);
          return { ...it, receiveQty: rec, balanceQty: Math.max(0, num(it.quantity) - rec), pendingQty: Math.max(0, num(it.quantity) - rec), pendingStock: Math.max(0, num(it.quantity) - rec) };
        }),
      };
    });
  return ok({ purchaseOrderPlannings, jobOrders: [] });
});
route("GET", "/material-inward/job-work/receipt-register", ({ query }) => ok(paginate([], query)));
route("POST", "/material-inward", ({ body }) => {
  const db = getDb();
  const v = byId(db.vendors, body.vendorId || body.supplier?._id) || {};
  const needsIqc = arr(body.items).some((i) => i.qualityInspection === "Required" || i.inspectionStatus === "Pending");
  const rec = {
    _id: newId(),
    grnNo: nextSeq("GRN-BS-", "grn", 4).replace("GRN-BS-0", "GRN-BS-9"),
    grnType: body.grnType || "PO",
    poNumber: body.poNumber || body.purchaseOrderNo || "",
    poStatus: body.poStatus || "Completed",
    supplier: body.supplier || { _id: v._id, companyName: v.vendorName, internalId: v.vendorCode },
    transport: body.transport || {},
    receivedAt: nowIso(),
    invoiceNo: body.invoiceNo || "",
    invoiceDate: body.invoiceDate || "",
    vertical: body.vertical || body.poVertical || "BuildSoftware Pvt Ltd.",
    items: arr(body.items).map((i) => ({ ...i, inspectionStatus: i.inspectionStatus || (needsIqc ? "Pending" : "Approved"), inspectionQty: num(i.receiveStock), approvedQty: needsIqc ? 0 : num(i.receiveStock), rejectedQty: 0, stockUom: i.stockUom || i.uom })),
    consumedRawMaterials: [],
    status: needsIqc ? "Pending" : "Completed",
    createdAt: nowIso(),
    createdBy: { name: "Admin User" },
  };
  db.materialInwards.push(rec);
  // stock effect for non-IQC goods
  if (!needsIqc) rec.items.forEach((i) => {
    const inv = db.inventory.find((x) => x.SKU_Code === i.SKU_Code);
    if (inv) {
      inv.availableQty = num(inv.availableQty) + num(i.receiveStock);
      inv.physicalQty = num(inv.physicalQty) + num(i.receiveStock);
    }
  });
  persist();
  return ok({ success: true, message: "Material inward created", materialInward: rec }, 201);
});
route("PUT", "/material-inward/:id", ({ params, body }) => {
  const m = byId(getDb().materialInwards, params.id);
  if (!m) throw new HttpError(404, "Material inward not found");
  Object.assign(m, body, { _id: m._id, updatedAt: nowIso() });
  persist();
  return ok({ success: true, materialInward: m });
});
route("DELETE", "/material-inward/:id", ({ params }) => {
  const db = getDb();
  db.materialInwards = db.materialInwards.filter((m) => m._id !== params.id);
  persist();
  return ok({ message: "Material inward deleted" });
});
route("GET", "/iqc", () => {
  const db = getDb();
  return ok(
    db.materialInwards
      .filter((m) => m.items.some((i) => i.inspectionStatus))
      .map((m) => ({ ...m, status: m.items.some((i) => i.inspectionStatus === "Pending") ? "Pending" : "Completed" }))
  );
});
route("PUT", "/iqc/:id", ({ params, body }) => {
  const db = getDb();
  const m = byId(db.materialInwards, params.id);
  if (!m) throw new HttpError(404, "Inward not found");
  const incoming = arr(body.items);
  m.items = m.items.map((it, idx) => {
    const upd = incoming.find((x) => x._id === it._id || x.SKU_Code === it.SKU_Code) || incoming[idx];
    if (!upd) return it;
    const out = { ...it, ...upd };
    if (out.inspectionStatus && out.inspectionStatus !== "Pending") {
      const inv = db.inventory.find((x) => x.SKU_Code === it.SKU_Code);
      const approved = num(out.approvedQty);
      if (inv && it.inspectionStatus === "Pending") {
        inv.availableQty = num(inv.availableQty) + approved;
        inv.physicalQty = num(inv.physicalQty) + approved;
        inv.rejectedQty = num(inv.rejectedQty) + num(out.rejectedQty);
      }
    }
    return out;
  });
  m.status = m.items.some((i) => i.inspectionStatus === "Pending") ? "Pending" : "Completed";
  persist();
  return ok({ success: true, message: "Inspection saved", materialInward: m, inward: m });
});

/* ---- job orders & job-work inventory */
function joSummary(list) {
  const c = (s) => list.filter((j) => j.status === s).length;
  return { total: list.length, pending: c("Pending"), inProgress: c("In Progress"), completed: c("Completed"), cancelled: c("Cancelled") };
}
route("GET", "/job-orders/list", ({ query }) => {
  let list = getDb().jobOrders.filter((j) => matchSearch(j, query.searchQuery, ["jobOrderNo", "vendor", "poNumber"]));
  const all = list;
  if (query.statusFilter && query.statusFilter !== "All") list = list.filter((j) => j.status === query.statusFilter);
  return ok(paginate(sortBy(list, "createdAt", "desc"), query, { summary: joSummary(all) }));
});
route("GET", "/job-orders/sfgs", () => {
  const db = getDb();
  const rows = db.items
    .filter((i) => i.type === "SFG")
    .map((i, idx) => ({ ...expandItem(i), poNo: db.purchaseOrders[idx % db.purchaseOrders.length]?.porNo, customerName: "BuildSoftware Demo", requiredQty: 10, pendingQty: 10, productionItemId: `${db.purchaseOrders[idx % db.purchaseOrders.length]?.porNo}/PRD-00${idx + 1}/${i.SKU_Code}`, rawMaterials: (i.components || []).map((c) => ({ consumed: byId(db.items, c.consumedId), quantity: c.quantity })) }));
  return ok(rows);
});
route("GET", "/job-orders/pending-qty/:id", () => ok({ success: true, data: { requiredQty: 10, totalProductionQty: 0, pendingQty: 10 } }));
route("GET", "/job-orders/:id/issue-breakdown", () => ok({ success: true, data: [] }));
route("POST", "/job-orders/:id/issue-materials", () => ok({ success: true, message: "Materials issued" }));
route("POST", "/job-orders/create", ({ body }) => {
  const db = getDb();
  const v = byId(db.vendors, body.vendorId || body.vendor?._id || body.vendor) || {};
  const jo = {
    _id: newId(),
    jobOrderNo: nextSeq("JO-2026-", "jo", 3),
    vendor: { _id: v._id, vendorName: v.vendorName, companyName: v.vendorName, vendorId: v.vendorCode },
    status: "Pending",
    createdAt: nowIso(),
    updatedAt: nowIso(),
    date: nowIso(),
    items: arr(body.items),
    rawMaterials: arr(body.rawMaterials),
    ...body,
    vendorDetails: body.vendorDetails,
  };
  jo.vendor = v.vendorName || "";
  jo.vendorDetails = { _id: v._id, vendorName: v.vendorName, companyName: v.vendorName, address: v.address, city: v.city, state: v.state, gstin: v.gstin, email: v.email, contacts: v.contacts || [] };
  jo.createdBy = "Admin User";
  jo.manufacturingType = body.manufacturingType || "vendor";
  jo.jobOrderId = jo.jobOrderNo;
  db.jobOrders.push(jo);
  persist();
  return ok({ success: true, message: "Job order created", data: jo, jobOrder: jo }, 201);
});
route("GET", "/job-orders/:id", ({ params }) => {
  const jo = byId(getDb().jobOrders, params.id);
  if (!jo) throw new HttpError(404, "Job order not found");
  return ok({ success: true, data: jo, jobOrder: jo });
});
route("GET", "/job-orders", ({ query }) => {
  const list = getDb().jobOrders.filter((j) => matchSearch(j, query.searchQuery, ["jobOrderNo", "vendor"]));
  return ok(paginate(list, query, { summary: joSummary(list) }));
});
route("GET", "/job-work-inventory/aggregated", () => ok([]));
route("POST", "/job-work-inventory/return-to-stock", () => ok({ success: true, message: "Excess quantity returned to stock successfully!" }));
route("GET", "/production-inward", () => ok({ success: true, data: [] }));
route("GET", "/production-inward/inhouse-job-orders", () => ok({ jobOrders: [] }));
route("POST", "/production-inward", () => ok({ success: true, message: "Production inward saved" }, 201));

/* ---- material issues (derived from production plans) */
function issueRows() {
  const db = getDb();
  return db.productionPlans.map((p) => ({
    _id: p._id,
    productionPlanId: { _id: p._id, productionId: p.productionId },
    poNumber: p.porNo,
    SKU_Code: p.itemCode,
    itemName: p.itemName,
    type: p.itemType || "FG",
    productionQty: p.productionQty,
    startDate: p.startDate,
    expectedDeliveryDate: p.expectedDeliveryDate,
    createdAt: p.createdAt,
    updatedAt: p.createdAt,
    completeDate: p.status === "Completed" ? p.endDate : "",
    jobOrderStatus: p.jobWorkStatus,
    displayStatus: p.status === "Planned" ? "Pending" : p.status,
    status: p.status,
  }));
}
route("GET", "/material-issues/all", ({ query }) => {
  const list = issueRows().filter((r) => matchSearch(r, query.searchQuery, ["poNumber", "SKU_Code", "itemName"]));
  const c = (s) => list.filter((r) => r.displayStatus === s).length;
  return ok(paginate(list, query, { summary: { total: list.length, pending: c("Pending"), inProgress: c("In Progress"), completed: c("Completed"), onHold: c("On Hold") } }));
});
route("GET", "/material-issues", () => ok(issueRows()));
route("GET", "/material-issues/:id", ({ params }) => {
  const db = getDb();
  const p = byId(db.productionPlans, params.id);
  if (!p) throw new HttpError(404, "Not found");
  const item = byId(db.items, p.itemId);
  const po = byId(db.purchaseOrders, p.poId);
  const mk = (c) => {
    const ci = byId(db.items, c.consumedId);
    const inv = db.inventory.find((x) => x.itemId === c.consumedId);
    return { _id: c._id, itemId: c.consumedId, SKU_Code: ci?.SKU_Code, itemName: ci?.itemName, description: ci?.description, type: ci?.type, uom: ci?.uom, hsnSac: ci?.hsnSac, location: ci?.location, requiredQty: num(c.quantity) * num(p.productionQty), issuedQty: 0, excessQtyOnFloor: 0, physicalStockQty: num(inv?.physicalQty), floorQty: 0, lastIssuedQty: 0 };
  };
  const all = (item?.components || []).map(mk);
  return ok({
    _id: p._id,
    issueId: `MI-${p.productionId}`,
    productionPlanId: { _id: p._id, productionId: p.productionId },
    SKU_Code: p.itemCode, itemName: p.itemName, description: item?.description, type: p.itemType || "FG",
    expectedDeliveryDate: p.expectedDeliveryDate, status: p.status === "Planned" ? "Pending" : p.status,
    components: all.filter((c) => c.type !== "SFG"),
    requiredSFGs: all.filter((c) => c.type === "SFG"),
    additionalComponents: [],
    customerOrderInfo: { porNo: p.porNo, customerName: p.customer, typeOfPO: p.typeOfPO, poOrRcNo: po?.poOrRcNo },
    productionInfo: { productionId: p.productionId, productionQty: p.productionQty, startDate: p.startDate, endDate: p.endDate, status: p.status },
  });
});
route("PUT", "/material-issues/:id", ({ params, body }) => ok({ ...(byId(getDb().productionPlans, params.id) || {}), ...body, additionalComponents: body.additionalComponents || [] }));
route("POST", "/material-issues/:id/issue", () => ok({ success: true, message: "Materials issued" }));
route("POST", "/material-issues/:id/issue-sfg", () => ok({ success: true, message: "SFG materials issued" }));

/* ---- consumable indent */
route("GET", "/consumable-indent/items", ({ query }) => {
  const db = getDb();
  const list = db.inventory.filter((i) => matchSearch(i, query.search, ["SKU_Code", "itemName"])).slice(0, 30);
  return ok(list.map((i) => ({ _id: i.itemId, itemId: i.itemId, SKU_Code: i.SKU_Code, itemName: i.itemName, uom: i.uom, conversionUom: i.conversionUom, description: i.description, availableQty: i.availableQty, physicalQty: i.physicalQty, mipQty: i.mipQty, type: "RM", pendingIndentQty: 0, pendingIndentNos: [] })));
});
route("GET", "/consumable-indent/pending", () => ok(getDb().consumableIndents.filter((i) => i.status !== "Closed" && i.status !== "Cancelled")));
route("GET", "/consumable-indent", ({ query }) => {
  let list = getDb().consumableIndents.filter((i) => matchSearch(i, query.search, ["indentNo", "department", "purpose"]));
  return ok(paginate(sortBy(list, "createdAt", "desc"), query));
});
route("POST", "/consumable-indent", ({ body }) => {
  const db = getDb();
  const ind = {
    _id: newId(),
    indentNo: nextSeq("CI-", "indent", 4).replace("CI-0", "CI-2"),
    indentDate: body.indentDate || nowIso().slice(0, 10),
    department: body.department,
    purpose: body.purpose,
    status: "Pending",
    createdBy: { _id: "x", name: "Admin User" },
    createdAt: nowIso(),
    issueSlips: [],
    items: arr(body.items).map((i) => {
      const inv = db.inventory.find((x) => x.itemId === (i.itemId?._id || i.itemId));
      return { _id: newId(), ...i, itemId: i.itemId?._id || i.itemId, SKU_Code: i.SKU_Code || inv?.SKU_Code, itemName: i.itemName || inv?.itemName, uom: i.uom || inv?.uom, indentQty: num(i.indentQty), issuedQty: 0, pendingQty: num(i.indentQty), currentPhysicalQty: inv?.physicalQty || 0 };
    }),
  };
  db.consumableIndents.push(ind);
  persist();
  return ok({ success: true, message: "Indent created", data: ind, indent: ind, ...ind }, 201);
});
route("GET", "/consumable-indent/:id/issue-history", ({ params }) => ok({ issueSlips: byId(getDb().consumableIndents, params.id)?.issueSlips || [] }));
route("PUT", "/consumable-indent/:id/cancel", ({ params }) => {
  const ind = byId(getDb().consumableIndents, params.id);
  if (ind) ind.status = "Cancelled";
  persist();
  return ok({ success: true, message: "Indent cancelled" });
});
route("POST", "/consumable-indent/:id/issue", ({ params, body }) => {
  const db = getDb();
  const ind = byId(db.consumableIndents, params.id);
  if (!ind) throw new HttpError(404, "Indent not found");
  const slipNo = nextSeq("CIS-", "issueSlip", 4);
  const lines = arr(body.items);
  ind.items = ind.items.map((it) => {
    const l = lines.find((x) => (x.itemId?._id || x.itemId || x._id) === it.itemId || x._id === it._id);
    const q = num(l?.issueQty ?? l?.issuedQty ?? l?.qty);
    if (!q) return it;
    const inv = db.inventory.find((x) => x.itemId === it.itemId);
    if (inv) {
      inv.physicalQty = num(inv.physicalQty) - q;
      inv.availableQty = num(inv.availableQty) - q;
    }
    return { ...it, issuedQty: num(it.issuedQty) + q, pendingQty: Math.max(0, num(it.pendingQty) - q) };
  });
  ind.status = ind.items.every((i) => num(i.pendingQty) <= 0) ? "Closed" : "Partially Issued";
  ind.issueSlips = [...(ind.issueSlips || []), { issueSlipNo: slipNo, indentNo: ind.indentNo, issuedTo: body.issuedTo || "", issuedAt: nowIso(), remarks: body.remarks || "", items: ind.items }];
  persist();
  return ok({ success: true, issueSlipNo: slipNo, message: "Issued" });
});
route("GET", "/consumable-indent/:id", ({ params }) => {
  const ind = byId(getDb().consumableIndents, params.id);
  if (!ind) throw new HttpError(404, "Indent not found");
  return ok({ success: true, data: ind, ...ind });
});

/* ---- dashboard */
route("GET", "/dashboard/stats", () => {
  const db = getDb();
  const sum = (type) => {
    const l = db.purchaseOrders.filter((p) => p.typeOfPO === type);
    return { count: l.length, value: l.reduce((s, p) => s + num(p.poOrRcValue), 0), change: "+4.2%", status: "up" };
  };
  const total = { count: db.purchaseOrders.length, value: db.purchaseOrders.reduce((s, p) => s + num(p.poOrRcValue), 0), change: "+6.8%", status: "up" };
  const roleCount = (r) => db.users.filter((u) => u.role === r).length;
  const sPO = sum("single-po"), scPO = sum("scatter-po"), rc = sum("rc-po");
  const totalValue = total.value || 1;
  return ok({
    users: { total: db.users.length, admin: roleCount("admin"), editor: db.users.filter((u) => ["manager", "purchase", "production", "inventory", "accounts", "sales executive"].includes(u.role)).length, viewer: roleCount("viewer") },
    orders: { total, singlePO: sPO, scatterPO: scPO, rcPO: rc, totalValue: total.value },
    masterData: { rm: db.items.filter((i) => i.type === "RM").length, sfg: db.items.filter((i) => i.type === "SFG").length, fg: db.items.filter((i) => i.type === "FG").length, warehouse: db.locations.length, roles: 11 },
    chartData: { labels: ["Single PO", "Scattered PO", "RC PO"], values: [+((sPO.value / totalValue) * 100).toFixed(1), +((scPO.value / totalValue) * 100).toFixed(1), +((rc.value / totalValue) * 100).toFixed(1)] },
    summary: { totalOrders: total.count, pending: db.productionPlans.filter((p) => p.status === "Planned").length, completed: db.productionPlans.filter((p) => p.status === "Completed").length, cancelled: 0, efficiency: 87, todayPerformance: 92 },
    recentActivities: db.materialInwards.slice(-4).reverse().map((m, i) => ({ id: i + 1, action: `Material Inward - ${m.grnNo}`, user: "Inventory", time: `${(i + 1) * 3} hours ago`, type: "info" })),
  });
});

/* ------------------------------------------------------------- dispatcher */
export async function handleRequest({ method, url, query = {}, body, files }) {
  getDb();
  let path = url.replace(/^https?:\/\/[^/]+/i, "").split("?")[0];
  path = path.replace(/^\/api/i, "");
  const m = String(method || "GET").toUpperCase();
  for (const r of routes) {
    if (r.method !== m) continue;
    const match = path.match(r.re);
    if (!match) continue;
    const params = {};
    r.keys.forEach((k, i) => (params[k] = decodeURIComponent(match[i + 1])));
    try {
      const out = await r.handler({ params, query, body: body || {}, files: files || {} });
      return { status: out.status || 200, data: JSON.parse(JSON.stringify(out.data ?? null)) };
    } catch (e) {
      if (e instanceof HttpError) return { status: e.status, data: e.body };
      console.error("[mock-api]", m, path, e);
      return { status: 500, data: { success: false, message: e.message || "Mock server error" } };
    }
  }
  // Unknown endpoint: respond with a benign empty payload instead of failing the page
  console.warn("[mock-api] unhandled", m, path);
  if (m === "GET") return { status: 200, data: { success: true, data: [], total: 0, totalItems: 0, totalPages: 0, page: 1, meta: { summary: {} } } };
  return { status: 200, data: { success: true, message: "OK" } };
}

export { parseFormData };
