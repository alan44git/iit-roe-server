const http = require("http");

const port = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY || "key-8ce0a43b1422d608d6c3";

const orders = new Map(); // order_id -> total

function send(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
}

function validate(data) {
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    return "body must be a JSON object";
  }
  if (!Array.isArray(data.items)) {
    return "items must be a list";
  }
  for (const item of data.items) {
    if (item === null || typeof item !== "object" || Array.isArray(item)) {
      return "each item must be an object";
    }
    if (typeof item.price !== "number" || !Number.isFinite(item.price) || item.price < 0) {
      return "price must be a number of 0 or more";
    }
    if (!Number.isInteger(item.qty) || item.qty < 1) {
      return "qty must be a whole number of 1 or more";
    }
  }
  return null;
}

// Items subtotal (straw items are free), then 10% off with ROE10, then the ₹20 fee,
// rounded to the nearest rupee with half rounding up.
function computeTotal(items, coupon) {
  if (items.length === 0) return 0; // empty order: no fee

  let subtotal = 0;
  for (const item of items) {
    if (item.sku === "straw") continue; // free item
    subtotal += item.price * item.qty;
  }

  const fee = 20;
  if (coupon === "ROE10") {
    // 10% off the subtotal, plus fee, rounded half up.
    // Done in integers to avoid floating-point errors: (0.9*subtotal + fee) rounded half up.
    return Math.floor((subtotal * 9 + fee * 10 + 5) / 10);
  }
  return subtotal + fee;
}

function readJson(req, res, onData) {
  let body = "";
  req.on("data", (chunk) => (body += chunk));
  req.on("end", () => {
    let data;
    try {
      data = JSON.parse(body);
    } catch {
      return send(res, 400, { error: "body is not valid JSON" });
    }
    const problem = validate(data);
    if (problem) {
      return send(res, 400, { error: problem });
    }
    onData(data);
  });
}

http.createServer((req, res) => {
  const path = req.url.split("?")[0];

  if (req.method === "GET" && path === "/verify") {
    return send(res, 200, { code: "svc-c9f84f56d4" });
  }

  if (req.method === "POST" && path === "/total") {
    if (req.headers["x-api-key"] !== API_KEY) {
      return send(res, 401, { error: "missing or invalid API key" });
    }
    return readJson(req, res, (data) => {
      send(res, 200, { total: computeTotal(data.items, data.coupon) });
    });
  }

  if (req.method === "POST" && path === "/orders") {
    if (req.headers["x-api-key"] !== API_KEY) {
      return send(res, 401, { error: "missing or invalid API key" });
    }
    return readJson(req, res, (data) => {
      const orderId = data.order_id;
      if (typeof orderId !== "string" || orderId.length === 0) {
        return send(res, 400, { error: "order_id must be a non-empty string" });
      }

      // Retry of an order already stored: return the same total, store nothing new.
      if (orders.has(orderId)) {
        return send(res, 200, { order_id: orderId, total: orders.get(orderId) });
      }

      const total = computeTotal(data.items, data.coupon);
      orders.set(orderId, total);
      send(res, 201, { order_id: orderId, total });
    });
  }

  if (req.method === "GET" && path === "/orders/summary") {
    if (req.headers["x-api-key"] !== API_KEY) {
      return send(res, 401, { error: "missing or invalid API key" });
    }
    let revenue = 0;
    for (const total of orders.values()) revenue += total;
    return send(res, 200, { count: orders.size, revenue });
  }

  send(res, 404, { error: "not found" });
}).listen(port, () => console.log("listening on " + port));
