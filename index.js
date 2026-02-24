const express = require("express");
const app = express();
app.use(express.raw({ type: "*/*", limit: "1mb" }));

app.get("/", (req, res) => res.send("Proxy running"));

app.all("/*", async (req, res) => {
  const target = "https://api.interdns.co.uk" + req.path;
  const fwdHeaders = {};
  for (const [k, v] of Object.entries(req.headers)) {
    if (!["host","x-forwarded-for","x-forwarded-proto","x-forwarded-port","connection"].includes(k.toLowerCase())) {
      fwdHeaders[k] = v;
    }
  }
  fwdHeaders["host"] = "api.interdns.co.uk";

  try {
    const resp = await fetch(target, {
      method: req.method,
      headers: fwdHeaders,
      body: ["GET","HEAD"].includes(req.method) ? undefined : req.body,
    });
    const body = await resp.text();
    res.status(resp.status);
    resp.headers.forEach((v, k) => {
      if (!["transfer-encoding","content-encoding"].includes(k.toLowerCase())) res.set(k, v);
    });
    res.send(body);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

app.listen(process.env.PORT || 3000, () => console.log("Proxy running"));
