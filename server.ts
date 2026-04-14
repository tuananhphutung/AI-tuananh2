import express from "express";
import { createServer as createViteServer } from "vite";
import { createServer } from "http";
import { Server } from "socket.io";
import { Client } from "ssh2";
import path from "path";

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });
  
  const PORT = 3000;

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", mode: "FULL_STACK_ULTIMATE" });
  });

  // WebSocket for SSH Terminal
  io.on("connection", (socket) => {
    console.log("Client connected to Neural Bridge");
    let sshClient: Client | null = null;
    let stream: any = null;

    socket.on("ssh_connect", (credentials) => {
      console.log("Initiating SSH connection to:", credentials.host);
      sshClient = new Client();
      
      sshClient.on("ready", () => {
        socket.emit("ssh_data", "\\r\\n*** NEURAL BRIDGE ESTABLISHED ***\\r\\n");
        socket.emit("ssh_data", `*** CONNECTED TO ${credentials.host} ***\\r\\n\\r\\n`);
        
        sshClient!.shell((err, s) => {
          if (err) {
            socket.emit("ssh_error", "Shell error: " + err.message);
            return;
          }
          stream = s;
          
          stream.on("close", () => {
            socket.emit("ssh_data", "\\r\\n*** NEURAL BRIDGE DISCONNECTED ***\\r\\n");
            sshClient!.end();
          }).on("data", (data: Buffer) => {
            socket.emit("ssh_data", data.toString("utf-8"));
          });
        });
      }).on("error", (err) => {
        socket.emit("ssh_error", "Connection error: " + err.message);
      }).connect({
        host: credentials.host,
        port: credentials.port || 22,
        username: credentials.username,
        password: credentials.password,
        readyTimeout: 10000
      });
    });

    socket.on("ssh_data", (data) => {
      if (stream) {
        stream.write(data);
      }
    });

    socket.on("ai_ssh_command", (command) => {
      if (stream) {
        console.log("AI executing command in interactive shell:", command);
        stream.write(command + "\n");
      }
    });

    socket.on("ai_execute", ({ credentials, command, messageId }) => {
      console.log("AI executing standalone command:", command, "on", credentials.host);
      const conn = new Client();
      conn.on('ready', () => {
        conn.exec(command, (err, execStream) => {
          if (err) {
            socket.emit("ai_execute_error", { messageId, error: err.message });
            conn.end();
            return;
          }
          execStream.on('close', (code, signal) => {
            socket.emit("ai_execute_close", { messageId, code });
            conn.end();
          }).on('data', (data: Buffer) => {
            socket.emit("ai_execute_data", { messageId, data: data.toString('utf-8') });
          }).stderr.on('data', (data: Buffer) => {
            socket.emit("ai_execute_data", { messageId, data: data.toString('utf-8') });
          });
        });
      }).on('error', (err) => {
        socket.emit("ai_execute_error", { messageId, error: err.message });
      }).connect({
        host: credentials.host,
        port: credentials.port || 22,
        username: credentials.username,
        password: credentials.password,
        readyTimeout: 10000
      });
    });

    socket.on("disconnect", () => {
      console.log("Client disconnected");
      if (sshClient) {
        sshClient.end();
      }
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Ultimate Neural Server running on http://localhost:${PORT}`);
  });
}

startServer();
