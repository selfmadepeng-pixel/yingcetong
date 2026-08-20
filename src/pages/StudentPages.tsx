import { AlertTriangle, ArrowLeft, ArrowRight, BadgeCheck, BookOpen, BrainCircuit, Check, CheckCircle2, ChevronRight, Circle, Clock3, Compass, FileCheck2, LockKeyhole, Medal, RotateCcw, ShieldAlert, Sparkles, Target, TrendingUp, Zap } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { generateStudentReport, type StudentReport } from '../lib/report';
import casesData from '../data/cases.generated.json';
import { useApp } from '../lib/store';
import { getLevelState } from '../lib/logic';
import type { TrainingCase } from '../types';
import { ScenarioWorkspace } from '../components/scenario/ScenarioWorkspace';

const cases = casesData as TrainingCase[];
const moduleNames = ['头颈与神经', '胸部与循环', '腹部与消化', '泌尿生殖与妇产', '骨肌与软组织'];
const moduleMeta: Record<string, { tone: string; position: string; description: string }> = {
  '头颈与神经': { tone: 'teal', position: 'head', description: '头颈口腔、颅脑神经' },
  '胸部与循环': { tone: 'coral', position: 'chest', description: '呼吸胸部、心脏大血管' },
  '腹部与消化': { tone: 'yellow', position: 'abdomen', description: '消化道、肝胆胰' },
  '泌尿生殖与妇产': { tone: 'cobalt', position: 'pelvis', description: '泌尿男性、妇产乳腺' },
  '骨肌与软组织': { tone: 'gray', position: 'limbs', description: '基础骨肌、创伤肿瘤' },
};
const steps = [
  { name: '临床依据', hint: '核验患者、申请、临床问题与安全条件。' },
  { name: '技术路线', hint: '选择检查模态与升级路径并说明依据。' },
  { name: '参数设定', hint: '配置体位、范围、采集和参数策略。' },
  { name: '质量控制', hint: '定义覆盖、伪影、显示与合格标准。' },
  { name: '应急预案', hint: '说明异常停止、上报、处置和记录流程。' },
];

function findCase(id?: string) {
  return cases.find((item) => item.id === id) ?? cases.find((item) => item.id === '03')!;
}

export function StudentHomePage() {
  const app = useApp();
  const continueCase = app.draft ? findCase(app.draft.caseId) : findCase('03');
  return <main className="student-home">
    <section className="home-artwork">
      <div className="home-intro"><div><p className="eyebrow">下午好，{app.user?.name}</p><h1>今天从哪一站继续？</h1><p>你已完成 3 / 60 个基础案例，安全能力连续 2 次通过。</p></div><Link className="button primary" to={`/student/case/${continueCase.id}/${app.draft ? 'work' : 'brief'}`}>{app.draft ? '继续当前关卡' : '开始推荐关卡'}<ArrowRight /></Link></div>
      <div className="artwork-stage" aria-label="身体模块探索图谱">
        <div className="route-summary"><Sparkles /><div><strong>今日航线</strong><span>急诊安全核验 → 技术路线 → 应急处置</span></div></div>
        {moduleNames.map((name) => {
          const total = cases.filter((item) => item.module === name).length;
          const complete = cases.filter((item) => item.module === name && app.passedCaseIds.includes(item.id)).length;
          const meta = moduleMeta[name];
          return <Link key={name} className={`module-hotspot ${meta.position} ${meta.tone}`} to={`/student/module/${encodeURIComponent(name)}`}>
            <span className="hotspot-icon"><Compass /></span><span><strong>{name}</strong><small>{meta.description}</small><em>{complete} / {total} 已过关</em></span><ChevronRight />
          </Link>;
        })}
        <Link className="challenge-entry" to="/student/module/综合挑战"><LockKeyhole /><span><strong>综合挑战</strong><small>完成课程必修模块后解锁 · 0 / 2</small></span><ChevronRight /></Link>
      </div>
      <div className="mobile-module-list" aria-label="身体模块文本列表">
        {moduleNames.map((name) => <Link key={name} to={`/student/module/${encodeURIComponent(name)}`}><span className={`module-swatch ${moduleMeta[name].tone}`} /><span><strong>{name}</strong><small>{moduleMeta[name].description}</small></span><ChevronRight /></Link>)}
        <Link to="/student/module/综合挑战"><LockKeyhole /><span><strong>综合挑战</strong><small>尚需完成必修模块</small></span><ChevronRight /></Link>
      </div>
    </section>
    <section className="home-footer-band"><div><Medal /><span><strong>最近成果</strong><small>“标准化起步”章节印章</small></span></div><div><Target /><span><strong>下一提升</strong><small>补充异常时的停止与上报链</small></span></div><Link to="/student/review">查看复盘与成长<ArrowRight /></Link></section>
  </main>;
}

