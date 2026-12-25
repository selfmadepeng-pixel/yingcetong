'use client';

import { AlertTriangle, ArrowLeft, ArrowRight, BarChart3, BookOpenCheck, Bot, CalendarDays, Check, CheckCircle2, ChevronRight, CircleAlert, ClipboardCheck, Clock3, Database, Download, FileCheck2, FileText, Filter, GripVertical, Info, LibraryBig, ListChecks, LockKeyhole, MessageSquareText, MoreHorizontal, Plus, RefreshCw, Route, Save, Search, Settings2, ShieldAlert, Sparkles, Upload, UserRoundCheck, Users, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from '@/lib/client/navigation';
import casesData from '@/data/cases.generated.json';
import { useApp } from '@/lib/client/store';
import { isReviewPublishable } from '@/lib/domain/logic';
import { mockStudents, mockSubmissions, mockCaseStats, mockOverview } from '@/lib/domain/mockData';
import type { TrainingCase } from '@/lib/domain/types';

const cases = casesData as TrainingCase[];
const modules = ['序章', '头颈与神经', '胸部与循环', '腹部与消化', '泌尿生殖与妇产', '骨肌与软组织', '综合挑战'];

const demoSubmissions = mockSubmissions.map((s) => ({
  id: s.id, student: s.student, caseId: s.caseId, title: s.caseTitle,
  score: s.score, state: s.state, risk: s.risk, submittedAt: s.submittedAt,
  module: s.module, attempts: s.attempts, duration: s.duration, safetyPassed: s.safetyPassed, passed: s.passed,
}));

const initialStudents = mockStudents.map((s) => ({
  name: s.name,
  number: s.id,
  group: s.group,
  active: true,
  recent: s.lastActive,
}));

const collaborators = [
  { name: '张老师', role: '案例与实训航线', group: '影像 2401', recent: '今天 09:18' },
  { name: '陈老师', role: '提交复核与讲评', group: '影像 2401', recent: '昨天 16:42' },
  { name: '王老师', role: '知识库维护', group: '影像 2402', recent: '3 天前' },
];

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  const teachingSection = title === '教学驾驶舱' ? 'overview' : title === '课程与成员' ? 'courses' : title === '学生提交与评分复核' || title === '课堂讲评' ? 'submissions' : title === '学习分析' ? 'analytics' : null;
  const resourceSection = title === '案例库' ? 'cases' : title === '知识库与智能体设置' ? 'knowledge' : null;
  return <><div className="page-heading teacher-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div>{action}</div>{teachingSection && <TeacherAreaTabs active={teachingSection} />}{resourceSection && <ResourceAreaTabs active={resourceSection} />}</>;
}

function TeacherAreaTabs({ active }: { active: 'overview' | 'courses' | 'submissions' | 'analytics' }) {
  const tabs = [
    { id: 'overview', to: '/teacher', label: '教学概览' },
    { id: 'courses', to: '/teacher/courses', label: '课程成员' },
    { id: 'submissions', to: '/teacher/submissions', label: '提交讲评' },
    { id: 'analytics', to: '/teacher/analytics', label: '学习分析' },
  ] as const;
  return <nav className="teacher-area-tabs" aria-label="教学工作台分区">{tabs.map((tab) => <Link key={tab.id} to={tab.to} className={tab.id === active ? 'active' : ''} aria-current={tab.id === active ? 'page' : undefined}>{tab.label}</Link>)}</nav>;
}

function ResourceAreaTabs({ active }: { active: 'cases' | 'knowledge' }) {
  return <nav className="teacher-area-tabs" aria-label="案例与知识分区"><Link to="/teacher/cases" className={active === 'cases' ? 'active' : ''} aria-current={active === 'cases' ? 'page' : undefined}>案例库</Link><Link to="/teacher/knowledge" className={active === 'knowledge' ? 'active' : ''} aria-current={active === 'knowledge' ? 'page' : undefined}>知识与智能体</Link></nav>;
}

