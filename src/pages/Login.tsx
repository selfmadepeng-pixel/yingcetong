import { Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Role } from '../types';
import { useApp } from '../lib/store';

export function LoginPage() {
  const [role, setRole] = useState<Role>('student');
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const app = useApp();
  const navigate = useNavigate();

  function quickLogin(value: Role) {
    setRole(value);
    setError('');
    app.login(value, value);
    navigate(value === 'teacher' ? '/teacher' : '/student');
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const expectedAccount = role === 'student' ? 'student' : 'teacher';
    if (account.trim() !== expectedAccount || password !== '123') {
      setError(`${role === 'student' ? '学生' : '教师'}账号或密码不正确。`);
      return;
    }
    setError('');
    setBusy(true);
    window.setTimeout(() => {
      app.login(role, account.trim());
      navigate(role === 'teacher' ? '/teacher' : '/student');
    }, 120);
  }

  return (
    <main className="login-page">
      <section className="login-brand" aria-label="产品介绍">
        <div className="login-copy">
          <p className="eyebrow">医学影像 AI 实习实训平台</p>
          <h1>从临床情境出发，<br />完成每一次影像决策</h1>
          <p>建立可解释、可评价、可复盘的五步检查方案。</p>
        </div>
      </section>
      <section className="login-zone" aria-labelledby="login-title">
        <form className="login-form" onSubmit={submit}>
          <div>
            <p className="eyebrow">欢迎回来</p>
            <h2 id="login-title">登录影策通</h2>
            <p className="muted">选择当前身份进入对应工作台</p>
          </div>
          <div className="segmented" aria-label="选择身份">
            {(['student', 'teacher'] as const).map((value) => (
              <button key={value} type="button" aria-pressed={role === value} onClick={() => setRole(value)}>
                {value === 'student' ? '学生' : '教师'}
              </button>
            ))}
          </div>
          <label>账号<input value={account} onChange={(event) => setAccount(event.target.value)} autoComplete="username" /></label>
          <label>密码
            <span className="password-field">
              <input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
              <button type="button" className="icon-button" aria-label={showPassword ? '隐藏密码' : '显示密码'} onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff /> : <Eye />}
              </button>
            </span>
          </label>
          <div className="form-row"><label className="check"><input type="checkbox" />记住账号</label><Link to="/forgot">找回密码</Link></div>
          {error && <p className="inline-error" role="alert">{error}</p>}
          <button className="button primary wide" type="submit" disabled={busy}>{busy && <LoaderCircle className="spin" />}登录并进入</button>
          <div className="demo-login" aria-label="演示账号快速登录">
            <button type="button" className="demo-login-btn" onClick={() => quickLogin('student')}>
              <span className="demo-login-role">学生演示</span>
              <span className="demo-login-account">student / 123</span>
            </button>
            <button type="button" className="demo-login-btn" onClick={() => quickLogin('teacher')}>
              <span className="demo-login-role">教师演示</span>
              <span className="demo-login-account">teacher / 123</span>
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
