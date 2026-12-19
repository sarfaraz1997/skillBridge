import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeftRight, CheckCircle2, Info, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api/client';

function extractFieldErrors(details) {
  if (!Array.isArray(details)) return {};
  const map = {};
  for (const item of details) {
    if (item.field) map[item.field] = item.message;
  }
  return map;
}

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const from = location.state?.from || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.name.split(' ')[0]}!`, 'success');
      navigate(user.role === 'admin' && from === '/dashboard' ? '/admin' : from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div className="brand-mark" style={{ width: 44, height: 44, margin: '0 auto 12px' }} aria-hidden="true">
            <ArrowLeftRight size={22} />
          </div>
          <h1>Sign in to SkillBridge</h1>
          <p className="text-sm text-muted mt-1">Continue your learning exchanges and collaborations.</p>
        </div>

        {error && (
          <div className="alert alert-error mb-4" role="alert">
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="login-email" className="form-label">Email address</label>
            <input
              id="login-email"
              type="email"
              className="form-input"
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <div className="flex justify-between items-center">
              <label htmlFor="login-password" className="form-label">Password</label>
              <Link to="/forgot-password" className="text-xs font-medium">Forgot password?</Link>
            </div>
            <input
              id="login-password"
              type="password"
              className="form-input"
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="alert alert-info mt-6" style={{ fontSize: 12 }}>
          <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          <div>
            <strong>Academic Demo Accounts:</strong>
            <div className="mt-1">Member: <code>ayesha@skillbridge.demo</code> / <code>SkillBridge123!</code></div>
            <div>Admin: <code>admin@skillbridge.demo</code> / <code>AdminBridge123!</code></div>
          </div>
        </div>

        <p className="text-sm text-center text-muted mt-6" style={{ textAlign: 'center' }}>
          New to SkillBridge? <Link to="/register" className="font-semibold">Create an account</Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneralError('');
    const nextErrors = {};
    if (name.trim().length < 2) nextErrors.name = 'Full name must be at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Please enter a valid email address.';
    if (password.length < 8) nextErrors.password = 'Password must be at least 8 characters.';
    else if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      nextErrors.password = 'Include uppercase, lowercase, and at least one number.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setLoading(true);
    try {
      const result = await register(name.trim(), email.trim(), password);
      showToast('Account created! Welcome to SkillBridge.', 'success');
      if (result.verificationTokenPreview) {
        showToast('Dev note: You can verify your email from your Profile settings.', 'info', 6000);
      }
      navigate('/my-skills', { replace: true });
    } catch (err) {
      setFieldErrors(extractFieldErrors(err.details));
      setGeneralError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div className="brand-mark" style={{ width: 44, height: 44, margin: '0 auto 12px' }} aria-hidden="true">
            <User size={22} />
          </div>
          <h1>Create your account</h1>
          <p className="text-sm text-muted mt-1">Join SkillBridge to teach skills and discover learning partners.</p>
        </div>

        {generalError && (
          <div className="alert alert-error mb-4" role="alert">
            <span>{generalError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="reg-name" className="form-label">
              Full name <span className="form-required">*</span>
            </label>
            <input
              id="reg-name"
              type="text"
              className={`form-input ${fieldErrors.name ? 'invalid' : ''}`}
              placeholder="e.g., Samira Patel"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              required
            />
            {fieldErrors.name && <span className="form-error">{fieldErrors.name}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="reg-email" className="form-label">
              Email address <span className="form-required">*</span>
            </label>
            <input
              id="reg-email"
              type="email"
              className={`form-input ${fieldErrors.email ? 'invalid' : ''}`}
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <span className="form-hint">Your email is kept private by default and never shown publicly.</span>
            {fieldErrors.email && <span className="form-error">{fieldErrors.email}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="reg-password" className="form-label">
              Password <span className="form-required">*</span>
            </label>
            <input
              id="reg-password"
              type="password"
              className={`form-input ${fieldErrors.password ? 'invalid' : ''}`}
              placeholder="Create a strong password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <span className="form-hint">Minimum 8 characters with uppercase, lowercase, and a number.</span>
            {fieldErrors.password && <span className="form-error">{fieldErrors.password}</span>}
          </div>

          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="text-sm text-muted mt-6" style={{ textAlign: 'center' }}>
          Already have an account? <Link to="/login" className="font-semibold">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [previewToken, setPreviewToken] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setMessage(res.message);
      if (res.data?.resetTokenPreview) setPreviewToken(res.data.resetTokenPreview);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div className="brand-mark" style={{ width: 44, height: 44, margin: '0 auto 12px' }} aria-hidden="true">
            <Mail size={22} />
          </div>
          <h1>Reset your password</h1>
          <p className="text-sm text-muted mt-1">Enter your email address to receive a password reset link.</p>
        </div>

        {message ? (
          <div>
            <div className="alert alert-success mb-4">
              <CheckCircle2 size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
              <span>{message}</span>
            </div>
            {previewToken && (
              <div className="alert alert-info mb-4">
                <div className="text-xs">
                  <strong>Development Mode Reset Link:</strong>
                  <div className="mt-1">
                    <Link to={`/reset-password?token=${previewToken}`}>
                      Click here to open password reset form →
                    </Link>
                  </div>
                </div>
              </div>
            )}
            <Link to="/login" className="btn btn-secondary btn-block">Back to Sign in</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="forgot-email" className="form-label">Email address</label>
              <input
                id="forgot-email"
                type="email"
                className="form-input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading ? 'Sending...' : 'Send reset link'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      showToast('Password updated! Please sign in with your new password.', 'success');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div className="brand-mark" style={{ width: 44, height: 44, margin: '0 auto 12px' }} aria-hidden="true">
            <Lock size={22} />
          </div>
          <h1>Choose a new password</h1>
          <p className="text-sm text-muted mt-1">All previous active sessions will be invalidated.</p>
        </div>

        {error && <div className="alert alert-error mb-4" role="alert">{error}</div>}

        <form onSubmit={handleSubmit}>
          {!searchParams.get('token') && (
            <div className="form-group">
              <label htmlFor="reset-token" className="form-label">Reset token</label>
              <input
                id="reset-token"
                className="form-input"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
              />
            </div>
          )}
          <div className="form-group">
            <label htmlFor="reset-password" className="form-label">New password</label>
            <input
              id="reset-password"
              type="password"
              className="form-input"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <span className="form-hint">Include uppercase, lowercase, and at least one number.</span>
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Updating...' : 'Update password'}
          </button>
        </form>
      </div>
    </div>
  );
}