export function TeacherDashboardPage() {
  return <main className="page teacher-page"><PageHeading eyebrow="课程总览 · 更新于 10:32" title="教学驾驶舱" description="优先处理待复核与关键安全风险，再查看课程趋势。" action={<Link className="button primary" to="/teacher/route"><Plus />发布新任务</Link>} /><div className="metric-strip"><article><span className="metric-icon teal"><UserRoundCheck /></span><div><small>课程完成率</small><strong>{mockOverview.passRate}%</strong><em>共 {mockOverview.totalCompleted} 例次完成</em></div></article><article><span className="metric-icon yellow"><ClipboardCheck /></span><div><small>待复核提交</small><strong>{mockOverview.pendingReview}</strong><Link to="/teacher/submissions">立即处理</Link></div></article><article><span className="metric-icon coral"><ShieldAlert /></span><div><small>安全项风险</small><strong>{mockOverview.riskCount}</strong><em>{mockOverview.failCount} 位学生待补训</em></div></article><article><span className="metric-icon cobalt"><Users /></span><div><small>活跃学生</small><strong>{mockOverview.activeToday} / {mockOverview.totalStudents}</strong><em>近 7 天</em></div></article></div><div className="dashboard-grid"><section className="analytics-band"><div className="section-heading"><div><h2>模块学习进度</h2><p>医学影像</p></div><span className="demo-badge">本地演示数据</span></div>{['头颈与神经', '胸部与循环', '腹部与消化', '泌尿生殖与妇产', '骨肌与软组织'].map((name, index) => <div className="teacher-progress" key={name}><span>{name}</span><div><i style={{ width: `${[78, 66, 59, 48, 72][index]}%` }} /></div><strong>{[78, 66, 59, 48, 72][index]}%</strong></div>)}</section><aside className="attention-list"><div className="section-heading"><div><h2>需要关注</h2><p>按风险优先级排序</p></div><Link to="/teacher/submissions">查看全部</Link></div><article><ShieldAlert /><div><strong>应急预案安全项失败</strong><p>案例 03 · 4 位学生</p></div><ChevronRight /></article><article><CircleAlert /><div><strong>参数依据表达薄弱</strong><p>案例 49 · 8 位学生</p></div><ChevronRight /></article><article><Clock3 /><div><strong>任务将在 2 天后截止</strong><p>胸部与循环 · 12 人未提交</p></div><ChevronRight /></article></aside></div><section className="report-quick-access"><div className="section-heading"><div><h2>学情报告</h2><p>查看班级画像与学生个人报告</p></div><Link to="/teacher/report">进入报告中心<ArrowRight /></Link></div><div className="report-quick-grid">{['06', '03', '49', '51'].map((id) => { const item = cases.find((c) => c.id === id); return item ? <Link key={id} className="report-quick-card" to={`/teacher/report/${item.id}`}><span className="report-quick-module">{item.module}</span><strong>{item.title}</strong><span className="report-quick-link">查看报告<ArrowRight /></span></Link> : null; })}</div></section><section className="activity-table"><div className="section-heading"><div><h2>最近提交</h2><p>AI 初评仅作形成性参考</p></div><Link to="/teacher/submissions">进入评分队列<ArrowRight /></Link></div><SubmissionTable compact /></section></main>;
}

