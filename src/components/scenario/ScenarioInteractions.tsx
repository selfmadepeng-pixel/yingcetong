'use client';

import { AlertTriangle, ArrowDown, ArrowUp, Check, ImageOff, MessageCircleQuestion, SlidersHorizontal } from 'lucide-react';
import type { ReactElement } from 'react';
import type { Competency, InteractionType, ProcessEvidence, ScenarioDraft, SceneConfig, SceneResponse, ScenarioValue } from '@/lib/domain/scenario/types';
import { caseImages } from '@/lib/domain/scenario/caseAssets';

interface InteractionProps {
  scene: SceneConfig;
  response: SceneResponse;
  draft: ScenarioDraft;
  onChange: (response: SceneResponse) => void;
}

const placementOptions = [
  { value: 'must_verify', label: '必须先核验' },
  { value: 'later', label: '稍后补充' },
  { value: 'irrelevant', label: '当前无关' },
];

const pathOptions = [
  { value: 'now', label: '立即执行' },
  { value: 'conditional', label: '条件满足后升级' },
  { value: 'skip', label: '当前不选' },
];

function withValue(response: SceneResponse, key: string, value: ScenarioValue): SceneResponse {
  return { ...response, values: { ...response.values, [key]: value } };
}

function EvidenceDesk({ scene, response, onChange }: InteractionProps) {
  return <section className="interaction-block evidence-desk" aria-labelledby="evidence-title">
    <div className="interaction-title"><div><span>01</span><div><h2 id="evidence-title">病例证据桌</h2><p>把会改变检查安全性和路径的资料先分出来。</p></div></div><small>分类动作会写入过程证据</small></div>
    <div className="evidence-card-grid">{scene.content.items?.map((item) => <article key={item.id}>
      <div><strong>{item.label}</strong>{item.description && <small>{item.description}</small>}</div>
      <label><span className="sr-only">分类 {item.label}</span><select aria-label={`分类 ${item.label}`} value={String(response.values[item.id] ?? '')} onChange={(event) => onChange(withValue(response, item.id, event.target.value))}>
        <option value="">选择分类</option>{placementOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select></label>
    </article>)}</div>
  </section>;
}

function RoleDialogue({ scene, response, onChange }: InteractionProps) {
  const responseKey = scene.validation.requiredKeys.includes('priorityQuestion') ? 'priorityQuestion' : 'question';
  const selected = String(response.values[responseKey] ?? '');
  return <section className="interaction-block role-dialogue">
    <div className="interaction-title"><div><MessageCircleQuestion /><div><h2>问诊与团队对话</h2><p>每轮选一个最影响当前决策的问题。</p></div></div></div>
    <div className="dialogue-options">{scene.content.questions?.map((question) => <button type="button" className={selected === question.id ? 'selected' : ''} key={question.id} onClick={() => onChange(withValue(response, responseKey, question.id))}>
      <span>{question.label}</span>{selected === question.id && <Check />}
    </button>)}</div>
    {selected && <div className="fact-reply" role="status"><strong>已知事实</strong><p>{scene.content.availableFacts?.[selected] ?? '该问题暂无已配置事实，请向教师或有资质人员核验。'}</p></div>}
  </section>;
}

function PathBuilder({ scene, response, onChange }: InteractionProps) {
  return <section className="interaction-block path-builder">
    <div className="interaction-title"><div><span>02</span><div><h2>检查路径拼图</h2><p>把检查卡放入当前路径，不把诊断结论当作已知事实。</p></div></div></div>
    <div className="path-card-grid">{scene.content.items?.map((item) => <article key={item.id}>
      <strong>{item.label}</strong>
      <div className="segmented-control" role="group" aria-label={`${item.label}路径位置`}>{pathOptions.map((option) => <button type="button" key={option.value} aria-pressed={response.values[item.id] === option.value} onClick={() => onChange(withValue(response, item.id, option.value))}>{option.label}</button>)}</div>
    </article>)}</div>
  </section>;
}

function PlanComparison({ scene, response, onChange }: InteractionProps) {
  return <section className="interaction-block plan-comparison">
    <div className="interaction-title"><div><SlidersHorizontal /><div><h2>方案对照</h2><p>选出当前更合适的方案，并留下可复核的取舍依据。</p></div></div></div>
    <div className="plan-choice-grid">{scene.content.comparisonPlans?.map((plan) => <button type="button" key={plan.id} aria-pressed={response.values.comparison === plan.id} onClick={() => onChange(withValue(response, 'comparison', plan.id))}><strong>{plan.label}</strong>{plan.description && <small>{plan.description}</small>}</button>)}</div>
    <label className="compact-input">关键取舍理由<input value={response.reason ?? ''} onChange={(event) => onChange({ ...response, reason: event.target.value })} placeholder="例如：什么条件满足时升级或切换" /></label>
  </section>;
}

function ActionSequencer({ scene, response, onChange }: InteractionProps) {
  const defaults = scene.content.actions?.map((action) => action.id) ?? [];
  const order = response.order?.length ? response.order : defaults;
  const actions = new Map(scene.content.actions?.map((action) => [action.id, action]));
  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[index], next[target]] = [next[target], next[index]];
    onChange({ ...withValue(response, 'sequence', next), order: next });
  }
  return <section className="interaction-block sequence-console">
    <div className="interaction-title"><div><span>03</span><div><h2>操作顺序台</h2><p>调整动作顺序，形成可执行的检查流程。</p></div></div><small>每次调整均会留痕</small></div>
    <ol className="sequence-list">{order.map((id, index) => <li key={id}><span>{index + 1}</span><strong>{actions.get(id)?.label ?? id}</strong><div><button type="button" aria-label={`上移 ${actions.get(id)?.label ?? id}`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp /></button><button type="button" aria-label={`下移 ${actions.get(id)?.label ?? id}`} disabled={index === order.length - 1} onClick={() => move(index, 1)}><ArrowDown /></button></div></li>)}</ol>
    {scene.validation.requiredKeys.includes('communication') && <label className="compact-input">压迫疼痛沟通方式<select value={String(response.values.communication ?? '')} onChange={(event) => onChange(withValue(response, 'communication', event.target.value))}><option value="">选择沟通方式</option><option value="explain_then_pause">解释过程并按患者状态暂停</option><option value="paced_check">分阶段确认耐受程度</option><option value="continue_without_check">不核验直接继续</option></select></label>}
  </section>;
}

