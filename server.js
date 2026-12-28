import http from "node:http";
import net from "node:net";
import { Duplex } from "node:stream";
import { SocksClient } from "socks";

const PROXY_HOST = "104.239.107.47";
const PROXY_PORT = 5699;
const PROXY_USER = process.env.PROXY_USER || "";
const PROXY_PASS = process.env.PROXY_PASS || "";

const origCreateConnection = net.createConnection;
function proxiedConnect(...args) {
  const opts = typeof args[0] === "object" ? args[0] : { port: args[0], host: args[1] };
  const host = opts?.host;
  const port = Number(opts?.port);

  if (!host || !port || host === PROXY_HOST || host === "127.0.0.1" || host === "localhost") {
    return origCreateConnection.apply(net, args);
  }

  let realSocket = null;
  const pendingWrites = [];

  const stream = new Duplex({
    read() {},
    write(chunk, enc, cb) {
      if (realSocket) return realSocket.write(chunk, enc, cb);
      pendingWrites.push([chunk, enc, cb]);
    },
    final(cb) {
      if (realSocket) return realSocket.end(cb);
      pendingWrites.push([null, null, cb]);
    },
  });

  stream.setNoDelay = () => stream;
  stream.setKeepAlive = () => stream;
  stream.ref = () => stream;
  stream.unref = () => stream;
  stream.address = () => ({});

  SocksClient.createConnection({
    proxy: {
      host: PROXY_HOST,
      port: PROXY_PORT,
      type: 5,
      ...(PROXY_USER ? { userId: PROXY_USER, password: PROXY_PASS } : {}),
    },
    command: "connect",
    destination: { host, port },
  })
    .then(({ socket }) => {
      realSocket = socket;
      for (const [chunk, enc, cb] of pendingWrites) {
        if (chunk === null) socket.end(cb);
        else socket.write(chunk, enc, cb);
      }
      pendingWrites.length = 0;
      socket.on("data", (d) => stream.push(d));
      socket.on("end", () => stream.push(null));
      socket.on("error", (err) => stream.destroy(err));
      stream.emit("connect");
    })
    .catch((err) => {
      console.error(`[SOCKS] ${host}:${port} failed:`, err.message);
      stream.destroy(err);
    });

  return stream;
}

net.createConnection = proxiedConnect;
net.connect = proxiedConnect;

const { server: wisp } = await import("@mercuryworkshop/wisp-js/server");

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Wisp server running");
});

server.on("upgrade", (req, socket, head) => {
  console.log("[WISP] upgrade:", req.url);
  wisp.routeRequest(req, socket, head);
});

const PORT = process.env.SERVER_PORT || process.env.PORT || 9573;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Wisp server listening on port ${PORT}`);
});
import http from "node:http";
import net from "node:net";
import { Duplex } from "node:stream";
import { SocksClient } from "socks";

const PROXY_HOST = "104.239.107.47";
const PROXY_PORT = 5699;
const PROXY_USER = process.env.PROXY_USER || "";
const PROXY_PASS = process.env.PROXY_PASS || "";

const origCreateConnection = net.createConnection;
function proxiedConnect(...args) {
  const opts = typeof args[0] === "object" ? args[0] : { port: args[0], host: args[1] };
  const host = opts?.host;
  const port = Number(opts?.port);

  if (!host || !port || host === PROXY_HOST || host === "127.0.0.1" || host === "localhost") {
    return origCreateConnection.apply(net, args);
  }

  let realSocket = null;
  const pendingWrites = [];

  const stream = new Duplex({
    read() {},
    write(chunk, enc, cb) {
      if (realSocket) return realSocket.write(chunk, enc, cb);
      pendingWrites.push([chunk, enc, cb]);
    },
    final(cb) {
      if (realSocket) return realSocket.end(cb);
      pendingWrites.push([null, null, cb]);
    },
  });

  stream.setNoDelay = () => stream;
  stream.setKeepAlive = () => stream;
  stream.ref = () => stream;
  stream.unref = () => stream;
  stream.address = () => ({});

  SocksClient.createConnection({
    proxy: {
      host: PROXY_HOST,
      port: PROXY_PORT,
      type: 5,
      ...(PROXY_USER ? { userId: PROXY_USER, password: PROXY_PASS } : {}),
    },
    command: "connect",
    destination: { host, port },
  })
    .then(({ socket }) => {
      realSocket = socket;
      for (const [chunk, enc, cb] of pendingWrites) {
        if (chunk === null) socket.end(cb);
        else socket.write(chunk, enc, cb);
      }
      pendingWrites.length = 0;
      socket.on("data", (d) => stream.push(d));
      socket.on("end", () => stream.push(null));
      socket.on("error", (err) => stream.destroy(err));
      stream.emit("connect");
    })
    .catch((err) => {
      console.error(`[SOCKS] ${host}:${port} failed:`, err.message);
      stream.destroy(err);
    });

  return stream;
}

net.createConnection = proxiedConnect;
net.connect = proxiedConnect;

const { server: wisp } = await import("@mercuryworkshop/wisp-js/server");

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Wisp server running");
});

server.on("upgrade", (req, socket, head) => {
  console.log("[WISP] upgrade:", req.url);
  wisp.routeRequest(req, socket, head);
});

const PORT = process.env.SERVER_PORT || process.env.PORT || 9573;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Wisp server listening on port ${PORT}`);
});