export function CoursesPage() {
  const [view, setView] = useState<'students' | 'teachers'>('students');
  const [modal, setModal] = useState<'import' | 'student' | null>(null);
  const [students, setStudents] = useState(initialStudents);
  const [studentName, setStudentName] = useState('');
  const [studentNumber, setStudentNumber] = useState('');
  const [importText, setImportText] = useState('');
  const [notice, setNotice] = useState('');

  function addStudent(event: React.FormEvent) {
    event.preventDefault();
    const name = studentName.trim();
    const number = studentNumber.trim();
    if (!name || !number) return;
    setStudents((current) => [...current, { name, number, group: '影像 2401', active: true, recent: '尚未开始' }]);
    setNotice(`已添加 ${name}`);
    setStudentName('');
    setStudentNumber('');
    setModal(null);
  }

  function importStudents(event: React.FormEvent) {
    event.preventDefault();
    const imported = importText.split('\n').map((line) => line.trim()).filter(Boolean).map((line, index) => {
      const [name = `新同学${index + 1}`, number = `IMP${Date.now()}${index}`, group = '影像 2401'] = line.split(/[,，\t]/).map((value) => value.trim());
      return { name, number, group, active: true, recent: '尚未开始' };
    });
    if (!imported.length) return;
    setStudents((current) => [...current, ...imported]);
    setNotice(`已批量导入 ${imported.length} 位学生`);
    setImportText('');
    setModal(null);
  }

  return <main className="page teacher-page">
    <PageHeading eyebrow="医学影像课程 · 单课程工作区" title="课程与成员" description="集中维护医学影像综合实训的教学班、学生与协作教师。" />
    <section className="course-overview-band">
      <div><span className="status-pill success">进行中</span><h2>医学影像综合实训</h2><p>2026.09.01 - 2027.01.15 · 负责人：刘老师</p></div>
      <div className="course-stats"><span><strong>2</strong><small>教学班</small></span><span><strong>{students.length}</strong><small>学生</small></span><span><strong>{students.filter((student) => student.active).length}</strong><small>已激活</small></span><span><strong>3</strong><small>协作教师</small></span></div>
    </section>
    <section className="course-detail single-course">
      <div className="toolbar course-member-toolbar">
        <div className="segmented compact" aria-label="成员类型">
          <button type="button" aria-pressed={view === 'students'} onClick={() => setView('students')}>班级成员</button>
          <button type="button" aria-pressed={view === 'teachers'} onClick={() => setView('teachers')}>协作教师</button>
        </div>
        {view === 'students' && <div className="toolbar-actions"><button type="button" className="button secondary" onClick={() => setModal('import')}><Upload />批量导入</button><button type="button" className="button primary" onClick={() => setModal('student')}><Plus />添加学生</button></div>}
      </div>
      {notice && <p className="operation-notice" role="status"><CheckCircle2 />{notice}</p>}
      <div className="table-wrap member-table-wrap">
        {view === 'students' ? <table className="data-table"><thead><tr><th>学生</th><th>学号</th><th>班级</th><th>状态</th><th>最近学习</th></tr></thead><tbody>{students.map((student) => <tr key={student.number}><td><span className="table-person"><i>{student.name[0]}</i><strong>{student.name}</strong></span></td><td>{student.number}</td><td>{student.group}</td><td><span className="status-pill success">正常</span></td><td>{student.recent}</td></tr>)}</tbody></table>
          : <table className="data-table"><thead><tr><th>协作教师</th><th>负责范围</th><th>教学班</th><th>权限</th><th>最近协作</th></tr></thead><tbody>{collaborators.map((teacher) => <tr key={teacher.name}><td><span className="table-person"><i>{teacher.name[0]}</i><strong>{teacher.name}</strong></span></td><td>{teacher.role}</td><td>{teacher.group}</td><td><span className="status-pill info">可编辑</span></td><td>{teacher.recent}</td></tr>)}</tbody></table>}
      </div>
    </section>

    {modal && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
      <section className="member-modal" role="dialog" aria-modal="true" aria-labelledby="member-modal-title">
        <header><div><p className="eyebrow">课程成员</p><h2 id="member-modal-title">{modal === 'import' ? '批量导入学生' : '添加学生'}</h2></div><button type="button" className="icon-button" aria-label="关闭" onClick={() => setModal(null)}><X /></button></header>
        {modal === 'import' ? <form onSubmit={importStudents}><label>学生名单<textarea rows={7} value={importText} onChange={(event) => setImportText(event.target.value)} placeholder={'每行一位：姓名, 学号, 班级\n例如：李同学, 2024005, 影像 2401'} /></label><p className="modal-help">支持英文逗号、中文逗号或制表符分隔。</p><footer><button type="button" className="button secondary" onClick={() => setModal(null)}>取消</button><button className="button primary" type="submit" disabled={!importText.trim()}>确认导入</button></footer></form>
          : <form onSubmit={addStudent}><label>姓名<input value={studentName} onChange={(event) => setStudentName(event.target.value)} placeholder="输入学生姓名" autoFocus /></label><label>学号<input value={studentNumber} onChange={(event) => setStudentNumber(event.target.value)} placeholder="输入学号" /></label><label>班级<select defaultValue="影像 2401"><option>影像 2401</option><option>影像 2402</option></select></label><footer><button type="button" className="button secondary" onClick={() => setModal(null)}>取消</button><button className="button primary" type="submit" disabled={!studentName.trim() || !studentNumber.trim()}>添加学生</button></footer></form>}
      </section>
    </div>}
  </main>;
}

