// Hooks the mock API into axios + fetch so every existing `${backendUrl}/api/...`
// call in the app is answered locally. No network / backend is needed.
import axios, { AxiosError } from "axios";
import { handleRequest, parseFormData } from "./server";
import { resetDemoData, exportDemoData } from "./store";

const LATENCY = 120;
const isApi = (url) => typeof url === "string" && /(^|\/)api\//i.test(url.replace(/^https?:\/\/[^/]+/i, "").replace(/^\//, ""));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function queryFrom(url, params) {
  const q = {};
  const idx = url.indexOf("?");
  if (idx >= 0) new URLSearchParams(url.slice(idx + 1)).forEach((v, k) => (q[k] = v));
  if (params) {
    if (params instanceof URLSearchParams) params.forEach((v, k) => (q[k] = v));
    else Object.entries(params).forEach(([k, v]) => v !== undefined && v !== null && (q[k] = String(v)));
  }
  return q;
}

function readBody(data) {
  if (data == null) return { body: {}, files: {} };
  if (typeof FormData !== "undefined" && data instanceof FormData) return parseFormData(data);
  if (data instanceof URLSearchParams) return { body: Object.fromEntries(data.entries()), files: {} };
  if (typeof data === "string") {
    try {
      return { body: JSON.parse(data), files: {} };
    } catch (_) {
      return { body: {}, files: {} };
    }
  }
  return { body: data, files: {} };
}

async function mockAdapter(config) {
  const url = `${config.baseURL || ""}${config.url || ""}`;
  if (!isApi(url)) throw new Error("Mock adapter received a non-API URL: " + url);
  if (config.signal?.aborted) {
    const e = new DOMException("Aborted", "AbortError");
    throw e;
  }
  await wait(LATENCY);
  if (config.signal?.aborted) throw new DOMException("Aborted", "AbortError");
  const { body, files } = readBody(config.data);
  const res = await handleRequest({ method: config.method, url, query: queryFrom(url, config.params), body, files });
  const response = { data: res.data, status: res.status, statusText: res.status < 400 ? "OK" : "Error", headers: {}, config, request: {} };
  if (config.responseType === "blob") response.data = new Blob([typeof res.data === "string" ? res.data : JSON.stringify(res.data)]);
  if (res.status >= 200 && res.status < 300) return response;
  throw new AxiosError(`Request failed with status code ${res.status}`, res.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST, config, {}, response);
}

export function installMockBackend() {
  if (window.__bswMockInstalled) return;
  window.__bswMockInstalled = true;

  const defaultAdapter = axios.defaults.adapter;
  const defaultFn = typeof defaultAdapter === "function" ? defaultAdapter : axios.getAdapter(defaultAdapter);
  axios.defaults.adapter = (config) => {
    const url = `${config.baseURL || ""}${config.url || ""}`;
    return isApi(url) ? mockAdapter(config) : defaultFn(config);
  };

  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input?.url;
    if (!isApi(url)) return realFetch(input, init);
    const signal = init.signal;
    await wait(LATENCY);
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const { body, files } = readBody(init.body);
    const res = await handleRequest({ method: init.method || "GET", url, query: queryFrom(url), body, files });
    const isText = typeof res.data === "string";
    return new Response(isText ? res.data : JSON.stringify(res.data), {
      status: res.status,
      headers: { "Content-Type": isText ? "text/csv" : "application/json" },
    });
  };

  // Handy helpers from the browser console
  window.bswDemo = {
    reset: () => {
      resetDemoData();
      window.location.reload();
    },
    export: () => exportDemoData(),
  };
}
