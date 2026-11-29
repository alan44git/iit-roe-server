const http = require("http");

const port = process.env.PORT || 3000;

http.createServer((req, res) => {
  const path = req.url.split("?")[0];

  if (path === "/verify") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ code: "svc-c9f84f56d4" }));
  } else {
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "not found" }));
  }
}).listen(port, () => console.log("listening on " + port));
