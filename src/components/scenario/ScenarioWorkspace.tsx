import { AlertCircle, ArrowLeft, ArrowRight, BookOpen, BrainCircuit, Check, ChevronRight, CircleDot, CloudOff, Expand, FileText, Pause, RotateCcw, Save, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getScenarioConfig, interactionLabels } from '../../scenario/config';
import { createScenarioDraft, migrateLegacyDraft } from '../../scenario/engine';
import type { ScenarioDraft, ScenarioValue, SceneConfig, SceneResponse } from '../../scenario/types';
import type { TrainingCase } from '../../types';
import { isScenarioDraft, useApp } from '../../lib/store';
import { ScenarioInteractions } from './ScenarioInteractions';
import { AIAssistant } from '../AIAssistant';

const caseImages: Record<string, { src: string; label: string }[]> = {
  '51': [
    { src: '/assets/case-51-ct-left.png', label: 'CT 肺窗（上叶层面）' },
    { src: '/assets/case-51-ct-right.png', label: 'CT 肺窗（中叶层面）' },
  ],
};

function initialResponse(scene: SceneConfig, draft: ScenarioDraft): SceneResponse {
  const saved = draft.sceneStates[scene.id]?.response;
  if (saved) return saved;
  const values: Record<string, ScenarioValue> = Object.fromEntries(scene.content.parameters?.map((parameter) => [parameter.id, parameter.defaultValue]) ?? []);
  const order = scene.content.actions?.map((action) => action.id);
  if (order?.length && scene.type === 'actionSequencer') values.sequence = order;
  return { values, order };
}

function statusLabel(status: ScenarioDraft['sceneStates'][string]['status']) {
  if (status === 'completed') return '已完成';
  if (status === 'current') return '进行中';
  if (status === 'needs_redo') return '需重做';
  if (status === 'affected') return '受影响';
  if (status === 'blocked') return '被阻断';
  if (status === 'available') return '可进入';
  return '未解锁';
}