export function ModulePage() {
  const { moduleName } = useParams();
  const name = decodeURIComponent(moduleName ?? '头颈与神经');
  const app = useApp();
  const moduleCases = cases.filter((item) => item.module === name);
  const chapters = [...new Set(moduleCases.map((item) => item.chapter))];
  const done = moduleCases.filter((item) => app.passedCaseIds.includes(item.id)).length;
  return <main className="page module-page">
    <Link className="back-link" to="/student"><ArrowLeft />返回身体探索</Link>
    <div className="page-heading"><div><p className="eyebrow">身体模块 · {done}/{moduleCases.length} 已过关</p><h1>{name}</h1><p>{name === '综合挑战' ? '整合多模态与图像质量判断，完成最终能力验证。' : '按章节从基础技术到综合决策逐关推进。'}</p></div><div className="progress-block"><strong>{moduleCases.length ? Math.round(done / moduleCases.length * 100) : 0}%</strong><span>模块进度</span></div></div>
    <div className="chapter-stack">{chapters.map((chapter) => <section key={chapter} className="chapter-band"><div className="chapter-heading"><div><BookOpen /><span><h2>{chapter}</h2><p>章节内按顺序解锁，锁定关可查看具体条件。</p></span></div><span>{moduleCases.filter((item) => item.chapter === chapter && app.passedCaseIds.includes(item.id)).length}/{moduleCases.filter((item) => item.chapter === chapter).length}</span></div><div className="level-track">{moduleCases.filter((item) => item.chapter === chapter).sort((a, b) => a.order - b.order).map((item, index) => {
      const state = getLevelState({ index, caseId: item.id, passedCaseIds: app.passedCaseIds, draftCaseId: app.draft?.caseId ?? null });
      const content = <><span className={`level-node ${state}`}>{state === 'passed' ? <Check /> : state === 'locked' ? <LockKeyhole /> : index + 1}</span><span><strong>{item.id} {item.title}</strong><small>{state === 'passed' ? '已通过 · 可重练' : state === 'locked' ? `完成上一关后解锁` : state === 'in_progress' ? '草稿已保存' : '可开始'}</small></span></>;
      return state === 'locked' ? <button className="level-item" key={item.id} title="完成上一关后解锁" onClick={() => window.alert(`请先完成 ${moduleCases.filter((c) => c.chapter === chapter).sort((a, b) => a.order - b.order)[index - 1]?.id ?? '前置'} 关卡`)}>{content}</button> : <Link className="level-item" key={item.id} to={`/student/case/${item.id}/brief`}>{content}</Link>;
    })}</div></section>)}</div>
  </main>;
}

export function CaseBriefPage() {
  const { caseId } = useParams();
  const item = findCase(caseId);
  const app = useApp();
  const navigate = useNavigate();
  const [accepted, setAccepted] = useState(false);
  const handleDemo = () => {
    app.demoCompleteScenario(item.id);
    navigate(`/student/case/${item.id}/result`);
  };
  return <main className="page case-brief-page"><Link className="back-link" to={`/student/module/${encodeURIComponent(item.module)}`}><ArrowLeft />返回章节</Link><div className="brief-grid"><section><div className="case-meta"><span>案例 {item.id}</span><span>预计 25 分钟</span><span>难度 · 适中</span></div><h1>{item.title}</h1><p className="opening-quote">{item.opening}</p><div className="content-section"><h2>本关任务</h2><p>{item.requirement}</p></div><div className="content-section"><h2>核心知识点</h2><div className="tag-row">{item.knowledgePoints.map((point) => <span key={point}>{point}</span>)}</div></div></section><aside className="brief-aside"><div className="role-box"><BrainCircuit /><div><small>你的导师</small><strong>{item.agentRole}</strong><p>每轮最多提出一个关键问题，不代替你提交答案。</p></div></div><div className="rubric-list"><h2>评价构成</h2>{item.rubrics.map((rubric) => <div key={rubric.name}><span>{rubric.name}</span><strong>{rubric.points} 分</strong></div>)}</div><label className="safety-ack"><input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} /><span><strong>我已阅读安全边界</strong><small>涉及患者状态变化时停止检查并按授权流程上报。</small></span></label><Link aria-disabled={!accepted} className={`button primary wide ${!accepted ? 'disabled' : ''}`} to={accepted ? `/student/case/${item.id}/work` : '#'}>进入实训<ArrowRight /></Link><button className="button ghost wide demo-btn" onClick={handleDemo}><Zap /> 一键演示（自动完成全部流程）</button></aside></div></main>;
}

