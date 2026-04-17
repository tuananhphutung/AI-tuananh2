import express from "express";
import { createServer as createViteServer } from "vite";
import cors from "cors";
import path from "path";
import fs from "fs";

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '50mb' }));
  app.use(cors());
  const PORT = 3000;

  // Endpoint to create files magically triggered by the Frontend GenAI calls
  app.post("/api/create-file", async (req, res) => {
    try {
      const { filename, content } = req.body;
      if (!filename || !content) {
        return res.status(400).json({ success: false, message: "Missing filename or content" });
      }

      const filepath = path.join(process.cwd(), filename);
      fs.writeFileSync(filepath, content, 'utf8');
      
      res.json({ success: true, message: `Tạo thành công file: ${filename} trong thư mục gốc.` });
    } catch (error: any) {
      console.error("GENESIS FILE ERROR:", error.message || error);
      res.status(500).json({ success: false, message: "Lỗi ghi file Server: " + (error.message || "Unknown error") });
    }
  });

  // Vite integration for production / development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in prod
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Genesis Voice Server running on http://localhost:${PORT} (Omnipresent Mode)`);
  });
}

startServer();