export function RouteBuilderPage() {
  const moduleCases = cases.filter((item) => item.module === '胸部与循环').slice(0, 6);
  return <main className="teacher-builder"><header className="builder-header"><div><h1>实训航线编排</h1></div><div><button className="button secondary"><Save />保存草稿</button><button className="button primary">保存并预览航线<ArrowRight /></button></div></header><div className="builder-grid"><aside className="case-palette"><label className="search-box"><Search /><input placeholder="搜索案例" /></label><div className="filter-row"><button>模块 <ChevronRight /></button><button>风险 <ChevronRight /></button></div><p className="eyebrow">可用案例 · 63</p>{cases.slice(0, 8).map((item) => <article key={item.id}><GripVertical /><span><strong>{item.id} {item.title}</strong><small>{item.module} · 已发布</small></span><Plus /></article>)}</aside><section className="curriculum-canvas"><div className="curriculum-title"><div><h2>胸部与循环</h2><p>章节 2 · 14 个案例 · 过关线 70</p></div><span className="status-pill success">校验通过</span></div><div className="route-chapter"><header><span><BookOpenCheck /><strong>呼吸胸部</strong></span><small>必修 · 顺序解锁</small></header>{moduleCases.map((item, index) => <article key={item.id}><GripVertical /><span className="route-index">{index + 1}</span><div><strong>{item.id} {item.title}</strong><small>{index === 0 ? '章节开放即解锁' : `通过 ${moduleCases[index - 1].id} 后解锁`}</small></div><span className="status-pill">{index < 3 ? '必修' : '选修'}</span></article>)}</div><button className="add-chapter"><Plus />添加章节</button></section><aside className="property-panel"><p className="eyebrow">章节属性</p><h2>呼吸胸部</h2><label>学习类型<select defaultValue="required"><option value="required">必修</option><option>选修</option></select></label><label>开放时间<input type="date" defaultValue="2026-09-01" /></label><label>截止时间<input type="date" defaultValue="2026-12-20" /></label><label>过关线 <strong>70 分</strong><input type="range" min="60" max="90" defaultValue="70" /></label><label className="check"><input type="checkbox" defaultChecked />AI 初评过关即解锁</label><div className="inline-info"><Info /><span>关键安全项失败时，无论总分多少都不会解锁下一关。</span></div></aside></div></main>;
}

