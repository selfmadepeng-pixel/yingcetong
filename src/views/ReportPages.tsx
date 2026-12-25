'use client';

import { AlertTriangle, ArrowLeft, ArrowRight, Award, BarChart3, BookOpenCheck, CheckCircle2, ChevronRight, CircleAlert, ClipboardCheck, Clock3, Download, FileText, Filter, Flag, Layers, Lightbulb, ListChecks, PieChart, ShieldAlert, Star, Target, TrendingUp, UserRound, Users, XCircle, Zap } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from '@/lib/client/navigation';
import { Bar, BarChart, CartesianGrid, Cell, Legend, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import casesData from '@/data/cases.generated.json';
import { useApp } from '@/lib/client/store';
import { generateClassReport, generateStudentReport, getStudentList } from '@/lib/domain/report';
import type { ClassReport, StudentReport } from '@/lib/domain/report';
import type { TrainingCase } from '@/lib/domain/types';

const cases = casesData as TrainingCase[];

/* ---------- 报告中心入口页 ---------- */

export function ReportHubPage() {
  const [selectedModule, setSelectedModule] = useState('all');
  const moduleNames = ['all', ...new Set(cases.map((c) => c.module))];

  const filtered = selectedModule === 'all' ? cases : cases.filter((c) => c.module === selectedModule);

  return (
    <main className="page teacher-page">
      <div className="page-heading teacher-heading">
        <div>
          <p className="eyebrow">训练成果报告</p>
          <h1>报告中心</h1>
          <p>选择案例查看班级整体画像与学生个人详细报告。</p>
        </div>
      </div>
      <div className="analytics-filters">
        {moduleNames.map((m) => (
          <button key={m} className={selectedModule === m ? 'active' : ''} onClick={() => setSelectedModule(m)}>
            {m === 'all' ? '全部模块' : m}
          </button>
        ))}
      </div>
      <div className="report-hub-grid">
        {filtered.map((item) => (
          <Link key={item.id} to={`/teacher/report/${item.id}`} className="report-hub-card">
            <div className="report-hub-card-header">
              <span className="report-case-id">{item.id}</span>
              <span className="report-case-module">{item.module}</span>
            </div>
            <h3>{item.title}</h3>
            <p>{item.requirement}</p>
            <div className="report-hub-card-footer">
              <span><FileText /> 班级报告</span>
              <ChevronRight />
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}

/* ---------- 班级报告页 ---------- */

export function ClassReportPage() {
  const { caseId } = useParams<{ caseId: string }>();
  const item = cases.find((c) => c.id === caseId);
  const app = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'class' | 'student'>('class');
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);

  const report = useMemo(() => item ? generateClassReport(item, app.attempts) : null, [item, app.attempts]);
  const students = getStudentList();

  if (!item || !report) {
    return <main className="page teacher-page"><div className="empty-state"><h2>案例不存在</h2><Link to="/teacher/report" className="button secondary">返回报告中心</Link></div></main>;
  }

  return (
    <main className="page teacher-page">
      <div className="page-heading teacher-heading">
        <div>
          <p className="eyebrow">{item.module} · {item.chapter}</p>
          <h1>班级学情画像</h1>
          <p>{item.title} · 班级整体画像与学生个人详细报告。</p>
        </div>
        <button className="button secondary"><Download />导出报告</button>
      </div>

      <nav className="teacher-area-tabs" aria-label="报告视图切换">
        <button className={activeTab === 'class' ? 'active' : ''} onClick={() => { setActiveTab('class'); setSelectedStudent(null); }}>班级整体画像</button>
        <button className={activeTab === 'student' ? 'active' : ''} onClick={() => setActiveTab('student')}>学生个人报告</button>
      </nav>

      {activeTab === 'class' ? (
        <ClassReportView report={report} />
      ) : (
        <div>
          {!selectedStudent ? (
            <div className="student-picker">
              <div className="section-heading"><div><h2>选择学生</h2><p>点击查看该学生的个人详细报告</p></div></div>
              <div className="student-picker-grid">
                {students.map((s) => (
                  <button key={s.id} className="student-picker-card" onClick={() => setSelectedStudent(s.name)}>
                    <UserRound />
                    <strong>{s.name}</strong>
                    <small>{s.id}</small>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <button className="button secondary report-back-btn" onClick={() => setSelectedStudent(null)}><ArrowLeft />返回学生列表</button>
              <StudentReportView report={generateStudentReport(selectedStudent, item, app.attempts)} />
            </div>
          )}
        </div>
      )}
    </main>
  );
}

/* ---------- 班级报告视图 ---------- */

function ClassReportView({ report }: { report: ClassReport }) {
  const o = report.overview;

  const scoreChartData = o.scoreDistribution.map((d) => ({ name: d.range, 人数: d.count, fill: d.color }));
  const radarData = report.competencyProfile.map((c) => ({ subject: c.name, 平均得分: c.avgScore, 通过率: c.passRate }));

  return (
    <div className="class-report">
      {/* 一、训练整体概况 */}
      <section className="report-section">
        <div className="report-section-header">
          <span className="report-section-icon"><BarChart3 /></span>
          <div><h2>训练整体概况</h2><p>班级基础数据统计</p></div>
        </div>
        <div className="report-metrics-grid">
          <div className="report-metric"><small>参与率</small><strong>{o.participationRate}%</strong><span>{o.participated}/{o.totalStudents} 人参与</span></div>
          <div className="report-metric"><small>完成率</small><strong>{o.completionRate}%</strong><span>{o.completed}/{o.totalStudents} 人完成</span></div>
          <div className="report-metric"><small>平均分</small><strong>{o.averageScore}</strong><span>平均尝试 {o.averageAttempts} 次</span></div>
          <div className="report-metric"><small>平均用时</small><strong>{o.averageDuration}</strong><span>单次训练</span></div>
          <div className="report-metric highlight-success"><small>优秀率</small><strong>{o.excellentRate}%</strong><span>90 分及以上</span></div>
          <div className="report-metric highlight-primary"><small>及格率</small><strong>{o.passRate}%</strong><span>70 分及以上</span></div>
          <div className="report-metric highlight-danger"><small>低分率</small><strong>{o.failRate}%</strong><span>60 分以下</span></div>
        </div>
        <div className="report-chart-container">
          <h3>分数区间分布</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={scoreChartData} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
              <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)' }} />
              <Bar dataKey="人数" radius={[6, 6, 0, 0]}>
                {scoreChartData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 二、整体能力画像 */}
      <section className="report-section">
        <div className="report-section-header">
          <span className="report-section-icon"><Target /></span>
          <div><h2>班级整体能力画像</h2><p>五项核心能力掌握度分析</p></div>
        </div>
        <div className="report-two-col">
          <div className="report-chart-container">
            <h3>能力雷达图</h3>
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData} margin={{ top: 20, right: 40, bottom: 20, left: 40 }}>
                <PolarGrid stroke="var(--border)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                <Radar name="平均得分" dataKey="平均得分" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.25} strokeWidth={2} />
                <Radar name="通过率" dataKey="通过率" stroke="var(--success)" fill="var(--success)" fillOpacity={0.15} strokeWidth={2} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div>
            <h3 className="report-sub-heading">能力明细</h3>
            <div className="report-competency-list">
              {report.competencyProfile.map((c) => (
                <div key={c.name} className="report-competency-item">
                  <div className="report-competency-row">
                    <span className="report-competency-name">{c.name}</span>
                    <span className="report-competency-score">{c.avgScore} 分</span>
                  </div>
                  <div className="report-competency-bar"><i style={{ width: `${c.avgScore}%` }} /></div>
                  <div className="report-competency-detail">
                    <span>最高 {c.maxScore} · 最低 {c.minScore}</span>
                    <span>通过率 {c.passRate}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 三、共性优势与亮点 */}
      <section className="report-section">
        <div className="report-section-header">
          <span className="report-section-icon"><Award /></span>
          <div><h2>共性优势与亮点</h2><p>班级整体表现突出的方面</p></div>
        </div>
        <div className="report-strength-list">
          {report.strengths.map((s, i) => (
            <article key={i} className="report-strength-card">
              <div className="report-strength-header">
                <CheckCircle2 />
                <h3>{s.title}</h3>
              </div>
              <p>{s.description}</p>
              <div className="report-data-support"><Zap />{s.dataSupport}</div>
            </article>
          ))}
        </div>
      </section>

      {/* 四、共性问题总结 */}
      <section className="report-section">
        <div className="report-section-header">
          <span className="report-section-icon"><AlertTriangle /></span>
          <div><h2>共性问题总结</h2><p>班级集中出现的问题与根因分析</p></div>
        </div>
        <div className="report-weakness-list">
          {report.weaknesses.map((w, i) => (
            <article key={i} className="report-weakness-card">
              <div className="report-weakness-header">
                <CircleAlert />
                <div>
                  <h3>{w.title}</h3>
                  <span className="report-affected-badge">影响 {w.affectedCount} 人（{w.affectedRate}）</span>
                </div>
              </div>
              <p>{w.description}</p>
              <div className="report-root-cause">
                <strong>核心原因：</strong>{w.rootCause}
              </div>
              <div className="report-examples">
                <strong>典型表现：</strong>
                <ul>
                  {w.examples.map((ex, j) => <li key={j}>{ex}</li>)}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 五、分层学情分析 */}
      <section className="report-section">
        <div className="report-section-header">
          <span className="report-section-icon"><Layers /></span>
          <div><h2>分层学情分析</h2><p>班级学情梯队结构</p></div>
        </div>
        <div className="report-tier-grid">
          {report.tiers.map((t) => (
            <article key={t.tier} className={`report-tier-card tier-${t.tier}`}>
              <div className="report-tier-header">
                <h3>{t.label}</h3>
                <span className="report-tier-count">{t.count} 人（{t.percentage}%）</span>
                <span className="report-tier-range">{t.scoreRange}</span>
              </div>
              <div className="report-tier-body">
                <div className="report-tier-section">
                  <strong><Star />核心特征</strong>
                  <ul>{t.characteristics.map((c, i) => <li key={i}>{c}</li>)}</ul>
                </div>
                <div className="report-tier-section">
                  <strong><Flag />主要短板</strong>
                  <ul>{t.commonIssues.map((c, i) => <li key={i}>{c}</li>)}</ul>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 六、班级整体改进方案 */}
      <section className="report-section">
        <div className="report-section-header">
          <span className="report-section-icon"><Lightbulb /></span>
          <div><h2>班级整体教学改进方案</h2><p>可落地的教学优化措施</p></div>
        </div>
        <div className="report-plan-list">
          {report.improvementPlan.map((p, i) => (
            <article key={i} className="report-plan-card">
              <div className="report-plan-header">
                <span className={`report-priority priority-${p.priority}`}>
                  {p.priority === 'high' ? '高优先级' : p.priority === 'medium' ? '中优先级' : '低优先级'}
                </span>
                <h3>{p.area}</h3>
              </div>
              <div className="report-plan-actions">
                <strong>具体措施：</strong>
                <ol>
                  {p.actions.map((a, j) => <li key={j}>{a}</li>)}
                </ol>
              </div>
              <div className="report-plan-outcome">
                <TrendingUp /><span>{p.expectedOutcome}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ---------- 个人报告视图（教师端与学生端共用） ---------- */

export function StudentReportView({ report }: { report: StudentReport }) {
  const p = report.performance;

  const radarData = report.competencyDiagnosis.map((c) => ({ subject: c.name, 得分: c.score }));

  const levelColor = (level: string) => {
    if (level === '优秀') return 'var(--success)';
    if (level === '良好') return 'var(--primary)';
    if (level === '合格') return 'var(--yellow)';
    if (level === '薄弱') return 'var(--coral)';
    return '#e74c3c';
  };

  const severityBadge = (sev: string) => {
    if (sev === 'critical') return <span className="report-severity severity-critical">严重</span>;
    if (sev === 'moderate') return <span className="report-severity severity-moderate">中等</span>;
    return <span className="report-severity severity-minor">轻微</span>;
  };

  return (
    <div className="student-report">
      {/* 一、个人训练数据对标 */}
      <section className="report-section">
        <div className="report-section-header">
          <span className="report-section-icon"><BarChart3 /></span>
          <div><h2>个人训练数据对标</h2><p>{report.studentName}（{report.studentId}）· {report.caseTitle}</p></div>
        </div>
        <div className="report-metrics-grid">
          <div className="report-metric"><small>总得分</small><strong className={p.passed ? '' : 'score-fail'}>{p.score}</strong><span>班级平均 {p.classAverage}</span></div>
          <div className="report-metric"><small>班级排名</small><strong>{p.classRank}</strong><span>共 {p.totalStudents} 人</span></div>
          <div className="report-metric"><small>百分位</small><strong>{p.percentile}%</strong><span>超越 {p.percentile}% 同学</span></div>
          <div className="report-metric"><small>完成用时</small><strong>{p.completionTime}</strong><span>{p.attempts} 次尝试</span></div>
          <div className={`report-metric ${p.passed ? 'highlight-success' : 'highlight-danger'}`}>
            <small>过关状态</small>
            <strong>{p.passed ? '已通过' : '未通过'}</strong>
            <span>{p.safetyPassed ? '安全项通过' : '安全项未通过'}</span>
          </div>
        </div>
      </section>

      {/* 二、个人能力精准诊断 */}
      <section className="report-section">
        <div className="report-section-header">
          <span className="report-section-icon"><Target /></span>
          <div><h2>个人能力精准诊断</h2><p>分维度评估掌握程度</p></div>
        </div>
        <div className="report-two-col">
          <div className="report-chart-container">
            <h3>能力雷达图</h3>
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={radarData} margin={{ top: 20, right: 40, bottom: 20, left: 40 }}>
                <PolarGrid stroke="var(--border)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} />
                <Radar name="得分" dataKey="得分" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.25} strokeWidth={2} />
                <Tooltip contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div>
            <h3 className="report-sub-heading">维度明细</h3>
            <div className="report-competency-list">
              {report.competencyDiagnosis.map((c) => (
                <div key={c.name} className="report-competency-item">
                  <div className="report-competency-row">
                    <span className="report-competency-name">{c.name}</span>
                    <span className="report-level-badge" style={{ backgroundColor: levelColor(c.level) }}>{c.level}</span>
                    <span className="report-competency-score">{c.score} 分</span>
                  </div>
                  <div className="report-competency-bar"><i style={{ width: `${c.score}%` }} /></div>
                  {c.strengths.length > 0 && <div className="report-comp-tag report-comp-strength">{c.strengths[0]}</div>}
                  {c.gaps.length > 0 && <div className="report-comp-tag report-comp-gap">{c.gaps[0]}</div>}
                  <div className="report-comp-suggestion">{c.suggestion}</div>
                  {c.evidence.length > 0 && (
                    <div className="report-evidence-list">
                      {c.evidence.map((e, i) => (
                        <div key={i} className="report-evidence-item">
                          <span className="report-evidence-scene">{e.scene}</span>
                          <span className="report-evidence-action">{e.action}</span>
                          <p>{e.summary}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 三、错题精细化复盘 */}
      <section className="report-section">
        <div className="report-section-header">
          <span className="report-section-icon"><ListChecks /></span>
          <div><h2>错题精细化复盘</h2><p>按错误类型分类分析</p></div>
        </div>
        <div className="report-error-list">
          {report.errorAnalysis.map((e, i) => (
            <article key={i} className={`report-error-card severity-${e.severity}`}>
              <div className="report-error-header">
                <h3>{e.category}</h3>
                {severityBadge(e.severity)}
                <span className="report-error-competency">关联能力：{e.relatedCompetency}</span>
              </div>
              <p className="report-error-desc">{e.description}</p>
              <div className="report-error-correction">
                <strong><CheckCircle2 />改进建议：</strong>{e.correction}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 四、个人综合学情评价 */}
      <section className="report-section">
        <div className="report-section-header">
          <span className="report-section-icon"><ClipboardCheck /></span>
          <div><h2>个人综合学情评价</h2><p>多维度学习状态评估</p></div>
        </div>
        <div className="report-eval-grid">
          <div className="report-eval-item">
            <strong>学习态度</strong>
            <p>{report.comprehensiveEvaluation.attitude}</p>
          </div>
          <div className="report-eval-item">
            <strong>答题效率</strong>
            <p>{report.comprehensiveEvaluation.efficiency}</p>
          </div>
          <div className="report-eval-item">
            <strong>解题方法</strong>
            <p>{report.comprehensiveEvaluation.methodology}</p>
          </div>
          <div className="report-eval-item">
            <strong>学习稳定性</strong>
            <p>{report.comprehensiveEvaluation.stability}</p>
          </div>
        </div>
        <div className="report-overall-comment">
          <BookOpenCheck />
          <p>{report.comprehensiveEvaluation.overallComment}</p>
        </div>
      </section>

      {/* 五、个性化专属提升方案 */}
      <section className="report-section">
        <div className="report-section-header">
          <span className="report-section-icon"><Lightbulb /></span>
          <div><h2>个性化专属提升方案</h2><p>一人一策 · 精准提分</p></div>
        </div>
        <div className="report-improve-plan">
          <div className="report-plan-phase">
            <div className="report-plan-phase-header">
              <Clock3 />
              <div>
                <h3>短期目标：{report.improvementPlan.shortTerm.goal}</h3>
                <span>{report.improvementPlan.shortTerm.timeline}</span>
              </div>
            </div>
            <ol>
              {report.improvementPlan.shortTerm.actions.map((a, i) => <li key={i}>{a}</li>)}
            </ol>
          </div>
          <div className="report-plan-phase">
            <div className="report-plan-phase-header">
              <TrendingUp />
              <div>
                <h3>中期目标：{report.improvementPlan.midTerm.goal}</h3>
                <span>{report.improvementPlan.midTerm.timeline}</span>
              </div>
            </div>
            <ol>
              {report.improvementPlan.midTerm.actions.map((a, i) => <li key={i}>{a}</li>)}
            </ol>
          </div>
          <div className="report-plan-resources">
            <strong><BookOpenCheck />推荐学习资源</strong>
            <ul>
              {report.improvementPlan.resources.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