function PositioningCanvas({ response, onChange }: InteractionProps) {
  return <section className="interaction-block positioning-canvas">
    <div className="interaction-title"><div><span className="teaching-mark">教学示意</span><div><h2>体位与覆盖画布</h2><p>这里训练覆盖思路，不模拟真实设备或 DICOM 操作。</p></div></div></div>
    <div className="positioning-stage"><div className="position-silhouette" aria-hidden="true"><span /><i /></div><div className="position-controls">
      <label>体位<select value={String(response.values.position ?? '')} onChange={(event) => onChange(withValue(response, 'position', event.target.value))}><option value="">选择体位</option><option value="standard">标准体位</option><option value="adapted">按配合情况调整</option></select></label>
      <label>覆盖范围<select value={String(response.values.coverage ?? '')} onChange={(event) => onChange(withValue(response, 'coverage', event.target.value))}><option value="">选择覆盖</option><option value="target_complete">目标区域完整覆盖</option><option value="limited_review">受限覆盖并提交复核</option></select></label>
    </div></div>
  </section>;
}

function ProtocolConsole({ scene, response, onChange }: InteractionProps) {
  return <section className="interaction-block protocol-console">
    <div className="interaction-title"><div><SlidersHorizontal /><div><h2>扫描协议控制台</h2><p>仅使用教师限定的定性范围；具体机型参数需由教师配置。</p></div></div></div>
    <div className="parameter-grid">{scene.content.parameters?.map((parameter) => {
      const value = Number(response.values[parameter.id] ?? parameter.defaultValue);
      return <label key={parameter.id}><span><strong>{parameter.label}</strong><b>等级 {value}</b></span><input type="range" min={parameter.min} max={parameter.max} step={parameter.step} value={value} onChange={(event) => onChange(withValue(response, parameter.id, Number(event.target.value)))} /><small>{value <= parameter.defaultValue ? parameter.lowTrend : parameter.highTrend}</small></label>;
    })}</div>
  </section>;
}