export function CaseWorkPage() {
  const { caseId } = useParams();
  return <ScenarioWorkspace item={findCase(caseId)} />;
}

export function CasePreviewPage() {
  const { caseId } = useParams();
  const item = findCase(caseId);
  const app = useApp();
  const navigate = useNavigate();
  const answers = app.draft?.caseId === item.id ? app.draft.answers : [];
  const missing = steps.filter((_, index) => !answers[index]?.response || !answers[index]?.rationale);
  const [safety, setSafety] = useState(false);
  function submit() {
    const attempt = app.submitAttempt(item.id, safety);
    navigate(`/student/case/${item.id}/result`, { state: { attemptId: attempt.id } });
  }
  return <main className="page preview-page"><Link className="back-link" to={`/student/case/${item.id}/work`}><ArrowLeft />返回修改</Link><div className="page-heading"><div><p className="eyebrow">方案版本 · 提交前检查</p><h1>五步检查方案预览</h1><p>提交后生成不可变版本；重新挑战会创建新的尝试。</p></div><span className="status-pill">案例 {item.id}</span></div>{missing.length > 0 && <div className="validation-summary" role="alert"><AlertTriangle /><div><strong>还有 {missing.length} 个步骤未完整填写</strong><p>{missing.map((item) => item.name).join('、')}</p></div></div>}<div className="preview-layout"><section className="plan-sections">{steps.map((step, index) => <article key={step.name}><header><span>{index + 1}</span><h2>{step.name}</h2><Link to={`/student/case/${item.id}/work`}>修改</Link></header><p>{answers[index]?.response || '尚未填写本步骤方案。'}</p><small>{answers[index]?.rationale || '尚未补充理由与证据。'}</small></article>)}</section><aside className="submit-panel"><FileCheck2 /><h2>提交确认</h2><p>系统将按案例四维量表形成 AI 初评，并独立检查关键安全项。</p><label className="safety-ack"><input type="checkbox" checked={safety} onChange={(event) => setSafety(event.target.checked)} /><span><strong>确认安全核验已完成</strong><small>身份、部位、病情变化与授权状态均已纳入方案。</small></span></label><button className="button primary wide" disabled={missing.length > 0 || !safety} onClick={submit}>提交本次方案</button><small>按钮不可用时，请完成缺失步骤和安全确认。</small></aside></div></main>;
}

