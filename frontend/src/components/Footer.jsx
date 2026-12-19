import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight } from 'lucide-react';

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-inner">
          <div>
            <Link to="/" className="brand-link">
              <span className="brand-mark" aria-hidden="true">
                <ArrowLeftRight size={18} strokeWidth={2.4} />
              </span>
              <span>SkillBridge</span>
            </Link>
            <p className="text-sm text-muted mt-3" style={{ maxWidth: 380 }}>
              An international peer-to-peer skills exchange platform where members teach what they know, learn what they love, and collaborate on practical projects.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold mb-2">Platform</h4>
            <div className="footer-links">
              <Link to="/discover">Discover Skills</Link>
              <Link to="/register">Create Account</Link>
              <Link to="/login">Sign In</Link>
              <Link to="/help">Help & Safety Guide</Link>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold mb-2">Academic Project</h4>
            <div className="footer-links">
              <span className="text-sm text-muted">MERN Stack (React, Node, Express, MongoDB)</span>
              <span className="text-sm text-muted">SRS Baseline v1.0</span>
              <span className="text-sm text-muted">Privacy-first & RBAC Secured</span>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} SkillBridge – Skills Exchange Platform. Prepared for Final Web Development Course.</span>
          <span>Voluntary peer learning • No payment processing</span>
        </div>
      </div>
    </footer>
  );
}
