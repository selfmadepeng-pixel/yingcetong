'use client';

import { Bell, BookOpenCheck, BrainCircuit, Compass, FileText, GraduationCap, LibraryBig, LogOut, Menu, NotebookTabs, Route } from 'lucide-react';
import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from '@/lib/client/navigation';
import { useApp } from '@/lib/client/store';

const studentLinks = [
  { to: '/student', label: '实训闯关', icon: Compass },
  { to: '/student/review', label: '复盘与成长', icon: NotebookTabs },
];

const teacherLinks = [
  { to: '/teacher', label: '教学工作台', icon: GraduationCap, paths: ['/teacher', '/teacher/courses', '/teacher/submissions', '/teacher/lecture', '/teacher/analytics'] },
  { to: '/teacher/route', label: '实训航线', icon: Route, paths: ['/teacher/route'] },
  { to: '/teacher/cases', label: '案例与知识', icon: LibraryBig, paths: ['/teacher/cases', '/teacher/knowledge'] },
  { to: '/teacher/report', label: '报告中心', icon: FileText, paths: ['/teacher/report'] },
];

export function AppShell({ role, children }: { role: 'student' | 'teacher'; children: ReactNode }) {
  const app = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const isTrainingSelection = role === 'student' && location.pathname === '/student';
  const lastCaseRouteRef = useRef<string | null>(null);

  useEffect(() => {
    if (location.pathname.startsWith('/student/case/')) {
      lastCaseRouteRef.current = location.pathname;
    }
  }, [location.pathname]);

  const handleTrainingClick = (e: MouseEvent) => {
    if (location.pathname === '/student/review' && lastCaseRouteRef.current) {
      e.preventDefault();
      navigate(lastCaseRouteRef.current);
    }
  };
  return (
    <div className={`app-shell ${role}${isTrainingSelection ? ' training-selection' : ''}`}>
      <aside className="sidebar">
        <Link className="shell-brand" to={role === 'student' ? '/student' : '/teacher'} aria-label="影策通首页"><span className="brand-mark">影</span><span className="brand-name">影策通</span></Link>
        <nav aria-label={role === 'student' ? '学生导航' : '教师导航'}>
          {role === 'student'
            ? studentLinks.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} onClick={to === '/student' ? handleTrainingClick : undefined}><Icon /><span>{label}</span></NavLink>)
            : teacherLinks.map(({ to, label, icon: Icon, paths }) => {
              const active = paths.some((path) => location.pathname === path || (path !== '/teacher' && location.pathname.startsWith(`${path}/`)));
              return <Link key={to} to={to} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined}><Icon /><span>{label}</span></Link>;
            })}
        </nav>
        <button className="sidebar-exit" onClick={() => { app.logout(); navigate('/'); }}><LogOut /><span>退出登录</span></button>
      </aside>
      <div className="shell-main">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="打开导航"><Menu /></button>
          <div className="course-switch"><BookOpenCheck /><span>医学影像综合实训</span></div>
          <div className="top-actions">
            <NavLink className="icon-button notification-button" to="/notifications" aria-label="通知"><Bell />{!app.notificationsRead && <span className="notification-dot" />}</NavLink>
            <NavLink className="user-chip" to="/settings"><span className="avatar">{role === 'student' ? '林' : '刘'}</span><span><strong>{app.user?.name}</strong><small>{role === 'student' ? '影像技术 2024 级' : '课程负责人'}</small></span></NavLink>
          </div>
        </header>
        <div className={`page-scroll${isTrainingSelection ? '' : ' illustrated-background'}`}>{children}</div>
      </div>
      {role === 'student' && <nav className="bottom-nav" aria-label="移动端学生导航">{studentLinks.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} onClick={to === '/student' ? handleTrainingClick : undefined}><Icon /><span>{label}</span></NavLink>)}</nav>}
    </div>
  );
}

export function EmptyPage({ title, description }: { title: string; description: string }) {
  return <main className="page"><div className="page-heading"><div><p className="eyebrow">影策通 V1</p><h1>{title}</h1><p>{description}</p></div></div><section className="empty-state"><BrainCircuit /><h2>页面功能正在本地数据层运行</h2><p>当前为可替换服务边界的演示实现。</p></section></main>;
}
