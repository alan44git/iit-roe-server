const http = require("http");

const port = process.env.PORT || 3000;

function send(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
}

http.createServer((req, res) => {
  const path = req.url.split("?")[0];

  if (req.method === "GET" && path === "/verify") {
    return send(res, 200, { code: "svc-c9f84f56d4" });
  }

  if (req.method === "POST" && path === "/total") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      let data;
      try {
        data = JSON.parse(body || "{}");
      } catch {
        return send(res, 400, { error: "invalid json" });
      }

      const items = Array.isArray(data.items) ? data.items : [];
      let total = 0;
      for (const item of items) {
        if (item.sku === "straw") continue; // free item
        total += Number(item.price) * Number(item.qty);
      }
      if (items.length > 0) total += 20; // service fee

      send(res, 200, { total });
    });
    return;
  }

  send(res, 404, { error: "not found" });
}).listen(port, () => console.log("listening on " + port));
