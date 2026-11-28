import { defineConfig, loadEnv, type Connect, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { handleChat } from "./server/chat.ts";
import { handleSpeak } from "./server/speak.ts";
import { handleDescribe } from "./server/describe.ts";

const ROUTES: Record<string, typeof handleChat> = { "/api/chat": handleChat, "/api/speak": handleSpeak, "/api/describe": handleDescribe };

/**
 * Serves /api/chat and /api/speak from the dev and preview servers, so the AI demo talks to Gemini locally.
 * The key is read from .env.local on the server side and never reaches the browser bundle
 * (it has no VITE_ prefix).
 */
function chatApi(apiKey: string | undefined): Plugin {
  const middleware: Connect.NextHandleFunction = (req, res, next) => {
    const path = req.url?.split("?")[0] ?? "";
    const handle = ROUTES[path];
    if (!handle) return next();
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", async () => {
      const controller = new AbortController();
      res.on("close", () => controller.abort());
      try {
        const response = await handle(
          new Request(`http://localhost${path}`, {
            method: req.method,
            headers: { "content-type": req.headers["content-type"] ?? "" },
            body: req.method === "POST" ? Buffer.concat(chunks) : undefined,
            signal: controller.signal,
          }),
          apiKey,
        );
        res.statusCode = response.status;
        response.headers.forEach((value, key) => res.setHeader(key, value));
        if (response.body) for await (const chunk of response.body) res.write(chunk);
        res.end();
      } catch {
        if (!res.headersSent) res.statusCode = 500;
        res.end();
      }
    });
  };
  return {
    name: "amsal-chat-api",
    configureServer: (server) => void server.middlewares.use(middleware),
    configurePreviewServer: (server) => void server.middlewares.use(middleware),
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return { plugins: [react(), chatApi(env.GOOGLE_GENERATIVE_AI_API_KEY)], base: "./" };
});