export function CaseLibraryPage() {
  const [search, setSearch] = useState('');
  const [module, setModule] = useState('全部模块');
  const visible = useMemo(() => cases.filter((item) => (module === '全部模块' || item.module === module) && `${item.id}${item.title}`.toLowerCase().includes(search.toLowerCase())), [search, module]);
  return <main className="page teacher-page">
    <PageHeading eyebrow="统一内容源" title="案例库" description="共 63 个基础案例，按模块、章节和发布状态集中维护。" action={<button className="button primary"><Plus />创建案例</button>} />
    <div className="catalog-toolbar">
      <label className="search-box"><Search /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索编号或案例名称" /></label>
      <label className="module-filter"><span className="sr-only">模块筛选</span><select aria-label="模块筛选" value={module} onChange={(event) => setModule(event.target.value)}><option>全部模块</option>{modules.map((name) => <option key={name}>{name}</option>)}</select></label>
      <button className="button secondary"><Upload />导入案例</button>
    </div>
    <div className="table-wrap"><table className="data-table case-table"><thead><tr><th>案例</th><th>模块 / 章节</th><th>量表</th><th>状态</th><th>操作</th></tr></thead><tbody>{visible.map((item) => <tr key={item.id}><td><span className="case-cell"><i>{item.id}</i><span><strong>{item.title}</strong><small>{item.knowledgePoints.slice(0, 3).join(' · ')}</small></span></span></td><td>{item.module}<small>{item.chapter}</small></td><td>{item.rubrics.length || 4} 维 · 100 分</td><td><span className="status-pill success">已发布</span></td><td><Link to={`/teacher/cases/${item.id}`}>查看并审核</Link></td></tr>)}</tbody></table></div>
    {visible.length === 0 && <div className="empty-state"><Search /><h2>没有匹配案例</h2><button className="button secondary" onClick={() => { setSearch(''); setModule('全部模块'); }}>清除筛选</button></div>}
  </main>;
}

export function CaseEditorPage() {
  const { caseId } = useParams();
  const item = cases.find((record) => record.id === caseId) ?? cases[1];
  return <main className="page teacher-page"><Link className="back-link" to="/teacher/cases"><ArrowLeft />返回案例库</Link><PageHeading eyebrow={`案例 ${item.id} · 已发布 v1.0`} title="案例配置与审核" description="编辑已发布案例会创建新草稿，不影响进行中的学生尝试。" action={<button className="button secondary"><Sparkles />AI 检查配置</button>} /><div className="editor-steps">{['任务信息', '智能体角色', '对话与情景', '场景交互', '评分标准', '预览发布'].map((name, index) => <button key={name} className={index === 0 ? 'active' : ''}><span>{index + 1}</span>{name}</button>)}</div><div className="editor-layout"><section className="form-surface"><label>任务名称<input defaultValue={item.title} /></label><label>任务要求<textarea rows={8} defaultValue={item.requirement} /></label><label>知识库<input defaultValue={item.knowledgeBase} /></label><label>知识点<div className="tag-row editable">{item.knowledgePoints.map((point) => <span key={point}>{point} ×</span>)}<button><Plus />添加</button></div></label><div className="editor-actions"><button className="button secondary">保存审核草稿</button><button className="button primary">下一步：智能体角色<ArrowRight /></button></div></section><aside className="audit-aside"><div className="version-box"><FileCheck2 /><div><strong>当前发布版本 v1.0</strong><p>正在作答 8 人 · 历史提交 24 份</p></div></div><h2>发布前检查</h2><ul className="check-list"><li><CheckCircle2 />场景证据已映射到五项能力</li><li><CheckCircle2 />四维量表总分为 100</li><li><CheckCircle2 />关键安全项已配置</li><li><AlertTriangle />优秀/合格分级锚点待补充</li></ul><div className="inline-info"><Info /><span>AI 建议默认是草稿，必须经教师确认才可发布。</span></div></aside></div></main>;
}

