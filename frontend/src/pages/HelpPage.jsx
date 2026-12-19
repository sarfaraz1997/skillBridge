import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  BookOpen,
  Compass,
  Flag,
  MessageSquare,
  ShieldCheck,
  Star,
  UserCheck,
} from 'lucide-react';

// SRS Section 2.9: Concise user documentation for common tasks
const GUIDES = [
  {
    icon: UserCheck,
    title: 'How to register and secure your account',
    steps: [
      'Click Register in the navigation bar and provide your full name, valid email address, and a strong password (8+ chars, uppercase, lowercase, number).',
      'Your email is never published publicly by default. Review your privacy toggles anytime under Profile & Privacy.',
      'Use Forgot Password on the login page to securely reset your credentials if needed.',
    ],
  },
  {
    icon: BookOpen,
    title: 'How to create a profile and add skills',
    steps: [
      'Open Profile & Privacy to add a biography, country, time zone, and an optional JPEG/PNG/WebP profile image (up to 2 MB).',
      'Go to My Skills to publish Teach Offers (what you can teach) and Learning Goals (what you want to learn).',
      'Toggle any listing between Active and Inactive anytime without deleting your record.',
    ],
  },
  {
    icon: Compass,
    title: 'How to search for a learning partner',
    steps: [
      'Visit Discover to search by skill title or keyword, and filter by category, proficiency level, or public country.',
      'Switch to the Suggested Matches tab to see deterministic recommendations based on overlapping learning goals and reciprocal offers.',
    ],
  },
  {
    icon: ArrowLeftRight,
    title: 'How to send and respond to an exchange request',
    steps: [
      'On any active skill offer, click Request Exchange, optionally pick one of your own teachable skills to trade, and write a brief introduction.',
      'Track outgoing and incoming requests on the Requests page. Recipients can Accept or Decline; requesters can Cancel pending requests.',
    ],
  },
  {
    icon: MessageSquare,
    title: 'How to communicate and arrange a session',
    steps: [
      'Once an exchange request is accepted, a private conversation is created automatically under Messages.',
      'Only the two participants can read or send messages in that thread. Use it to agree on schedules and learning goals.',
    ],
  },
  {
    icon: Star,
    title: 'How to complete an exchange and leave feedback',
    steps: [
      'After finishing your learning sessions, either participant may mark the exchange as Completed from the Requests page.',
      'Eligible participants can leave one rating (1–5 stars) and optional written feedback per completed exchange.',
      'If there is a disagreement about completion, use Flag for Review instead of marking it complete.',
    ],
  },
  {
    icon: Flag,
    title: 'How to report a safety or conduct concern',
    steps: [
      'Click the Report icon on any skill listing, member profile, message, or project to submit a confidential report.',
      'Your identity is kept private from the reported user by default. Platform administrators review all reports and record audit logs.',
    ],
  },
];

export function HelpPage() {
  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1>Help & Safety Guide</h1>
          <p className="page-header-subtitle">
            Concise instructions for getting the most out of SkillBridge safely and respectfully.
          </p>
        </div>
        <Link to="/discover" className="btn btn-primary">Explore Marketplace</Link>
      </div>

      <div className="grid grid-2">
        {GUIDES.map(({ icon: Icon, title, steps }) => (
          <div key={title} className="card">
            <div className="flex items-center gap-3 mb-3">
              <div className="stat-icon" style={{ background: 'var(--color-primary-soft)', color: 'var(--color-primary)', width: 38, height: 38 }}>
                <Icon size={18} aria-hidden="true" />
              </div>
              <h3>{title}</h3>
            </div>
            <ol style={{ margin: 0, paddingLeft: 20, color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {steps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          </div>
        ))}
      </div>

      <div className="alert alert-success mt-8">
        <ShieldCheck size={20} style={{ flexShrink: 0 }} aria-hidden="true" />
        <div>
          <strong>Community Reminder:</strong> SkillBridge facilitates voluntary peer-to-peer learning exchanges.
          Never share passwords, financial details, or sensitive personal information. Claimed skill levels are self-reported.
        </div>
      </div>
    </div>
  );
}
