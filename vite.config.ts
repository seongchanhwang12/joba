import { defineConfig, type Plugin } from "vite";

const manifestPlugin = (): Plugin => ({
  name: "joba-manifest",
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "manifest.json",
      source: JSON.stringify(
        {
          manifest_version: 3,
          name: "Joba",
          description: "Job을 잡는 AI 취업 펫",
          version: "0.1.0",
          action: {
            default_title: "Joba",
            default_popup: "popup.html"
          },
          permissions: ["activeTab", "storage"],
          commands: {
            "toggle-joba": {
              suggested_key: {
                default: "Alt+J",
                mac: "Alt+J"
              },
              description: "Show or hide Joba"
            }
          },
          web_accessible_resources: [
            {
              resources: ["pet/*"],
              matches: ["<all_urls>"]
            }
          ],
          background: {
            service_worker: "background.js",
            type: "module"
          },
          content_scripts: [
            {
              matches: ["<all_urls>"],
              js: ["content.js"],
              run_at: "document_idle"
            }
          ]
        },
        null,
        2
      )
    });
  }
});

export default defineConfig({
  plugins: [manifestPlugin()],
  publicDir: "src/assets",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        background: "src/extension/background/background.ts",
        content: "src/extension/content/content.ts",
        popup: "popup.html"
      },
      output: {
        entryFileNames: "[name].js",
        chunkFileNames: "[name].js",
        assetFileNames: "[name][extname]"
      }
    }
  }
});