function SubmissionTable({ compact = false }: { compact?: boolean }) {
  const items = compact ? demoSubmissions.slice(0, 6) : demoSubmissions;
  return <table className="data-table"><thead><tr><th>学生</th><th>案例</th><th>模块</th><th>AI 初评</th><th>尝试</th><th>用时</th><th>安全项</th><th>状态</th>{!compact && <th>操作</th>}</tr></thead><tbody>{items.map((item) => <tr key={item.id}><td><strong>{item.student}</strong><small>{item.id}</small></td><td>{item.caseId} {item.title}</td><td><small>{item.module}</small></td><td><strong>{item.score}</strong> / 100</td><td>{item.attempts}</td><td><small>{item.duration}</small></td><td>{item.risk ? <span className="risk-text"><ShieldAlert />有风险</span> : <span className="success-text"><Check />通过</span>}</td><td><span className={`status-pill ${item.state === '已复核' ? 'success' : item.state === '需退回重做' ? 'danger' : 'warning'}`}>{item.state}</span></td>{!compact && <td><Link className="table-action" to={`/teacher/submissions/${item.id}`}>打开复核<ArrowRight /></Link></td>}</tr>)}</tbody></table>;
}

export function SubmissionsPage() {
  return <main className="page teacher-page"><PageHeading eyebrow="AI 初评与人工判断" title="学生提交与评分复核" description="核验学生原始答案、AI 依据和关键安全项，发布最终教学反馈。" action={<Link className="button secondary" to="/teacher/lecture"><MessageSquareText />课堂讲评</Link>} /><div className="queue-summary"><span><strong>{mockOverview.pendingReview}</strong><small>待复核</small></span><span><strong>{mockOverview.riskCount}</strong><small>安全风险</small></span><span><strong>{mockSubmissions.filter((s) => s.state === '需退回重做').length}</strong><small>教师已退回</small></span><span><strong>{mockSubmissions.filter((s) => s.state === '已复核').length}</strong><small>已完成复核</small></span></div><div className="catalog-toolbar"><label className="search-box"><Search /><input placeholder="搜索学生或案例" /></label><button><Filter />全部状态</button><button>全部班级</button><button>关键安全项优先</button></div><div className="table-wrap"><SubmissionTable /></div></main>;
}

export function ReviewSubmissionPage() {
  const { submissionId } = useParams();
  const app = useApp();
  const navigate = useNavigate();
  const [score, setScore] = useState(88);
  const [reason, setReason] = useState('');
  const publishable = isReviewPublishable({ aiScore: 82, teacherScore: score, reason });
  function publish() {
    const attempt = app.attempts.find((record) => record.id === submissionId);
    if (attempt) app.reviewAttempt(attempt.id, score, reason);
    navigate('/teacher/submissions');
  }
  const currentSub = mockSubmissions.find((s) => s.id === submissionId) ?? mockSubmissions[0];
  return <main className="review-workspace"><header className="builder-header"><div><Link className="back-link" to="/teacher/submissions"><ArrowLeft />返回队列</Link><h1>评分复核 · {submissionId}</h1></div><div><button className="button secondary">保存复核草稿</button><button className="button primary" disabled={!publishable} onClick={publish}>确认评分并发布反馈</button></div></header><div className="review-grid"><aside className="student-queue">{demoSubmissions.map((item) => <Link key={item.id} to={`/teacher/submissions/${item.id}`} className={item.id === submissionId ? 'active' : ''}><span><strong>{item.student}</strong><small>{item.caseId} {item.title}</small></span>{item.risk && <ShieldAlert />}</Link>)}</aside><section className="student-answer"><div className="section-heading"><div><h2>{currentSub.student} · 五步方案</h2><p>案例 {currentSub.caseId} {currentSub.caseTitle} · 尝试 {currentSub.attempts} · 用时 {currentSub.duration}</p></div><span className="status-pill">原始答案只读</span></div>{['临床依据', '技术路线', '参数设定', '质量控制', '应急预案'].map((name, index) => <article key={name}><header><span>{index + 1}</span><strong>{name}</strong></header><p>{index === 4 ? '患者病情变化时暂停当前操作，并通知临床团队。' : '已核验患者身份、部位和临床问题，按课程规范选择检查路径并记录质量证据。'}</p>{index === 4 && <div className="inline-warning"><AlertTriangle />未明确气道应急团队、停止阈值与记录流程。</div>}</article>)}</section><aside className="score-editor"><div className="mentor-heading"><Bot /><div><strong>AI 初评 · {currentSub.score} 分</strong><small>知识版本 KB-2026.09</small></div></div><div className={`safety-result ${currentSub.risk ? 'fail' : 'pass'}`}><ShieldAlert /><div><strong>{currentSub.risk ? '1 个安全项需人工确认' : '安全项已通过'}</strong><p>{currentSub.risk ? '病情恶化时的停止、上报与记录证据不完整。' : '安全核验环节已完成。'}</p></div></div><label>教师最终分 <strong>{score}</strong><input type="range" min="0" max="100" value={score} onChange={(event) => setScore(Number(event.target.value))} /></label><label>改分原因 {score !== 82 && <span className="required-mark">必填</span>}<textarea rows={4} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="说明与 AI 初评分不同的教学判断依据" /></label>{!publishable && <p className="inline-error">修改 AI 分数后，需填写至少 6 字原因。</p>}<label>教师反馈<textarea rows={5} defaultValue="技术路径合理。请补充病情恶化时的停止阈值、上报对象与记录闭环。" /></label><button className="button danger"><RefreshCw />退回重练</button></aside></div></main>;
}