export function ScenarioWorkspace({ item }: { item: TrainingCase }) {
  const app = useApp();
  const navigate = useNavigate();
  const config = useMemo(() => getScenarioConfig(item), [item]);
  const fallbackDraft = useMemo(() => createScenarioDraft(config), [config]);
  const draft = app.draft?.caseId === item.id
    ? (isScenarioDraft(app.draft) ? app.draft : migrateLegacyDraft(app.draft, config))
    : fallbackDraft;
  const scene = config.scenes.find((entry) => entry.id === draft.currentSceneId) ?? config.scenes[0];
  const [editing, setEditing] = useState<{ sceneId: string; response: SceneResponse }>(() => ({ sceneId: scene.id, response: initialResponse(scene, draft) }));
  const [errors, setErrors] = useState<string[]>([]);
  const [mentorOpen, setMentorOpen] = useState(false);
  const [dossierOpen, setDossierOpen] = useState(() => typeof window.matchMedia !== 'function' || !window.matchMedia('(max-width: 900px)').matches);

  const response = editing.sceneId === scene.id ? editing.response : initialResponse(scene, draft);
  const sceneIndex = config.sceneOrder.indexOf(scene.id);
  const completedCount = config.scenes.filter((entry) => draft.sceneStates[entry.id]?.status === 'completed').length;
  const progress = Math.round(completedCount / config.scenes.length * 100);

  useEffect(() => {
    app.initializeScenario(item.id);
  }, [item.id]);

  useEffect(() => {
    setEditing({ sceneId: scene.id, response: initialResponse(scene, draft) });
    setErrors(draft.sceneStates[scene.id]?.errors ?? []);
  }, [scene.id]);

  function updateResponse(next: SceneResponse) {
    setEditing({ sceneId: scene.id, response: next });
    setErrors([]);
    app.saveSceneResponse(item.id, scene.id, next);
  }

  function completeCurrentScene() {
    const result = app.completeScenarioScene(item.id, scene.id, response);
    setErrors(result.errors);
    if (!result.ok) {
      setMentorOpen(true);
      return;
    }
    if (sceneIndex === config.scenes.length - 1) navigate(`/student/case/${item.id}/preview`);
  }

  function selectScene(sceneId: string) {
    const target = draft.sceneStates[sceneId];
    if (!target || target.status === 'locked') return;
    app.selectScenarioScene(item.id, sceneId);
    setErrors([]);
  }

  const saveLabel = draft.saveState === 'offline_pending' ? '离线保存，待同步' : draft.saveState === 'conflict' ? '存在版本冲突' : `已保存 ${new Date(draft.savedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;

  return <main className="scenario-workspace">
    <header className="scenario-toolbar">
      <Link to={`/student/case/${item.id}/brief`} className="icon-button" aria-label="返回任务简报"><ArrowLeft /></Link>
      <div className="scenario-case-title"><small>案例 {item.id} · {config.primaryArchetype}</small><strong>{item.title}</strong></div>
      <div className="scenario-progress" aria-label={`场景进度 ${progress}%`}><span><i style={{ width: `${progress}%` }} /></span><small>{completedCount}/{config.scenes.length} 场景</small></div>
      <span className={`scenario-save-state ${draft.saveState}`} role="status">{draft.saveState === 'offline_pending' ? <CloudOff /> : <Save />}{saveLabel}</span>
      <Link className="button secondary scenario-pause" to={`/student/case/${item.id}/brief`}><Pause />暂停并退出</Link>
    </header>

    <div className={`scenario-body ${dossierOpen ? '' : 'dossier-closed'}`}>
      <aside className="case-dossier" aria-label="病例资料">
        <div className="dossier-heading"><div><FileText /><span><small>CASE FILE</small><strong>病例资料</strong></span></div><button type="button" aria-label="收起病例资料" onClick={() => setDossierOpen(false)}><X /></button></div>
        <section><h2>角色与任务</h2><p>{item.studentRole}</p><strong>{item.requirement}</strong></section>
        <section><h2>当前已知</h2><p>{item.opening}</p>{scene.content.dossierFacts?.map((fact) => <p className="dossier-fact" key={fact}><CircleDot />{fact}</p>)}</section>
        <section><h2>知识依据</h2><div className="dossier-tags">{item.knowledgePoints.map((point) => <span key={point}>{point}</span>)}</div><details><summary>查看课程知识库</summary><p>{item.knowledgeBase}</p></details></section>
        {caseImages[item.id] && <section className="dossier-images"><h2>影像资料</h2><div className="dossier-image-grid">{caseImages[item.id].map((img) => <figure key={img.src}><img src={img.src} alt={img.label} loading="lazy" /><figcaption>{img.label}</figcaption></figure>)}</div></section>}
        {draft.riskFlags.length > 0 && <section className="risk-section"><h2>待复核变化</h2>{draft.riskFlags.map((flag) => <p key={flag}><AlertCircle />{flag}</p>)}</section>}
      </aside>

      {!dossierOpen && <button className="dossier-reopen" type="button" onClick={() => setDossierOpen(true)}><BookOpen />病例资料<ChevronRight /></button>}

      <section className="scenario-stage">
        <header className="scene-header"><div><p className="eyebrow">场景 {sceneIndex + 1}/{config.scenes.length} · {interactionLabels[scene.type]}</p><h1>{scene.title}</h1><p>{scene.brief}</p></div><span className={`scene-status ${draft.sceneStates[scene.id]?.status}`}>{statusLabel(draft.sceneStates[scene.id]?.status)}</span></header>

        {errors.length > 0 && <div className="scene-errors" role="alert"><AlertCircle /><div><strong>还不能进入下一场景</strong>{errors.map((error) => <p key={error}>{error}</p>)}</div></div>}

        <div className="scene-task-surface">
          <ScenarioInteractions scene={scene} response={response} draft={draft} onChange={updateResponse} />
        </div>

        <footer className="scene-actions"><div><ShieldCheck /><span><small>完成条件</small><strong>{scene.completionCondition}</strong></span></div><button className="button primary" type="button" onClick={completeCurrentScene}>{sceneIndex === config.scenes.length - 1 ? '完成交接并预览' : `完成${scene.title}并继续`}<ArrowRight /></button></footer>
      </section>

      <button className="mentor-fab" type="button" aria-expanded={mentorOpen} aria-label="打开 AI 导师" onClick={() => setMentorOpen((open) => !open)}><BrainCircuit /></button>
      {mentorOpen && <aside className="scenario-mentor" aria-label="AI 导师提示"><header><div><Sparkles /><span><strong>{item.agentRole}</strong><small>基于当前配置提示</small></span></div><button className="icon-button" type="button" aria-label="关闭 AI 导师" onClick={() => setMentorOpen(false)}><X /></button></header><p>{errors[0] ?? scene.hints[0] ?? '先处理会改变安全性和后续路径的条件。'}</p><div className="mentor-boundary">导师不会补写未配置的病例事实，也不会替你生成诊断结论。</div></aside>}

      <AIAssistant caseContext={{
        caseTitle: item.title,
        module: item.module,
        chapter: item.chapter,
        knowledgePoints: item.knowledgePoints,
        requirement: item.requirement,
        currentScene: scene.title,
        completedScenes: config.scenes.filter((s) => draft.sceneStates[s.id]?.status === 'completed').map((s) => s.title),
        studentRole: item.studentRole,
      }} />
    </div>

    <nav className="scene-route" aria-label="案例场景路线">{config.scenes.map((entry, index) => {
      const status = draft.sceneStates[entry.id]?.status ?? 'locked';
      return <button type="button" key={entry.id} disabled={status === 'locked'} className={`${status} ${entry.id === scene.id ? 'active' : ''}`} onClick={() => selectScene(entry.id)}><span>{status === 'completed' ? <Check /> : index + 1}</span><span><strong>{entry.title}</strong><small>{statusLabel(status)}</small></span></button>;
    })}<button className="reset-scenario" type="button" onClick={() => app.resetScenario(item.id)} title="清空此案例的新场景草稿"><RotateCcw /><span><strong>重新开始</strong><small>保留历史提交</small></span></button></nav>
  </main>;
}
