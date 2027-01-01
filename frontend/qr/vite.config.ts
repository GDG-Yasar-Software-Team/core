import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	plugins: [react()],
	server: {
		port: 3002,
		open: true,
	},
	build: {
		outDir: "dist",
		sourcemap: "hidden",
	},
});
