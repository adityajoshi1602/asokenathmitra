import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_ENV_PATH = path.resolve(__dirname, "..", ".env");

function readRootEnv() {
  const vars = {};
  if (!fs.existsSync(ROOT_ENV_PATH)) return vars;
  const lines = fs.readFileSync(ROOT_ENV_PATH, "utf-8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx > 0) {
      vars[trimmed.slice(0, eqIdx).trim()] = trimmed.slice(eqIdx + 1).trim();
    }
  }
  return vars;
}

async function verifyAdminToken(authHeader, envVars) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return { ok: false, status: 401, error: "Missing Bearer token" };
  }
  const supabaseUrl = envVars.SUPABASE_URL?.replace(/\/$/, "");
  const publishableKey = envVars.SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !publishableKey) {
    return { ok: false, status: 500, error: "Supabase server config missing" };
  }

  const res = await fetch(`${supabaseUrl}/rest/v1/rpc/is_admin`, {
    method: "POST",
    headers: {
      apikey: publishableKey,
      Authorization: authHeader,
      "Content-Type": "application/json",
    },
    body: "{}",
  });
  if (!res.ok) {
    return { ok: false, status: 401, error: "Invalid or expired session" };
  }
  const isAdmin = await res.json();
  if (isAdmin !== true) {
    return { ok: false, status: 403, error: "Admin privileges required" };
  }
  return { ok: true };
}

function imageKitAdminPlugin() {
  const attachMiddleware = (server) => {
    server.middlewares.use(async (req, res, next) => {
      if (req.url === "/api/imagekit-auth" && req.method === "POST") {
        try {
          const envVars = readRootEnv();
          const auth = await verifyAdminToken(req.headers.authorization, envVars);
          if (!auth.ok) {
            res.statusCode = auth.status;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: auth.error }));
            return;
          }

          const privateKey = envVars.IMAGEKIT_PRIVATE_KEY;
          const publicKey = envVars.IMAGEKIT_PUBLIC_KEY;
          const urlEndpoint = envVars.IMAGEKIT_URL_ENDPOINT;
          if (!privateKey || !publicKey || !urlEndpoint) {
            res.statusCode = 500;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: "ImageKit credentials missing in root .env" }));
            return;
          }

          const token = crypto.randomUUID();
          const expire = Math.floor(Date.now() / 1000) + 1800;
          const signature = crypto
            .createHmac("sha1", privateKey)
            .update(`${token}${expire}`)
            .digest("hex");

          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ token, expire, signature, publicKey, urlEndpoint }));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: err.message }));
        }
        return;
      }

      if (req.url?.startsWith("/api/imagekit-file/") && req.method === "DELETE") {
        try {
          const envVars = readRootEnv();
          const auth = await verifyAdminToken(req.headers.authorization, envVars);
          if (!auth.ok) {
            res.statusCode = auth.status;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: auth.error }));
            return;
          }

          const fileId = decodeURIComponent(req.url.replace("/api/imagekit-file/", "").split("?")[0]);
          const privateKey = envVars.IMAGEKIT_PRIVATE_KEY;
          const basic = Buffer.from(`${privateKey}:`).toString("base64");
          const ikRes = await fetch(`https://api.imagekit.io/v1/files/${encodeURIComponent(fileId)}`, {
            method: "DELETE",
            headers: { Authorization: `Basic ${basic}` },
          });

          if (!ikRes.ok && ikRes.status !== 404) {
            const errTxt = await ikRes.text();
            res.statusCode = ikRes.status;
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ error: errTxt || "ImageKit delete failed" }));
            return;
          }

          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ ok: true }));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: err.message }));
        }
        return;
      }

      next();
    });
  };

  return {
    name: "imagekit-admin-auth",
    configureServer: attachMiddleware,
    configurePreviewServer: attachMiddleware,
  };
}

export default defineConfig({
  plugins: [react(), imageKitAdminPlugin()],
  base: process.env.VITE_BASE_PATH || "/",
});
