# 影策通 (yingcetong)

## 项目概述

医学影像 AI 实习实训平台。包含学生端（实训闯关 + 复盘与成长）和教师端（教学工作台 / 案例库 / 报告中心），内置 63 个医学影像实训案例。Next.js App Router 全栈：页面与 `/api/chat`（AI 教学助手，SSE 流式）在同一进程，模型调用走 coze-coding-dev-sdk 的豆包大模型。

## 技术栈

- **框架**: Next.js 16（App Router / Turbopack）+ React 19 + TypeScript 7
- **路由**: `src/app/**/page.tsx` 文件路由；页面实现集中在 `src/views/`
- **样式**: 原生 CSS（`src/app/globals.css`）
- **图表**: recharts
- **后端**: `src/app/api/chat/route.ts`（Route Handler，nodejs runtime）+ `src/lib/server/llm.ts`
- **测试**: vitest + jsdom（配置在 `vitest.config.ts`，用例在 `src/test/`）
- **包管理器**: pnpm
- **运行时**: Node.js 20+

## 目录结构

```
/workspace/projects/
├── content/cases.md            # 63 个实训案例源数据
├── scripts/
│   ├── import-cases.mjs        # 从 cases.md 生成 JSON 数据
│   ├── build.sh                # 预览构建（安装依赖 + 导入案例）
│   ├── run.sh                  # 预览启动（next dev，端口读 .preview）
│   ├── deploy_build.sh         # 部署构建（安装 + 导入 + next build）
│   └── deploy_run.sh           # 部署运行（next start）
├── public/assets/              # 对外静态图片（CT 影像、背景图）
├── src/
│   ├── app/                    # 路由层
│   │   ├── layout.tsx          # 根布局（挂 AppProvider + globals.css）
│   │   ├── globals.css         # 全局样式
│   │   ├── api/chat/route.ts   # AI 助手 SSE 接口
│   │   ├── student/            # 学生端路由 + layout（角色守卫 + AppShell）
│   │   └── teacher/            # 教师端路由 + layout（角色守卫 + AppShell）
│   ├── views/                  # 页面实现（Login/GlobalPages/StudentPages/TeacherPages/ReportPages）
│   ├── components/             # AppShell、RequireAuth、AIAssistant、scenario/*
│   ├── lib/
│   │   ├── client/             # store.tsx（localStorage 持久化）、navigation.tsx（路由适配层）
│   │   ├── domain/             # logic.ts、report.ts、mockData.ts、types.ts、scenario/
│   │   └── server/             # llm.ts（提示词构造、入参校验、限流、模型客户端）
│   ├── data/                   # cases.generated.json
│   └── test/                   # vitest setup 与用例
├── .coze / .preview            # 平台配置 / 预览端口
├── next.config.ts
└── tsconfig.json               # 路径别名 @/* → src/*
```

## 关键入口 / 核心模块

- **入口**: `src/app/layout.tsx` → 各路由 `page.tsx` → `src/views/*`
- **路由适配层**: `src/lib/client/navigation.tsx` 导出 `Link/useNavigate/useParams/useLocation/Navigate/NavLink`，API 形态与 react-router 一致，页面代码无需感知 Next 路由差异（`to` 即 `href`）
- **案例数据**: `content/cases.md` → `scripts/import-cases.mjs` → `src/data/cases.generated.json`
- **场景引擎**: `src/lib/domain/scenario/` 负责 63 个案例的场景生成与交互；`engine.ts` 管状态机与证据
- **角色守卫**: `src/app/student/layout.tsx` / `src/app/teacher/layout.tsx` 内，依赖 `useApp().hydrated` 避免 SSR 水合不一致
- **报告系统**: `src/lib/domain/report.ts` → `src/views/ReportPages.tsx`（`ClassReportView` / `StudentReportView` 均含雷达图）
- **学生端个人报告**: `/student/review` 内复用 `StudentReportView`
- **AI 助手**: `src/components/AIAssistant.tsx` → `POST /api/chat` → `src/lib/server/llm.ts` → coze-coding-dev-sdk
- **演示学生数据**: 两处数据源——`src/lib/domain/report.ts` 的 `DEMO_STUDENTS`（26 人，"某同学"命名）与 `src/lib/domain/mockData.ts` 的 `STUDENT_DEFS`（全名命名，下游 submissions/caseStats/overview 动态派生）；调整人数两处都要改

## 运行与预览

- **预览**: `bash scripts/run.sh`（`next dev --hostname 0.0.0.0 --port <expose_port>`）
- **构建**: `pnpm build`（`next build`，prebuild 自动 `import:cases`）
- **启动**: `pnpm start`（`next start`，端口取 `PORT`）
- **测试**: `pnpm test`；**类型检查**: `pnpm typecheck`
- **演示账号**: 学生 `student/123`，教师 `teacher/123`

## 部署

- **构建**: `bash scripts/deploy_build.sh`（`pnpm install` + `import:cases` + `next build`）
- **运行**: `bash scripts/deploy_run.sh`（`next start --hostname 0.0.0.0 --port ${DEPLOY_RUN_PORT:-5000}`）
- **部署类型**: service / web（单进程同时提供页面与 `/api/chat`）

## 用户偏好与长期约束

- 包管理器仅使用 pnpm
- 端口从 `.preview` 读取，不硬编码
- 改动以最小必要为原则，不顺手重构无关代码

## 常见问题和预防

- 目录名不要用 `src/pages`：Next 会当成 Pages Router，页面实现统一放 `src/views`
- 页面与组件文件首行必须有 `'use client'`；服务端专用逻辑放 `src/lib/server`
- localStorage 只在 `useEffect` 中读取（`AppProvider` 用 `hydrated` 标记），否则会 SSR 水合不一致
- `/api/chat` 只接受 `user` / `assistant` 角色，服务端已做长度、条数与频率限制，不要放开
- 案例总数必须为 63，import 脚本会校验
- 报告模拟分数统一走 `generateScore`（clamp 30-100，维度分以 base-3 为中心 ±8 波动）；`hashCode` 带 xorshift 混淆，勿绕过或改回朴素 hash
- 关卡解锁按「本章节前置关卡全部通过」判断（`getLevelState` 的 `prerequisiteCaseIds`），不要退回用已过关总数比较
- `next.config.ts` 已关闭 `agentRules` / `experimental.agentUpgrade`，防止 Next CLI 往 AGENTS.md 追加内容
- CSS 变量以 `:root` 主变量为准（`--border`/`--primary`/`--text-primary` 等）；`--line`/`--teal`/`--text`/`--bg-card` 是历史别名，已在 `:root` 补定义，新代码统一用主变量
