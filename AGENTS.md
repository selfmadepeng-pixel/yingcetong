# 影策通 (yingcetong)

## 项目概述

医学影像 AI 实习实训平台。包含学生端（S01-S09 实训闯关）和教师端（T01-T09 教学管理），内置 63 个医学影像实训案例。前端 React SPA + Express 后端 API（AI 助手聊天），通过 coze-coding-dev-sdk 调用豆包大模型。

## 技术栈

- **前端**: Vite 8 + React 19 + TypeScript 7 + react-router-dom 7 + recharts 3 + lucide-react
- **后端**: Express 5 + coze-coding-dev-sdk（豆包大模型 LLM）
- **样式**: 原生 CSS（index.css）
- **测试**: vitest + @testing-library/react
- **包管理器**: pnpm
- **运行时**: Node.js 20+

## 目录结构

```
/workspace/projects/
├── content/cases.md          # 63 个实训案例源数据
├── scripts/
│   ├── import-cases.mjs      # 从 cases.md 生成 JSON 数据
│   ├── build.sh              # 预览构建（安装依赖 + 导入案例）
│   ├── run.sh                # 预览启动（vite dev server）
│   ├── deploy_build.sh       # 部署构建（安装 + 导入 + vite build）
│   └── deploy_run.sh         # 部署运行（tsx server/index.ts）
├── server/
│   └── index.ts              # Express API 服务器（/api/chat LLM 端点 + 静态文件）
├── src/
│   ├── main.tsx              # 应用入口
│   ├── App.tsx               # 路由与角色守卫
│   ├── index.css             # 全局样式
│   ├── types.ts              # 类型定义
│   ├── components/           # 通用组件
│   ├── data/                 # 数据文件（含 cases.generated.json）
│   ├── lib/                  # 工具函数
│   ├── pages/                # 页面组件（学生端/教师端）
│   ├── scenario/             # 场景引擎
│   └── test/                 # 测试配置
├── .coze                     # 平台配置
├── .preview                  # 预览端口配置
└── vite.config.ts            # Vite 配置
```

## 关键入口 / 核心模块

- **入口**: `src/main.tsx` → `src/App.tsx`
- **案例数据**: `content/cases.md` → `scripts/import-cases.mjs` → `src/data/cases.generated.json`
- **场景引擎**: `src/scenario/` 负责 63 个案例的场景生成与交互
- **角色路由**: 学生端 `/student/*`，教师端 `/teacher/*`，路由守卫在 `App.tsx`
- **报告系统**: `src/lib/report.ts` 报告数据生成 → `src/pages/ReportPages.tsx` 报告页面（班级画像 + 个人报告）
- **教师端报告路由**: `/teacher/report`（报告中心）、`/teacher/report/:caseId`（班级/个人报告）
- **学生端个人报告**: `/student/review`（复盘与成长）内"我的个人报告"折叠区，复用 `ReportPages.tsx` 导出的 `StudentReportView`（与教师端同一可视化组件，两端样式与结构保持一致）；基于最近一次实训案例生成，无实训记录时按默认案例走 seed 兜底数据
- **AI 助手**: `src/components/AIAssistant.tsx` 聊天面板 → `server/index.ts` `/api/chat` SSE 流式端点 → coze-coding-dev-sdk 调用豆包模型
- **演示学生数据**: 共 26 人，两处数据源——`src/lib/report.ts` 的 `DEMO_STUDENTS`（报告中心，"某同学"命名，人数由 `DEMO_STUDENTS.length` 驱动）和 `src/lib/mockData.ts` 的 `STUDENT_DEFS`（教学驾驶舱/课程成员/学习分析，全名命名，下游 submissions/caseStats/overview 全部动态派生）；调整人数时两处都要改

## 运行与预览

- **预览**: `bash scripts/run.sh`（同时启动 tsx API 服务器 :3001 + Vite dev server :5000）
- **构建**: `pnpm build`（tsc + vite build，产物在 `dist/`）
- **测试**: `pnpm test`（vitest）
- **类型检查**: `pnpm typecheck`
- **演示账号**: 学生 `student/123`，教师 `teacher/123`

## 部署

- **构建**: `bash scripts/deploy_build.sh`（安装依赖 + 导入案例 + vite build）
- **运行**: `bash scripts/deploy_run.sh`（tsx server/index.ts，Express 同时提供 API 和静态文件）
- **部署类型**: service / web（Express 服务器承载前端静态文件 + /api/chat 端点）

## 用户偏好与长期约束

- 包管理器仅使用 pnpm
- 端口从 `.preview` 读取，不硬编码

## 常见问题和预防

- `pnpm dev` / `pnpm build` 前会自动执行 `import:cases`（predev/prebuild 钩子），确保案例数据最新
- 案例总数必须为 63，import 脚本会校验
- vite.config.ts 中不硬编码端口，由启动命令的 `--port` 参数控制
- handoffScene 的 evidenceMapping 已设为空数组，避免交接说明重复映射到所有能力维度
- 学生端结果页使用 competencyData 从 processEvidence 计算各维度得分，不再均匀分配
- 报告模拟分数统一走 `generateScore`（clamp 30-100，维度分以 base-3 为中心 ±8 波动）；`hashCode` 带 xorshift 混淆，勿绕过或改回朴素 hash（相邻 seed 会聚集导致各维度同分甚至超 100）
- Express 5 不支持 `app.get('*')` 通配符路由，使用 `app.use()` 作为 SPA 回退
- AI 助手使用 SSE 流式响应，前端通过 Vite proxy `/api` → `localhost:3001` 转发到 Express
- CSS 变量以 `:root` 主变量为准（`--border`/`--primary`/`--text-primary` 等）；`--line`/`--teal`/`--text`/`--bg-card` 是历史别名，已在 `:root` 补定义，新代码统一用主变量
