const http = require("http");

const port = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY || "key-8ce0a43b1422d608d6c3";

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

http.createServer((req, res) => {
  const path = req.url.split("?")[0];

  if (req.method === "GET" && path === "/verify") {
    return send(res, 200, { code: "svc-c9f84f56d4" });
  }

  if (req.method === "POST" && path === "/total") {
    if (req.headers["x-api-key"] !== API_KEY) {
      return send(res, 401, { error: "missing or invalid API key" });
    }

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

      let total = 0;
      for (const item of data.items) {
        if (item.sku === "straw") continue; // free item
        total += item.price * item.qty;
      }
      if (data.items.length > 0) total += 20; // service fee

      send(res, 200, { total });
    });
    return;
  }

  send(res, 404, { error: "not found" });
}).listen(port, () => console.log("listening on " + port));
