'use client';

import { ArrowLeft, Bell, CheckCheck, LockKeyhole, Settings2 } from 'lucide-react';
import { Link } from '@/lib/client/navigation';
import { useApp } from '@/lib/client/store';

export function ForgotPage() {
  return <main className="simple-page"><Link to="/" className="back-link"><ArrowLeft />返回登录</Link><form className="simple-form"><LockKeyhole /><h1>找回密码</h1><p>输入学号或工号，系统会通过已登记方式发送重置指引。</p><label>学号 / 工号<input /></label><button className="button primary">发送重置指引</button><p className="demo-note">无论账号是否存在，页面都会使用相同反馈。</p></form></main>;
}

export function NotificationsPage() {
  const app = useApp();
  return <main className="page"><div className="page-heading"><div><p className="eyebrow">全局消息</p><h1>通知中心</h1><p>任务、评分和课程变更集中在这里。</p></div><button className="button secondary" onClick={app.markNotificationsRead}><CheckCheck />全部已读</button></div><div className="list-panel"><article><Bell /><div><strong>案例 03 的 AI 初评已完成</strong><p>得分与安全项结果已生成，可以进入复盘。</p><small>10 分钟前</small></div></article><article><Bell /><div><strong>本周实训任务已发布</strong><p>胸部与循环模块新增 2 项必修任务。</p><small>昨天</small></div></article></div></main>;
}

export function SettingsPage() {
  const app = useApp();
  return <main className="page"><div className="page-heading"><div><p className="eyebrow">账号与偏好</p><h1>个人设置</h1><p>管理显示信息、通知和当前身份。</p></div></div><section className="settings-band"><Settings2 /><div><h2>{app.user?.name ?? '演示用户'}</h2><p>{app.user?.account ?? '未登录'} · {app.user?.role === 'teacher' ? '教师' : '学生'}</p></div><label className="check"><input type="checkbox" defaultChecked />接收站内任务提醒</label></section></main>;
}