export function LecturePage() {
  return <main className="page teacher-page"><PageHeading eyebrow="匿名聚合 · 不自动发布" title="课堂讲评" description="把班级共性缺口和典型匿名答案组织为可编辑讲评。" action={<button className="button primary"><Sparkles />生成讲评草稿</button>} /><div className="lecture-layout"><aside className="lecture-outline"><h2>讲评结构</h2>{['本周学习概览', '三个共性缺口', '典型匿名答案', '关键安全项', '课后补训'].map((name, index) => <button key={name} className={index === 1 ? 'active' : ''}><span>{index + 1}</span>{name}</button>)}</aside><section className="lecture-editor"><div className="anonymous-banner"><ShieldAlert /><span>所有典型答案已默认去除姓名、学号和可识别信息。</span></div><label>章节标题<input defaultValue="三个共性缺口" /></label><label>讲评内容<textarea rows={14} defaultValue={'1. 应急预案停留在“通知医生”，缺少停止阈值、具体团队与记录闭环。\n\n2. 参数策略给出固定数值，但没有说明患者与设备差异下的调整方向。\n\n3. 质控结论缺少“可接受 / 有限接受 / 需重做”的可执行判断。'} /></label><div className="editor-actions"><button className="button secondary">保存讲评版本</button><button className="button primary"><Download />导出讲评提纲</button></div></section><aside className="lecture-sources"><h2>依据与样本</h2><p>样本量：38 份已评价提交</p><p>范围：胸部与循环 · 2026.10.01-18</p><p>知识版本：KB-2026.09</p><div className="inline-info"><Info /><span>AI 仅生成可编辑草稿，不会自动向学生发布。</span></div></aside></div></main>;
}

