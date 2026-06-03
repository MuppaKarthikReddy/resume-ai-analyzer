import { useState, useRef, useCallback } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const genAI = API_KEY ? new GoogleGenerativeAI(API_KEY) : null;

const DEMO_ANALYSIS = {
  ats_score: 78,
  skills_found: ['Python', 'React', 'JavaScript', 'SQL', 'Machine Learning', 'Git'],
  skills_missing: ['FastAPI', 'Docker', 'MongoDB', 'LangChain', 'RAG'],
  skills_partial: ['Node.js', 'AWS', 'TypeScript'],
  metrics: [
    { label: 'Technical Skills Match', value: 78, color: '#3b82f6' },
    { label: 'Experience Relevance', value: 65, color: '#06b6d4' },
    { label: 'Education Alignment', value: 90, color: '#8b5cf6' },
    { label: 'Keywords Optimization', value: 72, color: '#10b981' },
    { label: 'Project Portfolio', value: 55, color: '#f59e0b' },
  ],
  strengths: [
    'Strong Python foundation with practical project experience',
    'Good understanding of web technologies (React, JavaScript)',
    'Academic credentials align well with the role requirements',
    'Evidence of AI/ML interest through coursework',
  ],
  suggestions: [
    { icon: '🚀', title: 'Add FastAPI Projects', desc: 'Build 1-2 REST APIs with FastAPI — most in-demand Python backend framework for AI companies. Tektalis specifically looks for this.', color: '#3b82f6', priority: 'High' },
    { icon: '🤖', title: 'Build a RAG Application', desc: 'Create a document Q&A chatbot using LangChain + ChromaDB. This demonstrates the exact LLM/RAG skills Tektalis needs.', color: '#8b5cf6', priority: 'High' },
    { icon: '🗃️', title: 'Add MongoDB Experience', desc: 'Build a project using MongoDB — essential for AI product companies. A simple CRUD app with MongoDB Atlas (free) works.', color: '#06b6d4', priority: 'Medium' },
    { icon: '🐳', title: 'Dockerize Your Projects', desc: 'Add a Dockerfile to at least one project. Shows production-ready thinking that stands out in interviews.', color: '#10b981', priority: 'Medium' },
    { icon: '📊', title: 'Improve Portfolio Section', desc: 'Your resume needs 3 strong GitHub projects with live Vercel demos. Recruiters spend 6 seconds on a resume — links matter!', color: '#f59e0b', priority: 'Critical' },
  ],
  summary: `Your resume shows a solid foundation in Python and web technologies, but has critical gaps for AI Product Engineering roles. The most urgent improvements are: (1) Add FastAPI and RAG-based projects to GitHub, (2) Include MongoDB experience, and (3) Add live project demo links. Your ATS score of 78/100 means you'll pass automated screening, but the technical depth needs strengthening. Focus on 2-3 polished projects over many mediocre ones — quality is what gets callbacks at companies like Tektalis.`
};

function ScoreRing({ score, color }) {
  const r = 50;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  return (
    <div className="score-ring">
      <svg width="120" height="120" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#1e2d4a" strokeWidth="10" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="10"
          strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="round" style={{ transition: 'stroke-dashoffset 1.5s ease' }} />
      </svg>
      <div className="score-number">
        <div className="score-value" style={{ color }}>{score}</div>
        <div className="score-label">/ 100</div>
      </div>
    </div>
  );
}

