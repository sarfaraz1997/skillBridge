import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Compass,
  FolderKanban,
  Globe2,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { api } from '../api/client';
import { Avatar, StatusBadge } from '../components/ui';

export function HomePage() {
  const [featuredSkills, setFeaturedSkills] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get('/skills?limit=6&kind=teach').catch(() => ({ data: { skills: [] } })),
      api.get('/categories').catch(() => ({ data: { categories: [] } })),
    ]).then(([skillsRes, catRes]) => {
      setFeaturedSkills(skillsRes.data?.skills || []);
      setCategories(catRes.data?.categories || []);
    });
  }, []);

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="badge badge-primary mb-4">
              <Globe2 size={13} aria-hidden="true" />
              International Peer-to-Peer Learning
            </span>
            <h1 className="hero-title">
              Teach what you know.{' '}
              <span className="hero-accent">Learn what you love.</span>
            </h1>
            <p className="mt-4" style={{ fontSize: '1.08rem', maxWidth: 540 }}>
              SkillBridge connects learners around the world for voluntary, mutually beneficial skill exchanges.
              Publish your strengths, discover reciprocal partners, collaborate on real projects, and grow together.
            </p>
            <div className="flex flex-wrap gap-3 mt-6">
              <Link to="/register" className="btn btn-primary btn-lg">
                Start Exchanging Skills
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link to="/discover" className="btn btn-secondary btn-lg">
                <Compass size={18} aria-hidden="true" />
                Browse Marketplace
              </Link>
            </div>
            <div className="flex flex-wrap gap-6 mt-8 text-sm text-muted">
              <span className="flex items-center gap-2">
                <ShieldCheck size={16} color="var(--color-teal)" aria-hidden="true" />
                Verified & moderated
              </span>
              <span className="flex items-center gap-2">
                <Users size={16} color="var(--color-primary)" aria-hidden="true" />
                Privacy-first profiles
              </span>
              <span className="flex items-center gap-2">
                <Star size={16} color="var(--color-amber)" aria-hidden="true" />
                100% free peer learning
              </span>
            </div>
          </div>

          <div className="hero-preview-card" aria-label="Example reciprocal skill match">
            <div className="flex items-center justify-between mb-4">
              <span className="badge badge-teal">
                <Sparkles size={12} aria-hidden="true" />
                Reciprocal Match • 95%
              </span>
              <span className="text-xs text-muted">Live Example</span>
            </div>

            <div className="card-subtle mb-3">
              <div className="flex items-center gap-3">
                <Avatar name="Ayesha Khan" size={44} />
                <div>
                  <div className="font-bold">Ayesha Khan</div>
                  <div className="text-xs text-muted">Pakistan • Asia/Karachi</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <span className="badge badge-teal">Teaches: React.js</span>
                <span className="badge badge-primary">Wants: Figma UI/UX</span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', margin: '8px 0' }} aria-hidden="true">
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: 'var(--color-primary-soft)',
                  color: 'var(--color-primary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ArrowLeftRight size={16} />
              </span>
            </div>

            <div className="card-subtle">
              <div className="flex items-center gap-3">
                <Avatar name="Mateo Rivera" size={44} />
                <div>
                  <div className="font-bold">Mateo Rivera</div>
                  <div className="text-xs text-muted">Spain • Europe/Madrid</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                <span className="badge badge-teal">Teaches: Figma UI/UX</span>
                <span className="badge badge-primary">Wants: React.js</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="page-section">
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 620, margin: '0 auto 36px' }}>
            <h2>How SkillBridge Works</h2>
            <p className="mt-2">Three simple steps to find your ideal learning partner and start exchanging practical skills.</p>
          </div>
          <div className="grid grid-3">
            <div className="card">
              <div className="stat-icon mb-4" style={{ background: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}>
                <BookOpen size={22} aria-hidden="true" />
              </div>
              <h3>1. List Skills & Goals</h3>
              <p className="text-sm mt-2">
                Share the skills you can teach with proficiency levels, and add the topics you want to learn next.
              </p>
            </div>
            <div className="card">
              <div className="stat-icon mb-4" style={{ background: 'var(--color-teal-soft)', color: 'var(--color-teal)' }}>
                <Sparkles size={22} aria-hidden="true" />
              </div>
              <h3>2. Match & Request</h3>
              <p className="text-sm mt-2">
                Explore the searchable marketplace or get deterministic reciprocal match suggestions with clear reasons.
              </p>
            </div>
            <div className="card">
              <div className="stat-icon mb-4" style={{ background: 'var(--color-amber-soft)', color: 'var(--color-amber)' }}>
                <FolderKanban size={22} aria-hidden="true" />
              </div>
              <h3>3. Learn, Build & Review</h3>
              <p className="text-sm mt-2">
                Message securely once accepted, collaborate on shared projects, mark exchanges complete, and leave reviews.
              </p>
            </div>
          </div>

          {/* Categories */}
          {categories.length > 0 && (
            <div className="mt-8" style={{ paddingTop: 24 }}>
              <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
                <h2>Explore Skill Categories</h2>
                <Link to="/discover" className="text-sm font-semibold">
                  View all listings →
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <Link
                    key={cat._id}
                    to={`/discover?category=${cat._id}`}
                    className="btn btn-secondary btn-sm"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Featured Public Listings */}
          {featuredSkills.length > 0 && (
            <div className="mt-8" style={{ paddingTop: 24 }}>
              <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
                <div>
                  <h2>Featured Skill Offers</h2>
                  <p className="text-sm text-muted">Active listings shared by registered SkillBridge members.</p>
                </div>
                <Link to="/discover" className="btn btn-secondary btn-sm">
                  Discover more
                </Link>
              </div>
              <div className="grid grid-3">
                {featuredSkills.map((skill) => (
                  <div key={skill._id} className="card card-hover flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="badge badge-slate">{skill.categoryId?.name || 'General'}</span>
                        <StatusBadge status={skill.level} />
                      </div>
                      <h3>{skill.title}</h3>
                      <p className="text-sm mt-2" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {skill.description || 'Open to arranging a collaborative skill exchange session.'}
                      </p>
                    </div>
                    <div className="flex items-center justify-between mt-4" style={{ paddingTop: 14, borderTop: '1px solid var(--color-border)' }}>
                      <div className="flex items-center gap-2">
                        <Avatar name={skill.owner?.name} src={skill.owner?.avatarUrl} size={28} />
                        <span className="text-sm font-medium">{skill.owner?.name}</span>
                      </div>
                      <Link to={`/discover?q=${encodeURIComponent(skill.title)}`} className="text-xs font-semibold">
                        View →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
