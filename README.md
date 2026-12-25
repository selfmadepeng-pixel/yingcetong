# 影策通

医学影像技术专业 AI 实习实训平台。覆盖全局页、学生端实训闯关（S01-S09）、教师端教学管理（T01-T09），内置 63 个医学影像实训案例，并带 AI 教学助手。

## 技术栈

| 层 | 选型 |
| --- | --- |
| 框架 | Next.js 16（App Router / React 19 / Turbopack） |
| 语言 | TypeScript |
| 样式 | 原生 CSS（`src/app/globals.css`） |
| 图表 | recharts |
| 大模型 | coze-coding-dev-sdk（豆包 `doubao-seed-2-0-lite-260215`，SSE 流式） |
| 测试 | vitest + @testing-library/react |
| 包管理 | pnpm |

## 目录结构

```
src/
├── app/                     # Next.js 路由（页面 + /api/chat 路由处理器）
│   ├── layout.tsx           # 根布局，挂载 AppProvider
│   ├── globals.css          # 全局样式
│   ├── api/chat/route.ts    # AI 助手 SSE 流式接口
│   ├── student/             # 学生端（layout 内含角色守卫 + AppShell）
│   └── teacher/             # 教师端（同上）
├── views/                   # 页面实现（Login / StudentPages / TeacherPages / ReportPages / GlobalPages）
├── components/              # AppShell、AIAssistant、场景交互组件
├── lib/
│   ├── client/              # 浏览器侧：store（localStorage 持久化）、navigation（路由适配层）
│   ├── domain/              # 纯业务逻辑：logic、report、mockData、scenario 场景引擎
│   └── server/              # 服务端：llm（提示词构造、入参校验、限流）
└── data/cases.generated.json # 由 content/cases.md 生成
```

## 本地运行

需要 Node.js 20+ 与 pnpm。

```bash
pnpm install
pnpm dev          # http://localhost:5000
```

演示凭据：

- 学生端：`student` / `123`
- 教师端：`teacher` / `123`

## 常用命令

```bash
pnpm import:cases   # 从 content/cases.md 生成案例 JSON（校验必须为 63 个）
pnpm typecheck      # tsc --noEmit
pnpm test           # vitest
pnpm build          # next build
pnpm start          # next start
```

## AI 教学助手

前端 `src/components/AIAssistant.tsx` → `POST /api/chat`（`src/app/api/chat/route.ts`）→ `src/lib/server/llm.ts`。
接口以 SSE 返回增量文本；服务端只接受 `user` / `assistant` 角色，限制单条消息长度、会话条数与请求频率，并把当前案例上下文注入系统提示词。

## 数据与演示边界

- 目前没有数据库：登录态、草稿与提交记录保存在浏览器 localStorage（key `yingcetong-v1`）。
- 教师端展示的学员与提交数据来自 `src/lib/domain/mockData.ts`，与学生端本地产生的真实提交尚未打通。
- 账号为固定演示凭据，未接入真实认证；不含患者级诊疗结论，也不伪造 DICOM 查看器。