export function AnalyticsPage() {
  const competency = ['临床依据', '技术路线', '参数设定', '质量控制', '应急预案'].map((name) => ({
    name,
    value: Math.round(mockStudents.reduce((sum, s) => sum + (s.competencyScores.find((c) => c.name === name)?.score ?? 0), 0) / mockStudents.length),
  }));
  return <main className="page teacher-page"><PageHeading eyebrow={`样本 ${mockOverview.totalStudents} 人 · ${mockOverview.totalAttempts} 次尝试`} title="学习分析" description="按模块、模态和五项能力识别真实学习效果。" action={<button className="button secondary"><Download />导出当前视图</button>} /><div className="analytics-filters"><button>影像 2401 <ChevronRight /></button><button>全部模块 <ChevronRight /></button><button>最近 30 天 <ChevronRight /></button><span className="demo-badge">本地演示数据</span></div><div className="analytics-grid"><section className="analytics-band"><div className="section-heading"><div><h2>五项能力均值</h2><p>仅统计已完成评价的提交</p></div><span>单位：分</span></div>{competency.map((item) => <div className="teacher-progress" key={item.name}><span>{item.name}</span><div><i style={{ width: `${item.value}%` }} /></div><strong>{item.value}</strong></div>)}</section><section className="risk-heatmap"><div className="section-heading"><div><h2>关键安全项</h2><p>失败次数 · 按案例聚合</p></div><ShieldAlert /></div><table><tbody><tr><th>病例核验</th><td className="heat low">1</td><td className="heat low">0</td><td className="heat mid">2</td><td className="heat low">1</td></tr><tr><th>病情变化</th><td className="heat high">5</td><td className="heat mid">3</td><td className="heat high">6</td><td className="heat mid">2</td></tr><tr><th>授权上报</th><td className="heat mid">3</td><td className="heat low">1</td><td className="heat mid">3</td><td className="heat low">1</td></tr></tbody></table><div className="heat-labels"><span>案例 03</span><span>案例 45</span><span>案例 47</span><span>案例 57</span></div></section></div><section className="activity-table"><div className="section-heading"><div><h2>学生明细</h2><p>图表数据的等价表格入口</p></div></div><table className="data-table"><thead><tr><th>学生</th><th>已完成</th><th>总尝试</th><th>平均分</th><th>通过率</th><th>趋势</th><th>薄弱项</th></tr></thead><tbody>{mockStudents.map((s) => <tr key={s.id}><td><span className="table-person"><i>{s.name[0]}</i><div><strong>{s.name}</strong><small>{s.id}</small></div></span></td><td>{s.completedCases}</td><td>{s.totalAttempts}</td><td><strong>{s.avgScore}</strong></td><td>{s.passRate}%</td><td>{s.trend === 'up' ? <span className="success-text">上升</span> : s.trend === 'down' ? <span className="risk-text">下降</span> : '平稳'}</td><td>{s.weakAreas.join('、')}</td></tr>)}</tbody></table></section></main>;
}

export function KnowledgePage() {
  return <main className="page teacher-page"><PageHeading eyebrow="课程隔离 · 版本可追溯" title="知识库与智能体设置" description="管理教师审定知识来源、引用范围和三个 Agent 的教学边界。" action={<button className="button primary"><Upload />上传知识源</button>} /><div className="knowledge-layout"><section><div className="section-heading"><div><h2>知识源</h2><p>当前发布版本 KB-2026.09 · 12 个来源</p></div><button className="button secondary">发布知识库版本</button></div><div className="source-list">{[{ name: '医学影像检查技术学·案例版.pdf', size: '18.4 MB', status: '已发布' }, { name: '课程教学大纲 2026.docx', size: '1.2 MB', status: '已发布' }, { name: '急诊影像安全规范.md', size: '86 KB', status: '待审核' }].map((item) => <article key={item.name}><span className="source-icon"><FileText /></span><div><strong>{item.name}</strong><small>{item.size} · 解析成功 · 36 个片段</small></div><span className={`status-pill ${item.status === '已发布' ? 'success' : 'warning'}`}>{item.status}</span><button className="icon-button" aria-label={`更多 ${item.name}`}><MoreHorizontal /></button></article>)}</div></section><aside className="agent-settings"><div className="mentor-heading"><Bot /><div><strong>Agent 默认规则</strong><small>A1 · A2 · A3</small></div></div><label>当前 Agent<select><option>A2 关卡导师</option><option>A1 影策通规划</option><option>A3 教学助理</option></select></label><label>引导语气<select><option>专业、启发、克制</option><option>简洁、直接</option></select></label><label className="check"><input type="checkbox" defaultChecked />每轮最多一个关键问题</label><label className="check"><input type="checkbox" defaultChecked />无知识命中时转教师复核</label><label className="check"><input type="checkbox" defaultChecked />禁止直接泄露标准答案</label><button className="button secondary wide"><MessageSquareText />打开测试对话</button><div className="inline-warning"><AlertTriangle />高风险规则修改必须进入教师审核，不能批量自动生效。</div></aside></div></main>;
}
