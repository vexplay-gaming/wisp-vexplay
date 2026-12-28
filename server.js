import http from "node:http";
import net from "node:net";
import { SocksClient } from "socks";
import { server as wisp } from "@mercuryworkshop/wisp-js/server";

const PROXY_HOST = "104.239.107.47";
const PROXY_PORT = 5699;
const PROXY_USER = process.env.PROXY_USER || "";
const PROXY_PASS = process.env.PROXY_PASS || "";

const origCreateConnection = net.createConnection;
function proxiedConnect(...args) {
  const opts = typeof args[0] === "object" ? args[0] : { port: args[0], host: args[1] };
  const host = opts?.host;
  const port = Number(opts?.port);

  // Don't proxy local/loopback or the proxy itself
  if (!host || !port || host === PROXY_HOST || host === "127.0.0.1" || host === "localhost") {
    return origCreateConnection.apply(net, args);
  }

  const proxySocket = new net.Socket();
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
      socket.on("data", (d) => proxySocket.push(d));
      socket.on("end", () => proxySocket.push(null));
      socket.on("error", (err) => proxySocket.destroy(err));
      proxySocket._write = (chunk, _enc, cb) => socket.write(chunk, cb);
      proxySocket._final = (cb) => socket.end(cb);
      proxySocket.emit("connect");
    })
    .catch((err) => proxySocket.destroy(err));

  return proxySocket;
}

net.createConnection = proxiedConnect;
net.connect = proxiedConnect;

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Wisp server running");
});

server.on("upgrade", (req, socket, head) => {
  wisp.routeRequest(req, socket, head);
});

const PORT = process.env.SERVER_PORT || process.env.PORT || 9573;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Wisp server listening on port ${PORT}`);
});
