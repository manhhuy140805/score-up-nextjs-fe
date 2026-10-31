#!/usr/bin/env node
const { loadEnvConfig } = require("@next/env");
const { spawn } = require("child_process");

// 1. Tải cấu hình biến môi trường từ .env / .env.local theo chuẩn Next.js
loadEnvConfig(process.cwd());

// 2. Lấy PORT từ biến môi trường (mặc định 3000 nếu chưa khai báo)
const port = process.env.PORT || "3000";

// 3. Phân tích command ('dev' | 'start') và các cờ tùy chọn
const args = process.argv.slice(2);
const command = args[0] || "dev";
const extraArgs = args.slice(1);

// Kiểm tra xem người dùng có truyền cờ port thủ công (-p hoặc --port) không
const hasExplicitPort = extraArgs.some(
  (arg) => arg === "-p" || arg === "--port" || arg.startsWith("--port="),
);

const finalArgs = hasExplicitPort
  ? [command, ...extraArgs]
  : [command, "-p", port, ...extraArgs];

const nextBin = require.resolve("next/dist/bin/next");

// 4. Thực thi Next.js với cổng cấu hình từ .env
const child = spawn(process.execPath, [nextBin, ...finalArgs], {
  stdio: "inherit",
  env: {
    ...process.env,
    PORT: port,
  },
});

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 0);
  }
});