export function CaseResultPage() {
  const { caseId } = useParams();
  const item = findCase(caseId);
  const app = useApp();
  const attempt = app.attempts.find((record) => record.caseId === item.id) ?? app.attempts[0];
  const score = attempt?.reviewed?.score ?? attempt?.evaluation.totalScore ?? 82;
  const passed = attempt?.evaluation.passed ?? true;
  const evidence = attempt?.processEvidence ?? [];
  const competencyNames = ['临床依据', '技术路线', '参数设定', '质量控制', '应急预案'];

  const competencyData = useMemo(() => {
    const data: Record<string, { score: number; evidence: typeof evidence }> = {};
    for (const comp of competencyNames) {
      const compEvidence = evidence.filter((e) => e.competency === comp);
      const evidenceBonus = Math.min(compEvidence.length * 8, 24);
      data[comp] = { score: Math.min(100, Math.round(score * 0.6 + evidenceBonus + 20)), evidence: compEvidence };
    }
    return data;
  }, [score, evidence]);

  const competencyFeedback: Record<string, { good: string; improve: string }> = {
    '临床依据': { good: '能准确核验检查申请与临床问题，关键信息提取完整。', improve: '检查申请分类需更准确，注意提取临床问题中的关键信息。' },
    '技术路线': { good: '检查模态选择合理，方案对照逻辑清晰。', improve: '方案选择缺少充分对比分析，建议补充方案取舍理由。' },
    '参数设定': { good: '参数策略考虑全面，能根据患者和设备差异进行调整。', improve: '参数策略较为笼统，需针对患者个体差异明确调整说明。' },
    '质量控制': { good: '质控标准明确，能准确识别图像缺陷并分级判断。', improve: '质控判断缺少分级表述，建议使用"可接受/有限接受/需重做"框架。' },
    '应急预案': { good: '应急处置流程完整，停止阈值、上报对象和记录闭环均有覆盖。', improve: '应急方案缺少停止检查阈值和具体上报流程，需完善处置闭环。' },
  };

  return <main className="page result-page"><div className={`result-hero ${passed ? 'pass' : 'retry'}`}>{passed ? <BadgeCheck /> : <ShieldAlert />}<div><p className="eyebrow">{attempt?.reviewed ? '教师已复核' : 'AI 形成性初评'}</p><h1>{passed ? '本关已通过' : '本次方案需要重练'}</h1><p>{passed ? '下一关已解锁，五项能力档案已更新。' : '关键安全项不能被总分抵消，请按补训建议重新挑战。'}</p></div><div className="score-ring"><strong>{score}</strong><span>/ 100</span></div></div><div className="result-grid"><section><h2>五项能力评估</h2><div className="rubric-results">{competencyNames.map((comp) => { const cd = competencyData[comp]; const compScore = cd?.score ?? 0; const fb = compScore >= 70 ? competencyFeedback[comp]?.good : competencyFeedback[comp]?.improve; return <article key={comp}><div><strong>{comp}</strong><span>{compScore} / 100</span></div><div className="score-bar"><span style={{ width: `${compScore}%` }} /></div><p>{fb ?? '暂无评估数据'}</p>{cd && cd.evidence.length > 0 && <div className="result-evidence-tags">{cd.evidence.slice(0, 2).map((e) => <span key={e.id} className="result-evidence-tag">{e.sourceAction}</span>)}</div>}</article>; })}</div></section><aside><div className={`safety-result ${passed ? 'ok' : 'fail'}`}>{passed ? <CheckCircle2 /> : <ShieldAlert />}<div><strong>{passed ? '关键安全项全部通过' : '存在关键安全遗漏'}</strong><p>{passed ? '身份、部位、病情和上报流程均有证据。' : '未明确说明病情恶化时的停止与上报流程。'}</p></div></div><div className="remediation"><h2>下一步建议</h2><ol><li>在参数选择中补充设备差异下的调整方向。</li><li>用"可接受 / 有限接受 / 需重做"表述质控结论。</li><li>继续记录异常事件的上报与复核闭环。</li></ol></div>{passed ? <Link className="button primary wide" to={`/student/module/${encodeURIComponent(item.module)}`}>进入下一关<ArrowRight /></Link> : <Link className="button primary wide" to={`/student/case/${item.id}/brief`}><RotateCcw />按建议重新挑战</Link>}</aside></div></main>;
}