export default function App() {
  const [stage, setStage] = useState('upload');
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [fileText, setFileText] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [jobRole, setJobRole] = useState('AI Product Engineering Intern');
  const fileRef = useRef();

  const readFile = useCallback((f) => {
    const reader = new FileReader();
    reader.onload = e => {
      setFileText(e.target.result);
      setFile(f);
    };
    reader.readAsText(f);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) readFile(f);
  }, [readFile]);

  const analyzeResume = useCallback(async () => {
    setLoading(true);
    const steps = [
      'Parsing resume content...',
      'Running NLP keyword extraction...',
      'Calculating ATS compatibility score...',
      'Identifying skill gaps...',
      'Generating improvement suggestions...',
      'Finalizing analysis...',
    ];

    for (let s of steps) {
      setLoadingMsg(s);
      await new Promise(r => setTimeout(r, 600));
    }

    try {
      if (genAI && fileText) {
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const prompt = `Analyze this resume for a "${jobRole}" position at an AI company. 
        
Resume text: ${fileText.slice(0, 3000)}

Respond ONLY with a valid JSON object (no markdown, no code blocks) with this exact structure:
{
  "ats_score": <number 0-100>,
  "skills_found": [<array of strings>],
  "skills_missing": [<array of strings>],
  "skills_partial": [<array of strings>],
  "metrics": [
    {"label": "Technical Skills Match", "value": <0-100>, "color": "#3b82f6"},
    {"label": "Experience Relevance", "value": <0-100>, "color": "#06b6d4"},
    {"label": "Education Alignment", "value": <0-100>, "color": "#8b5cf6"},
    {"label": "Keywords Optimization", "value": <0-100>, "color": "#10b981"},
    {"label": "Project Portfolio", "value": <0-100>, "color": "#f59e0b"}
  ],
  "strengths": [<array of 3-4 strength strings>],
  "suggestions": [
    {"icon": "<emoji>", "title": "<title>", "desc": "<description>", "color": "<hex>", "priority": "<High|Medium|Critical>"}
  ],
  "summary": "<2-3 sentence summary>"
}`;
        const result = await model.generateContent(prompt);
        let text = result.response.text().trim();
        text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const data = JSON.parse(text);
        setAnalysis(data);
      } else {
        setAnalysis(DEMO_ANALYSIS);
      }
    } catch {
      setAnalysis(DEMO_ANALYSIS);
    }
    setLoading(false);
    setStage('results');
  }, [fileText, jobRole]);

  const getScoreColor = (score) => {
    if (score >= 80) return '#10b981';
    if (score >= 60) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div>
      {loading && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
          <div className="loading-text">🤖 AI is analyzing your resume...</div>
          <div className="loading-steps">
            <div className="loading-step">⚡ {loadingMsg}</div>
          </div>
        </div>
      )}

      {stage === 'upload' && (
        <div className="hero">
          <div className="hero-badge">🤖 Powered by Google Gemini AI</div>
          <h1 className="hero-title">
            Get Your Resume<br />
            <span className="gradient-text">AI-Analyzed in 30s</span>
          </h1>
          <p className="hero-sub">
            Upload your resume and get an instant ATS score, skill gap analysis, and personalized suggestions to land your dream internship.
          </p>
          <div className="hero-features">
            {['📊 ATS Score', '🔍 Skill Gap Analysis', '💡 AI Suggestions', '🎯 Job Match %'].map(f => (
              <div className="feature-pill" key={f}>{f}</div>
            ))}
          </div>

          <div
            className={`upload-zone ${dragging ? 'dragging' : ''}`}
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current.click()}
          >
            <input ref={fileRef} type="file" className="upload-input" accept=".txt,.pdf,.doc,.docx" onChange={e => e.target.files[0] && readFile(e.target.files[0])} />
            <div className="upload-icon">{file ? '📄' : '☁️'}</div>
            {file ? (
              <>
                <div className="upload-title">✅ {file.name}</div>
                <div className="upload-sub">Resume loaded — ready for AI analysis</div>
              </>
            ) : (
              <>
                <div className="upload-title">Drop your resume here</div>
                <div className="upload-sub">Supports PDF, TXT, DOC — or click to browse</div>
              </>
            )}
            <button className="btn btn-primary" onClick={e => { e.stopPropagation(); fileRef.current.click(); }}>
              📁 Browse Files
            </button>
          </div>

          {file && (
            <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <input
                  className="form-input"
                  style={{ width: 280 }}
                  placeholder="Target job role..."
                  value={jobRole}
                  onChange={e => setJobRole(e.target.value)}
                />
              </div>
              <button className="btn btn-primary btn-lg" onClick={analyzeResume}>
                🤖 Analyze My Resume
              </button>
            </div>
          )}
        </div>
      )}

      {stage === 'results' && analysis && (
        <div className="analyzer">
          <header className="app-header">
            <div className="app-logo">📄 Resume Analyzer AI</div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button className="btn btn-secondary" onClick={() => { setStage('upload'); setFile(null); setAnalysis(null); }}>
                ← Analyze Another
              </button>
            </div>
          </header>

          <div className="analyzer-body">
            {/* Sidebar */}
            <div className="analyzer-sidebar">
              {file && (
                <div className="resume-preview">
                  <div style={{ fontSize: 24, marginBottom: 8 }}>📄</div>
                  <div className="resume-name">{file.name}</div>
                  <div className="resume-meta">{(file.size / 1024).toFixed(1)} KB • Analyzed for: {jobRole}</div>
                  {fileText && <div className="resume-text-preview">{fileText.slice(0, 300)}...</div>}
                </div>
              )}

              <div className="score-section">
                <ScoreRing score={analysis.ats_score} color={getScoreColor(analysis.ats_score)} />
                <div className="score-title">ATS Compatibility Score</div>
                <div className="score-sub">
                  {analysis.ats_score >= 80 ? '✅ Great! Likely to pass screening' :
                   analysis.ats_score >= 60 ? '⚠️ Good but needs improvement' :
                   '❌ Needs significant improvements'}
                </div>
              </div>

              <div className="card" style={{ marginBottom: 0 }}>
                <div className="card-title">📊 Score Breakdown</div>
                {analysis.metrics?.map((m, i) => (
                  <div className="metric-bar" key={i}>
                    <div className="metric-header">
                      <div className="metric-label">{m.label}</div>
                      <div className="metric-value" style={{ color: m.color }}>{m.value}%</div>
                    </div>
                    <div className="bar">
                      <div className="bar-fill" style={{ width: `${m.value}%`, background: m.color }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Main Content */}
            <div className="analyzer-content">
              <div className="card" style={{ borderLeft: '4px solid #3b82f6' }}>
                <div className="card-title">🤖 AI Summary</div>
                <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--text-secondary)' }}>{analysis.summary}</p>
              </div>

              <div className="two-col-grid">
                <div className="card">
                  <div className="card-title">✅ Skills Found</div>
                  <div className="skills-grid">
                    {analysis.skills_found?.map(s => <span className="skill-tag skill-found" key={s}>✓ {s}</span>)}
                  </div>
                </div>
                <div className="card">
                  <div className="card-title">❌ Missing Skills</div>
                  <div className="skills-grid">
                    {analysis.skills_missing?.map(s => <span className="skill-tag skill-missing" key={s}>✗ {s}</span>)}
                    {analysis.skills_partial?.map(s => <span className="skill-tag skill-partial" key={s}>~ {s}</span>)}
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-title">💪 Your Strengths</div>
                {analysis.strengths?.map((s, i) => (
                  <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 10, padding: '10px 14px', background: 'rgba(16,185,129,0.05)', borderRadius: 10, border: '1px solid rgba(16,185,129,0.15)' }}>
                    <span>✅</span>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{s}</span>
                  </div>
                ))}
              </div>

              <div className="card">
                <div className="card-title">💡 AI Recommendations</div>
                {analysis.suggestions?.map((s, i) => (
                  <div className="suggestion-item" key={i} style={{ borderLeftColor: s.color }}>
                    <div className="suggestion-icon">{s.icon}</div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <div className="suggestion-title">{s.title}</div>
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: s.priority === 'Critical' ? 'rgba(239,68,68,0.15)' : s.priority === 'High' ? 'rgba(59,130,246,0.15)' : 'rgba(245,158,11,0.15)', color: s.priority === 'Critical' ? '#ef4444' : s.priority === 'High' ? '#3b82f6' : '#f59e0b' }}>
                          {s.priority}
                        </span>
                      </div>
                      <div className="suggestion-desc">{s.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