function QualityLab({ scene, response, draft, onChange }: InteractionProps) {
  const images = caseImages[draft.caseId];
  return <section className="interaction-block quality-lab">
    <div className="interaction-title"><div><span>04</span><div><h2>图像质控台</h2><p>{images ? '观察影像资料，标出问题后判断是否需要复核或重做。' : '观察教学示意，标出问题后判断是否需要复核或重做。'}</p></div></div><small>{images ? '教学影像' : '非真实患者图像'}</small></div>
    <div className="teaching-images">{images ? images.map((img, i) => <div key={img.src}><span>{String.fromCharCode(65 + i)}</span><div className="case-image-frame"><img src={img.src} alt={img.label} /></div><small>{img.label}</small></div>) : <><div><span>A</span><div className="mock-radiograph"><i /></div><small>教学示意 A</small></div><div><span>B</span><div className="mock-radiograph shifted"><i /></div><small>教学示意 B</small></div></>}</div>
    <div className="quality-controls"><fieldset><legend>观察到的主要问题</legend><div className="chip-options">{scene.options.map((option) => <button type="button" key={option.id} aria-pressed={response.values.defect === option.id} onClick={() => onChange(withValue(response, 'defect', option.id))}>{option.label}</button>)}</div></fieldset><fieldset><legend>可接受性判断</legend><div className="chip-options">{[['acceptable', '可接受'], ['limited', '有限接受'], ['redo', '需按授权流程重做']].map(([value, label]) => <button type="button" key={value} aria-pressed={response.values.decision === value} onClick={() => onChange(withValue(response, 'decision', value))}>{label}</button>)}</div></fieldset></div>
    {scene.content.teacherAssetStatus === 'missing_review' && <div className="asset-warning"><ImageOff /><span>图像资源加载失败，已保留文字任务并标记教师复核。</span></div>}
  </section>;
}

function EventTimeline({ scene, response, onChange }: InteractionProps) {
  return <section className="interaction-block event-timeline">
    <div className="interaction-title"><div><AlertTriangle /><div><h2>{scene.content.visibleTimer ? '急诊处置时间轴' : '条件变化时间轴'}</h2><p>把受影响动作放入立即、同时或暂停处理。</p></div></div>{scene.content.visibleTimer && <time aria-label="急诊演练倒计时">03:00</time>}</div>
    <div className="timeline-list">{scene.content.actions?.map((action) => <article key={action.id}><strong>{action.label}</strong><select aria-label={`${action.label}处理时机`} value={String(response.values[action.id] ?? '')} onChange={(event) => onChange(withValue(response, action.id, event.target.value))}><option value="">选择时机</option><option value="immediate">立即处理</option><option value="simultaneous">同时处理</option><option value="paused">暂停处理</option></select></article>)}</div>
  </section>;
}

const competencyOrder: Competency[] = ['临床依据', '技术路线', '参数设定', '质量控制', '应急预案'];

function HandoffBuilder({ response, draft, onChange }: InteractionProps) {
  const removed = new Set(response.removedEvidenceIds ?? []);
  function toggleEvidence(evidence: ProcessEvidence) {
    const next = new Set(removed);
    if (next.has(evidence.id)) next.delete(evidence.id); else next.add(evidence.id);
    onChange({ ...response, removedEvidenceIds: [...next] });
  }
  return <section className="interaction-block handoff-builder">
    <div className="interaction-title"><div><span>05</span><div><h2>交接方案拼装</h2><p>只整理前面真实发生的操作证据；删减不会改写原始过程记录。</p></div></div></div>
    <div className="handoff-groups">{competencyOrder.map((competency) => <section key={competency}><h3>{competency}</h3>{draft.evidence.filter((entry) => entry.competency === competency).length ? draft.evidence.filter((entry) => entry.competency === competency).map((entry) => <label key={entry.id} className={removed.has(entry.id) ? 'removed' : ''}><input type="checkbox" checked={!removed.has(entry.id)} onChange={() => toggleEvidence(entry)} /><span><strong>{entry.summary}</strong><small>{entry.sceneTitle} / {entry.sourceAction}</small></span></label>) : <p>尚无可引用证据</p>}</section>)}</div>
    <label className="handoff-text">最终交接说明 <span>{response.customText?.length ?? 0}/300</span><textarea rows={7} minLength={120} maxLength={300} value={response.customText ?? ''} onChange={(event) => onChange({ ...response, customText: event.target.value })} placeholder="用 120-300 字说明检查依据、路径、关键操作、质控判断和异常处置。不要补写未发生的检查结果。" /></label>
  </section>;
}

const interactionComponents: Record<InteractionType, (props: InteractionProps) => ReactElement> = {
  evidenceDesk: EvidenceDesk,
  roleDialogue: RoleDialogue,
  pathBuilder: PathBuilder,
  planComparison: PlanComparison,
  actionSequencer: ActionSequencer,
  positioningCanvas: PositioningCanvas,
  protocolConsole: ProtocolConsole,
  qualityLab: QualityLab,
  eventTimeline: EventTimeline,
  handoffBuilder: HandoffBuilder,
};

export function ScenarioInteractions(props: InteractionProps) {
  const types = [props.scene.type, ...(props.scene.content.secondaryTypes ?? [])];
  return <>{types.map((type) => {
    const Component = interactionComponents[type];
    return <Component key={type} {...props} />;
  })}</>;
}