export function ReviewBookPage() {
  const app = useApp();
  const [reviewMode, setReviewMode] = useState<'remediation' | 'history'>('remediation');
  const [showMyReport, setShowMyReport] = useState(false);
  const studentReport = useMemo(() => {
    if (!app.attempts.length) return null;
    const latest = app.attempts[0];
    const item = findCase(latest.caseId);
    return generateStudentReport(app.user?.name ?? '林同学', item, app.attempts.filter((a) => a.caseId === latest.caseId));
  }, [app.attempts, app.user?.name]);
  const competencies = [{ name: '临床依据', value: 82 }, { name: '技术路线', value: 76 }, { name: '参数设定', value: 68 }, { name: '质量控制', value: 72 }, { name: '应急预案', value: 61 }];
  return <main className="page review-growth-page">
    <div className="page-heading"><div><p className="eyebrow">复盘、补训与学习证据</p><h1>复盘与成长</h1><p>在一个页面处理待补训任务，并查看能力变化与阶段成果。</p></div><button className="button secondary">导出学习报告</button></div>
    <div className="review-growth-grid">
      <section className="review-column">
        <div className="section-heading">
          <div><h2>{reviewMode === 'remediation' ? '待补训任务' : '全部学习记录'}</h2><p>{reviewMode === 'remediation' ? '未过关、安全遗漏和教师退回任务' : '查看已完成、待复核和需要补训的历次记录'}</p></div>
          <div className="segmented compact" aria-label="复盘记录范围">
            <button type="button" aria-pressed={reviewMode === 'remediation'} onClick={() => setReviewMode('remediation')}>待补训</button>
            <button type="button" aria-pressed={reviewMode === 'history'} onClick={() => setReviewMode('history')}>全部记录</button>
          </div>
        </div>
        <div className="review-list">
          {reviewMode === 'remediation' ? <>
            <article><span className="risk-icon"><ShieldAlert /></span><div><p className="eyebrow">安全项 · 案例 03</p><h3>支气管金属异物急诊</h3><p>未完整说明病情恶化时停止检查、启动气道团队和记录流程。</p><div className="tag-row"><span>应急预案</span><span>团队沟通</span></div></div><Link className="button primary" to="/student/case/03/brief">继续补训<ArrowRight /></Link></article>
            {app.attempts.length === 0 && <article className="low-score"><span className="risk-icon"><TrendingUp /></span><div><p className="eyebrow">建议复习</p><h3>图像质量证据表达</h3><p>暂无更多待重练任务，可以回看右侧能力维度。</p></div></article>}
          </> : <>
            <article className="history-record"><span className="risk-icon history"><CheckCircle2 /></span><div><p className="eyebrow">已通过 · 案例 06</p><h3>儿童腺样体肥大的影像学评估技术优选与方案实施</h3><p>教师复核完成 · 综合得分 88</p></div><Link className="button secondary" to="/student/case/06/result">查看记录<ArrowRight /></Link></article>
            <article className="history-record"><span className="risk-icon history"><CheckCircle2 /></span><div><p className="eyebrow">已通过 · 案例 04</p><h3>骨龄检测的技术标准化与动态评估方案</h3><p>AI 初评完成 · 综合得分 84</p></div><Link className="button secondary" to="/student/case/04/result">查看记录<ArrowRight /></Link></article>
            <article className="history-record pending"><span className="risk-icon history"><Clock3 /></span><div><p className="eyebrow">待补训 · 案例 03</p><h3>支气管金属异物急诊</h3><p>关键安全项未通过 · 等待重新挑战</p></div><Link className="button secondary" to="/student/case/03/brief">查看任务<ArrowRight /></Link></article>
          </>}
        </div>
      </section>
      <section className="growth-column"><div className="competency-panel"><div className="section-heading"><div><h2>五项能力</h2><p>最近 30 天 · 已评价 3 个案例</p></div><span className="demo-badge">本地演示数据</span></div>{competencies.map((item) => <div className="competency-row" key={item.name}><span>{item.name}</span><div><i style={{ width: `${item.value}%` }} /></div><strong>{item.value}</strong></div>)}</div><aside className="growth-next"><Target /><p className="eyebrow">下一项提升建议</p><h2>把应急处置写成可执行闭环</h2><p>优先完成急诊胸部与循环案例，训练停止检查、团队上报与记录。</p><Link className="button primary" to="/student/module/胸部与循环">前往推荐模块<ArrowRight /></Link></aside></section>
    </div>
    <section className="achievement-band"><div><Medal /><span><strong>标准化起步</strong><small>完成 3 个基础案例</small></span></div><div><Clock3 /><span><strong>连续学习 2 周</strong><small>来源于真实提交记录</small></span></div><div><CheckCircle2 /><span><strong>安全核验 2 次通过</strong><small>关键安全项无失败</small></span></div></section>
    {studentReport && <section className="my-report-section">
      <div className="my-report-toggle" onClick={() => setShowMyReport(!showMyReport)} role="button" tabIndex={0}>
        <div><h2><FileCheck2 /> 我的个人报告</h2><p>基于「{studentReport.caseTitle}」实训数据生成 · 综合 {studentReport.performance.score} 分 · {studentReport.performance.passed ? '已通过' : '待提升'}</p></div>
        <span className={`chevron-icon ${showMyReport ? 'open' : ''}`}><ChevronRight /></span>
      </div>
      {showMyReport && <div className="my-report-body">
        <div className="content-section">
          <h2>个人能力诊断</h2>
          <div className="report-comp-list">
            {studentReport.competencyDiagnosis.map((c) => {
              const levelClass = c.level === '优秀' ? 'excellent' : c.level === '良好' ? 'good' : c.level === '合格' ? 'fair' : c.level === '薄弱' ? 'weak' : 'poor';
              return (
              <div key={c.name} className="report-comp-item">
                <div className="report-comp-header"><span className="report-comp-name">{c.name}</span><span className="report-comp-score">{c.score}/{c.maxScore}分</span><span className={`report-comp-level level-${levelClass}`}>{c.level}</span></div>
                <p className="report-comp-analysis">{c.suggestion}</p>
                {c.strengths.length > 0 && <div className="report-comp-evidence">{c.strengths.map((s, i) => <span key={i} className="evidence-chip">{s}</span>)}</div>}
                {c.gaps.length > 0 && <div className="report-comp-evidence" style={{marginTop: 4}}>{c.gaps.map((g, i) => <span key={i} className="evidence-chip" style={{background: 'rgba(248,113,113,.1)', color: '#f87171'}}>{g}</span>)}</div>}
              </div>);
            })}
          </div>
        </div>
        {studentReport.errorAnalysis.length > 0 && <div className="content-section">
          <h2>错题复盘</h2>
          <div className="report-comp-list">
            {studentReport.errorAnalysis.map((err, i) => (
              <div key={i} className="report-comp-item">
                <div className="report-comp-header"><span className="report-comp-name">{err.category}</span><span className={`report-comp-level level-${err.severity === 'critical' ? 'poor' : err.severity === 'moderate' ? 'weak' : 'fair'}`}>{err.severity === 'critical' ? '严重' : err.severity === 'moderate' ? '中等' : '轻微'}</span></div>
                <p className="report-comp-analysis">{err.description}</p>
                <p className="report-comp-analysis" style={{color: 'var(--teal)'}}>{err.correction}</p>
              </div>
            ))}
          </div>
        </div>}
        <div className="content-section">
          <h2>综合评价</h2>
          <div className="report-eval-grid">
            <div className="report-eval-card"><div className="report-eval-header"><span>学习态度</span></div><p>{studentReport.comprehensiveEvaluation.attitude}</p></div>
            <div className="report-eval-card"><div className="report-eval-header"><span>答题效率</span></div><p>{studentReport.comprehensiveEvaluation.efficiency}</p></div>
            <div className="report-eval-card"><div className="report-eval-header"><span>解题方法</span></div><p>{studentReport.comprehensiveEvaluation.methodology}</p></div>
            <div className="report-eval-card"><div className="report-eval-header"><span>学习稳定性</span></div><p>{studentReport.comprehensiveEvaluation.stability}</p></div>
          </div>
          <p className="section-desc" style={{marginTop: 12}}>{studentReport.comprehensiveEvaluation.overallComment}</p>
        </div>
        <div className="content-section">
          <h2>个性化提升方案</h2>
          <div className="report-plan-grid">
            <div className="report-plan-col"><h4>短期目标（{studentReport.improvementPlan.shortTerm.timeline}）</h4><p style={{margin: '0 0 8px', fontSize: 13, color: 'var(--text)', fontWeight: 600}}>{studentReport.improvementPlan.shortTerm.goal}</p><ul>{studentReport.improvementPlan.shortTerm.actions.map((a, i) => <li key={i}><CheckCircle2 /> {a}</li>)}</ul></div>
            <div className="report-plan-col"><h4>中期目标（{studentReport.improvementPlan.midTerm.timeline}）</h4><p style={{margin: '0 0 8px', fontSize: 13, color: 'var(--text)', fontWeight: 600}}>{studentReport.improvementPlan.midTerm.goal}</p><ul>{studentReport.improvementPlan.midTerm.actions.map((a, i) => <li key={i}><CheckCircle2 /> {a}</li>)}</ul></div>
            <div className="report-plan-col"><h4>推荐资源</h4><ul>{studentReport.improvementPlan.resources.map((r, i) => <li key={i}><BookOpen /> {r}</li>)}</ul></div>
          </div>
        </div>
      </div>}
    </section>}
  </main>;
}
