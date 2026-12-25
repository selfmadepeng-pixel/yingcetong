# 部署说明

工程为 Next.js 16 常驻服务应用（页面 + `/api/chat` 接口同进程），端口由 `.preview` 的 `expose_port`（5000）或环境变量 `DEPLOY_RUN_PORT` 决定。

## 平台脚本

| 阶段 | 命令 |
| --- | --- |
| 预览构建 | `bash scripts/build.sh` |
| 预览启动 | `bash scripts/run.sh` |
| 部署构建 | `bash scripts/deploy_build.sh` |
| 部署运行 | `bash scripts/deploy_run.sh` |

- 构建：`pnpm install` → `pnpm import:cases` → `next build`
- 运行：`next start --hostname 0.0.0.0 --port <PORT>`
- Node.js：20 或更高版本（`.coze` 声明 `nodejs-24`）

## 演示账号

- 学生：`student` / `123`
- 教师：`teacher` / `123`

## 环境变量

除端口外无需额外配置；AI 助手的模型调用凭据由 `coze-coding-dev-sdk` 从请求头透传获取。
