import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Play,
  Terminal,
  Code,
  Workflow,
  ShieldAlert,
  GitCompare,
  Compass,
  TrendingUp,
  Check,
  AlertTriangle,
  Sun,
  Moon,
  ChevronRight,
  Hexagon
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function LandingPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'code' | 'debug' | 'optimize'
  const [displayedTab, setDisplayedTab] = useState('chat');
  const { theme, toggleTheme } = useTheme();

  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  const switchTab = (tab) => {
    if (tab === activeTab) return;
    
    // GSAP Tab Exit Animation
    gsap.to('.tab-content-panel', {
      opacity: 0,
      scale: 0.96,
      y: -10,
      duration: 0.2,
      onComplete: () => {
        setDisplayedTab(tab);
        setActiveTab(tab);
        // GSAP Tab Entrance Animation
        gsap.fromTo('.tab-content-panel', 
          { opacity: 0, scale: 0.96, y: 15 },
          { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: 'back.out(1.1)' }
        );
      }
    });
  };

  // Node Canvas Background Animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let width = canvas.width = canvas.parentElement.clientWidth;
    let height = canvas.height = canvas.parentElement.clientHeight;

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.parentElement.clientWidth;
      height = canvas.height = canvas.parentElement.clientHeight;
    };
    window.addEventListener('resize', handleResize);

    // Node particles representing production units/buffer status
    const nodes = [];
    const nodeCount = 38;
    const speedMultiplier = 0.6;
    
    const colors = theme === 'dark' 
      ? ['#38bdf8', '#06b6d4', '#60a5fa', '#1e293b'] 
      : ['#0284c7', '#0891b2', '#2563eb', '#cbd5e1'];

    for (let i = 0; i < nodeCount; i++) {
      nodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * speedMultiplier,
        vy: (Math.random() - 0.5) * speedMultiplier,
        radius: Math.random() * 4.5 + 1.5,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }

    let mouse = { x: null, y: null };
    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };
    const handleMouseLeave = () => {
      mouse.x = null;
      mouse.y = null;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      // Render connection paths (simulation channels)
      ctx.lineWidth = 0.65;
      for (let i = 0; i < nodeCount; i++) {
        for (let j = i + 1; j < nodeCount; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 130) {
            const opacity = (1 - dist / 130) * (theme === 'dark' ? 0.14 : 0.18);
            ctx.strokeStyle = theme === 'dark'
              ? `rgba(56, 189, 248, ${opacity})`
              : `rgba(2, 132, 199, ${opacity})`;
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }

      // Render nodes
      for (let i = 0; i < nodeCount; i++) {
        const node = nodes[i];
        node.x += node.vx;
        node.y += node.vy;

        // Bounce borders
        if (node.x < 0 || node.x > width) node.vx *= -1;
        if (node.y < 0 || node.y > height) node.vy *= -1;

        // Mouse interactive response
        if (mouse.x !== null && mouse.y !== null) {
          const dx = node.x - mouse.x;
          const dy = node.y - mouse.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 100) {
            const force = (100 - dist) / 100;
            node.x += (dx / dist) * force * 1.8;
            node.y += (dy / dist) * force * 1.8;
          }
        }

        ctx.fillStyle = node.color;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      cancelAnimationFrame(animationFrameId);
    };
  }, [theme]);

  // GSAP Entrance and Scroll Trigger animations
  useEffect(() => {
    const ctx = gsap.context(() => {
      // 1. Entrance timeline
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo('.sticky-header', 
        { y: -60, opacity: 0 }, 
        { y: 0, opacity: 1, duration: 0.8 }
      );
      
      tl.fromTo('.hero-badge', 
        { y: 25, opacity: 0 }, 
        { y: 0, opacity: 1, duration: 0.6 },
        '-=0.45'
      );
      
      tl.fromTo('.hero-title', 
        { y: 35, opacity: 0 }, 
        { y: 0, opacity: 1, duration: 0.8 },
        '-=0.5'
      );
      
      tl.fromTo('.hero-desc', 
        { y: 25, opacity: 0 }, 
        { y: 0, opacity: 1, duration: 0.8 },
        '-=0.6'
      );
      
      tl.fromTo('.hero-ctas', 
        { y: 20, opacity: 0 }, 
        { y: 0, opacity: 1, duration: 0.6 },
        '-=0.6'
      );
      
      tl.fromTo('.hero-mockup', 
        { y: 45, scale: 0.96, opacity: 0 }, 
        { y: 0, scale: 1, opacity: 1, duration: 0.95, ease: 'back.out(1.15)' },
        '-=0.7'
      );

      // 2. Micro-floating animation for Hero terminal mockup
      gsap.fromTo('.hero-mockup',
        { y: 0 },
        {
          y: -12,
          duration: 3.2,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: 1
        }
      );

      // 3. Scroll Trigger Reveals
      const revealItems = [
        { trigger: '#problem', elements: '.reveal-problem' },
        { trigger: '#solution', elements: '.reveal-solution' },
        { trigger: '#features', elements: '.reveal-features' },
        { trigger: '#architecture', elements: '.reveal-architecture' },
        { trigger: '#vision', elements: '.reveal-vision' },
        { trigger: '.cta-card-trigger', elements: '.reveal-cta-card' }
      ];

      revealItems.forEach(({ trigger, elements }) => {
        gsap.fromTo(elements,
          { y: 45, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.95,
            ease: 'power2.out',
            stagger: 0.18,
            scrollTrigger: {
              trigger: trigger,
              start: 'top 82%',
              toggleActions: 'play none none none'
            }
          }
        );
      });

    }, containerRef);

    return () => {
      ctx.revert();
      ScrollTrigger.getAll().forEach(t => t.kill());
    };
  }, []);

  const handleSmoothScroll = (e, id) => {
    e.preventDefault();
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div ref={containerRef} className="min-h-screen bg-white text-gray-900 dark:bg-[#0b0c10] dark:text-gray-100 transition-colors duration-300 grid-pattern dark:dark-grid-pattern overflow-x-hidden selection:bg-sky-500/20">

      {/* ─── STICKY HEADER ─────────────────────────────────────────────────── */}
      <header className="sticky-header opacity-0 sticky top-0 z-50 w-full border-b border-gray-100 dark:border-[#1f2937]/50 bg-white/80 dark:bg-[#0b0c10]/80 backdrop-blur-md transition-colors">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-sky-50 border border-sky-200 dark:bg-transparent dark:border-sky-500/30 p-1.5 rounded-lg flex items-center justify-center">
              <Hexagon size={18} className="text-sky-500 fill-sky-500/20 animate-spin-slow" />
            </div>
            <span className="font-black tracking-wider text-sm lg:text-base bg-gradient-to-r from-sky-600 via-blue-500 to-cyan-500 dark:from-sky-400 dark:via-blue-400 dark:to-cyan-400 bg-clip-text text-transparent">AI HARNESS</span>
          </div>

          {/* Nav links */}
          <nav className="hidden md:flex items-center gap-8 text-xs font-semibold tracking-wide uppercase text-gray-500 dark:text-gray-400">
            <a href="#problem" onClick={(e) => handleSmoothScroll(e, 'problem')} className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors cursor-pointer">The Problem</a>
            <a href="#solution" onClick={(e) => handleSmoothScroll(e, 'solution')} className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors cursor-pointer">Introducing</a>
            <a href="#features" onClick={(e) => handleSmoothScroll(e, 'features')} className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors cursor-pointer">Features</a>
            <a href="#architecture" onClick={(e) => handleSmoothScroll(e, 'architecture')} className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors cursor-pointer">Agents</a>
            <a href="#vision" onClick={(e) => handleSmoothScroll(e, 'vision')} className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors cursor-pointer">Roadmap</a>
          </nav>

          {/* Header Action CTAs */}
          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-[#13151a] text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-all duration-300 hover:rotate-12 active:scale-95 cursor-pointer"
              title="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              onClick={() => navigate('/auth')}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider bg-sky-600 text-white rounded-xl hover:bg-sky-700 hover:scale-[1.03] active:scale-[0.97] transition-all duration-200 shadow-lg shadow-sky-600/15 cursor-pointer"
            >
              Launch Copilot <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* ─── HERO SECTION ──────────────────────────────────────────────────── */}
      <section className="relative pt-16 pb-20 lg:pt-28 lg:pb-32 max-w-7xl mx-auto px-6">
        {/* Connection canvas background */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <canvas ref={canvasRef} className="w-full h-full opacity-60 dark:opacity-30" />
        </div>

        {/* Glow nodes */}
        <div className="absolute top-10 right-10 w-[400px] h-[400px] bg-sky-500/10 rounded-full blur-3xl pointer-events-none dark:bg-sky-600/5"></div>
        <div className="absolute top-40 left-10 w-[300px] h-[300px] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none dark:bg-cyan-500/5"></div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="hero-badge opacity-0 flex flex-wrap gap-2 items-center text-xs font-semibold tracking-widest uppercase text-sky-600 dark:text-sky-400">
              <span>Spring 2026 Product Concept</span>
              <span className="text-gray-300 dark:text-gray-700">•</span>
              <span>Manufacturing AI Copilot</span>
            </div>

            <h1 className="hero-title opacity-0 text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08] text-gray-900 dark:text-white">
              Cursor is to VS Code as <br />
              <span className="bg-gradient-to-r from-sky-600 via-blue-500 to-cyan-500 dark:from-sky-400 dark:via-blue-400 dark:to-cyan-400 bg-clip-text text-transparent">
                AI Harness
              </span> is to Plant Simulation
            </h1>

            <p className="hero-desc opacity-0 text-base sm:text-lg text-gray-600 dark:text-gray-300 leading-relaxed max-w-2xl">
              The intelligent copilot for Siemens Plant Simulation. Talk to your model, generate SimTalk, debug complex event deadlocks, and optimize production lines through conversation.
            </p>

            <div className="hero-ctas opacity-0 flex flex-col sm:flex-row gap-4 pt-4">
              <button
                onClick={() => navigate('/auth')}
                className="flex items-center justify-center gap-2 px-6 py-4 bg-sky-600 text-white font-bold rounded-2xl hover:bg-sky-700 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-sky-600/20 cursor-pointer"
              >
                Launch Developer Preview <Play size={16} fill="currentColor" />
              </button>
              <a
                href="#problem"
                onClick={(e) => handleSmoothScroll(e, 'problem')}
                className="flex items-center justify-center gap-2 px-6 py-4 bg-white border border-gray-200 text-gray-700 font-bold rounded-2xl hover:border-gray-300 dark:bg-[#13151a] dark:border-[#1f2937] dark:text-gray-300 dark:hover:border-[#374151] hover:scale-[1.02] active:scale-[0.98] transition-all shadow-sm cursor-pointer"
              >
                Explore Concept Magazine <ChevronRight size={16} />
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 relative hero-mockup opacity-0">
            {/* Visual Glassmorphism Terminal Mockup */}
            <div className="w-full rounded-2xl border border-gray-200 bg-white/70 shadow-2xl dark:border-[#1f2937] dark:bg-[#13151a]/80 backdrop-blur p-4 hover:scale-[1.02] hover:shadow-sky-500/10 dark:hover:shadow-sky-400/5 hover:border-sky-500/30 transition-all duration-500">
              <div className="flex items-center justify-between border-b border-gray-100 dark:border-[#1f2937] pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-red-500/80"></span>
                  <span className="w-3 h-3 rounded-full bg-yellow-500/80"></span>
                  <span className="w-3 h-3 rounded-full bg-green-500/80"></span>
                </div>
                <span className="text-[10px] uppercase font-mono tracking-widest text-gray-400 dark:text-gray-505 font-bold">AI Harness Session</span>
              </div>
              <div className="space-y-4 font-mono text-xs">
                <div className="flex gap-2">
                  <span className="text-sky-600 dark:text-sky-400">EN:</span>
                  <span className="text-gray-700 dark:text-gray-300">Build a 5-station assembly line with Weibull failures...</span>
                </div>
                <div className="border-l-2 border-sky-500/40 pl-3 py-1 space-y-2 text-gray-500 dark:text-gray-400">
                  <p className="flex items-center gap-1.5"><Check size={10} className="text-green-500" /> Building 5 stations...</p>
                  <p className="flex items-center gap-1.5"><Check size={10} className="text-green-500" /> Declaring failure values...</p>
                  <p className="flex items-center gap-1.5"><Check size={10} className="text-green-500" /> Running 10 simulation sweeps...</p>
                </div>
                <div className="flex gap-2 bg-sky-50 dark:bg-sky-950/20 p-3 rounded-xl border border-sky-100 dark:border-sky-900/20">
                  <span className="text-cyan-600 dark:text-cyan-400 font-bold">AI:</span>
                  <span className="text-gray-800 dark:text-gray-300 text-[11px] leading-relaxed">
                    Model constructed. 847 parts/day. Station_3 is the primary bottleneck at 91.4% utilization. WIP limit at Buffer_3 has been reached.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── THE PROBLEM SECTION ───────────────────────────────────────────── */}
      <section id="problem" className="py-20 border-t border-gray-100 dark:border-[#1f2937]/50 bg-gray-50/30 dark:bg-[#0d0f14]/30 transition-colors">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-3xl mb-16 reveal-problem opacity-0">
            <h2 className="text-xs font-bold uppercase tracking-widest text-sky-600 dark:text-sky-400 mb-3">The Problem</h2>
            <h3 className="text-3xl sm:text-4xl font-black tracking-tight text-gray-900 dark:text-white">
              Plant Simulation Is Extremely Powerful. <br />
              It's Also Hard.
            </h3>
            <p className="mt-4 text-gray-600 dark:text-gray-300 leading-relaxed">
              Siemens Plant Simulation is the gold standard for modeling production lines. But its steep learning curve includes complex SimTalk scripting, nested object hierarchies, variable distribution configurations, and deadlock troubleshooting that can take years to master.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch reveal-problem opacity-0">
            <div className="border border-gray-200 dark:border-[#1f2937] bg-white dark:bg-[#13151a] rounded-3xl p-8 flex flex-col justify-between shadow-sm">
              <div className="space-y-4">
                <span className="inline-block px-3 py-1 rounded-full bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400 text-xs font-semibold uppercase tracking-wider">
                  Without AI Harness
                </span>
                <h4 className="text-lg font-bold text-gray-900 dark:text-white">The Bottleneck is in the Modeling Process</h4>
                <p className="text-sm text-gray-505 dark:text-gray-400 leading-relaxed">
                  Engineers spend days writing boilerplate Exit Control hooks, tracking down event sequence exceptions, configuring resource attributes, and fighting script syntax bugs instead of doing core systems engineering.
                </p>
                <div className="bg-gray-50 dark:bg-[#0b0c10] border border-gray-100 dark:border-[#1f2937] rounded-xl p-4 font-mono text-[11px] text-gray-500 dark:text-gray-400 space-y-2">
                  <p className="text-red-500">&#9888; ERROR: Entity blocked at Buffer_3 — infinite loop detected</p>
                  <p>-- 3 hours debug time tracing Operator allocation states</p>
                  <p>-- 14 objects configured manually in dialog boxes</p>
                  <p className="text-gray-400">⏱ Result: 2-3 days elapsed before the first simulation run.</p>
                </div>
              </div>
            </div>

            <div className="border border-sky-100 dark:border-sky-900/30 bg-sky-500/[0.01] dark:bg-sky-950/[0.02] rounded-3xl p-8 flex flex-col justify-between shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/5 rounded-full blur-2xl pointer-events-none"></div>
              <div className="space-y-4">
                <span className="inline-block px-3 py-1 rounded-full bg-sky-100 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400 text-xs font-semibold uppercase tracking-wider">
                  With AI Harness
                </span>
                <h4 className="text-lg font-bold text-gray-900 dark:text-white">Conversational Digital Twins</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                  Speak directly to the model. The AI agent writes SimTalk scripts, configures layouts, defines failures, and executes experiments autonomously. You stay in the design loop.
                </p>
                <div className="bg-white dark:bg-[#0f1117] border border-sky-100 dark:border-sky-900/20 rounded-xl p-4 font-mono text-[11px] text-gray-700 dark:text-gray-300 space-y-2">
                  <p className="text-sky-600 dark:text-sky-400 font-semibold">● Model built · 10 replications complete · 4.2s</p>
                  <p className="text-green-600">✓ Throughput: 847 parts/day (+20% vs baseline)</p>
                  <p className="text-green-600">✓ AGV bottleneck resolved by adjusting Buffer_3 size</p>
                  <p className="text-gray-400">⏱ Result: 10 seconds. Ready for optimal design sweep.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── INTRODUCING / THE ANALOGY SECTION ─────────────────────────────── */}
      <section id="solution" className="py-20 max-w-7xl mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-16 reveal-solution opacity-0">
          <h2 className="text-xs font-bold uppercase tracking-widest text-sky-600 dark:text-sky-400 mb-3">Introducing AI Harness</h2>
          <h3 className="text-3xl sm:text-4xl font-black tracking-tight text-gray-900 dark:text-white">
            An AI Agent that Lives Inside Siemens Plant Simulation
          </h3>
          <p className="mt-4 text-gray-600 dark:text-gray-300">
            Just like modern software development has been supercharged by Cursor and Claude Code, AI Harness maps the same agentic design paradigm to industrial simulation modeling.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 reveal-solution opacity-0">
          <div className="border border-gray-100 dark:border-[#1f2937] bg-white dark:bg-[#13151a] p-6 rounded-2xl flex items-start gap-4">
            <div className="bg-sky-100 dark:bg-sky-900/30 p-2.5 rounded-xl text-sky-600 dark:text-sky-400 flex-shrink-0">
              <Code size={20} />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 dark:text-white text-base">Cursor → VS Code</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5 leading-relaxed">
                Reads the code index. Auto-writes code blocks, refactors syntax, and isolates package bugs inside VS Code.
              </p>
              <div className="h-[1px] bg-gray-100 dark:bg-[#1f2937] my-3"></div>
              <h4 className="font-bold text-gray-900 dark:text-white text-base">AI Harness → Plant Sim</h4>
              <p className="text-xs text-sky-600 dark:text-sky-400 mt-1.5 leading-relaxed font-medium">
                Reads the object graph. Generates exit controls, links layout paths, and checks capacity constraints in Plant Simulation.
              </p>
            </div>
          </div>

          <div className="border border-gray-100 dark:border-[#1f2937] bg-white dark:bg-[#13151a] p-6 rounded-2xl flex items-start gap-4">
            <div className="bg-blue-100 dark:bg-blue-900/30 p-2.5 rounded-xl text-blue-600 dark:text-blue-400 flex-shrink-0">
              <Terminal size={20} />
            </div>
            <div>
              <h4 className="font-bold text-gray-900 dark:text-white text-base">Claude Code → Terminal</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5 leading-relaxed">
                Runs system shell hooks, edits project scripts, tests local build, and executes actions autonomously.
              </p>
              <div className="h-[1px] bg-gray-100 dark:bg-[#1f2937] my-3"></div>
              <h4 className="font-bold text-gray-900 dark:text-white text-base">AI Harness → SimTalk</h4>
              <p className="text-xs text-blue-600 dark:text-blue-400 mt-1.5 leading-relaxed font-medium">
                Compiles tables, updates attributes, launches replicate simulation sweeps, and evaluates bottleneck events autonomously.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── INTERACTIVE FEATURES SECTION ─────────────────────────────────── */}
      <section id="features" className="py-20 border-t border-gray-100 dark:border-[#1f2937]/50 bg-gray-50/30 dark:bg-[#0d0f14]/30 transition-colors">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16 reveal-features opacity-0">
            <h2 className="text-xs font-bold uppercase tracking-widest text-sky-600 dark:text-sky-400 mb-3">Interactive Concept Magazine</h2>
            <h3 className="text-3xl sm:text-4xl font-black tracking-tight text-gray-900 dark:text-white">
              Explore Core Capabilities
            </h3>
            <p className="mt-4 text-sm sm:text-base text-gray-600 dark:text-gray-300">
              Click the tabs below to explore the visual mockup demonstrations of what AI Harness does under the hood.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-2 mb-10 border-b border-gray-200 dark:border-[#1f2937] pb-4 reveal-features opacity-0">
            {['chat', 'code', 'debug', 'optimize'].map((tab) => (
              <button
                key={tab}
                onClick={() => switchTab(tab)}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 ease-out hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${activeTab === tab
                    ? 'bg-sky-600 text-white shadow-lg shadow-sky-600/15'
                    : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-[#13151a] dark:text-gray-400'
                  }`}
              >
                {tab === 'chat' && 'Conversational Chat'}
                {tab === 'code' && 'SimTalk Generation'}
                {tab === 'debug' && 'Intelligent Debugger'}
                {tab === 'optimize' && 'Autonomous Optimizer'}
              </button>
            ))}
          </div>

          <div className="tab-content-panel bg-white dark:bg-[#13151a] border border-gray-200 dark:border-[#1f2937] rounded-3xl p-6 sm:p-8 shadow-sm reveal-features opacity-0">
            {displayedTab === 'chat' && (
              <div className="space-y-6">
                <div className="flex items-center gap-3 pb-4 border-b border-gray-100 dark:border-[#1f2937]">
                  <Workflow className="text-sky-500" size={24} />
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white text-lg">Natural Language Modeling</h4>
                    <p className="text-xs text-gray-400 dark:text-gray-500">Conversational interface for material flow layout modifications</p>
                  </div>
                </div>

                <div className="space-y-4 max-w-4xl font-mono text-xs leading-relaxed">
                  <div className="flex gap-3">
                    <span className="text-sky-600 dark:text-sky-400 font-bold">EN:</span>
                    <p className="text-gray-800 dark:text-gray-300 bg-gray-50 dark:bg-[#0b0c10] p-3 rounded-xl border border-gray-100 dark:border-[#1f2937] flex-1">
                      Add a quality inspection station after assembly. 2% reject rate, rejects go back to rework at Station_2. Inspection takes 15 seconds.
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <span className="text-cyan-600 dark:text-cyan-400 font-bold">AI:</span>
                    <div className="text-gray-800 dark:text-gray-300 bg-sky-500/[0.02] border border-sky-100 dark:border-sky-900/15 p-4 rounded-xl flex-1 space-y-3">
                      <p className="font-semibold text-sky-600 dark:text-sky-400">Adding QC_Inspect after Assembly_5:</p>
                      <pre className="text-[10px] bg-gray-50 dark:bg-[#0b0c10] border border-gray-100 dark:border-[#1f2937] p-3 rounded-lg text-gray-600 dark:text-gray-400 overflow-x-auto">
                        {`-- QC_Inspect configuration
cycleTime  := 15;            -- 15 seconds
rejectRate := 0.02;          -- 2%
rejectTarget := "Station_2"; -- rework path
passTarget  := "Buffer_Out";`}
                      </pre>
                      <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                        <AlertTriangle size={14} /> Heads up: the rework loop will increase Station_2 utilization from 74% → ~82%. Recommend sensitivity analysis on reject rates.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <span className="text-sky-600 dark:text-sky-400 font-bold">EN:</span>
                    <p className="text-gray-800 dark:text-gray-300 bg-gray-50 dark:bg-[#0b0c10] p-3 rounded-xl border border-gray-100 dark:border-[#1f2937] flex-1">
                      Yes, run that. Also show me how WIP at Station_2's input buffer changes across those rates.
                    </p>
                  </div>

                  <div className="flex gap-3">
                    <span className="text-cyan-600 dark:text-cyan-400 font-bold">AI:</span>
                    <div className="text-gray-800 dark:text-gray-300 bg-sky-500/[0.02] border border-sky-100 dark:border-sky-900/15 p-4 rounded-xl flex-1 space-y-3">
                      <p className="font-semibold text-sky-600 dark:text-sky-400">Simulation Run: 5 scenarios × 10 replications complete.</p>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-[11px] border-collapse">
                          <thead>
                            <tr className="border-b border-gray-200 dark:border-[#1f2937] text-gray-500">
                              <th className="py-2">Reject %</th>
                              <th className="py-2">Throughput (parts/d)</th>
                              <th className="py-2">Stn2 Util</th>
                              <th className="py-2">Buf2 WIP</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="border-b border-gray-100 dark:border-[#1f2937]/50">
                              <td className="py-2">1%</td>
                              <td className="py-2">862</td>
                              <td className="py-2">76.1%</td>
                              <td className="py-2">2.3</td>
                            </tr>
                            <tr className="border-b border-gray-100 dark:border-[#1f2937]/50 text-sky-600 dark:text-sky-400 font-semibold bg-sky-500/5">
                              <td className="py-2">2%</td>
                              <td className="py-2">847</td>
                              <td className="py-2">81.8%</td>
                              <td className="py-2">3.8 (WIP inflection)</td>
                            </tr>
                            <tr className="border-b border-gray-100 dark:border-[#1f2937]/50 text-amber-600 dark:text-amber-400">
                              <td className="py-2">3%</td>
                              <td className="py-2">831</td>
                              <td className="py-2">87.4%</td>
                              <td className="py-2">6.1</td>
                            </tr>
                            <tr className="border-b border-gray-100 dark:border-[#1f2937]/50 text-red-500 font-semibold bg-red-500/5">
                              <td className="py-2">4%</td>
                              <td className="py-2">812</td>
                              <td className="py-2">93.0%</td>
                              <td className="py-2">11.4 (Near saturation)</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {displayedTab === 'code' && (
              <div className="space-y-6">
                <div className="flex items-center gap-3 pb-4 border-b border-gray-100 dark:border-[#1f2937]">
                  <Code className="text-sky-500" size={24} />
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white text-lg">SimTalk on Demand</h4>
                    <p className="text-xs text-gray-400 dark:text-gray-500">Generates syntactically correct and contextually aware logic</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 font-mono text-xs">
                  <div className="lg:col-span-4 space-y-4">
                    <p className="text-gray-600 dark:text-gray-400 leading-relaxed font-sans">
                      AI Harness translates requirements into SimTalk. It understands exit control parameters, attributes declarations, and object checks.
                    </p>
                    <div className="bg-gray-50 dark:bg-[#0b0c10] p-4 rounded-xl border border-gray-100 dark:border-[#1f2937] leading-relaxed">
                      <span className="text-[10px] text-sky-600 dark:text-sky-400 font-bold uppercase block mb-1">Prompt</span>
                      "Write a control method for Station_1 that routing rule: high-priority parts go to Express_Line, else go to Standard_Line. Overflow if full."
                    </div>
                  </div>
                  <div className="lg:col-span-8 bg-gray-50 dark:bg-[#0b0c10] border border-gray-100 dark:border-[#1f2937] rounded-xl p-4 overflow-x-auto">
                    <span className="text-[10px] text-gray-400 dark:text-gray-505 block border-b border-gray-200 dark:border-[#1f2937] pb-1.5 mb-3 uppercase tracking-widest font-bold">Station_1.exitControl</span>
                    <pre className="text-gray-800 dark:text-gray-300 leading-6">
                      {`param entity : Entity;

-- Priority-based routing with overflow
var priority := entity.getAttr("priority");
var expressOpen := Express_Line.canEnter;

if priority = "high" and expressOpen then
  entity.moveTo(Express_Line);
else
  entity.moveTo(Standard_Line);
end;`}
                    </pre>
                  </div>
                </div>
              </div>
            )}

            {displayedTab === 'debug' && (
              <div className="space-y-6">
                <div className="flex items-center gap-3 pb-4 border-b border-gray-100 dark:border-[#1f2937]">
                  <ShieldAlert className="text-sky-500" size={24} />
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white text-lg">Intelligent Event Debugger</h4>
                    <p className="text-xs text-gray-400 dark:text-gray-505">Identify circular deadlocks, starvation, and blocking causes</p>
                  </div>
                </div>
                <div className="space-y-4 font-mono text-xs">
                  <div className="flex gap-2">
                    <span className="text-sky-600 dark:text-sky-400 font-bold">EN:</span>
                    <span className="text-gray-800 dark:text-gray-300 bg-gray-50 dark:bg-[#0b0c10] p-3 rounded-xl border border-gray-100 dark:border-[#1f2937] flex-1">
                      My simulation freezes at t=4832. What's causing the deadlock?
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-cyan-600 dark:text-cyan-400 font-bold">AI:</span>
                    <div className="text-gray-800 dark:text-gray-300 bg-red-500/[0.01] border border-red-500/10 p-4 rounded-xl flex-1 space-y-3">
                      <p className="font-bold text-red-600 dark:text-red-400">Deadlock Detected at t=4832 circular resource allocation graph:</p>
                      <div className="bg-gray-100 dark:bg-[#0b0c10] border border-gray-200 dark:border-[#1f2937] p-3 rounded-lg text-gray-600 dark:text-gray-400">
                        {`Station_3 → blocked (Buffer_4 full)
Buffer_4  → full (Station_4 waiting for Operator_B)
Operator_B → assigned to Station_2 (setup changeover)
Station_2 → blocked (Buffer_3 full)
Buffer_3  → full (Station_3 not pulling) ← CIRCULAR LOOP`}
                      </div>
                      <p className="text-xs leading-relaxed text-gray-700 dark:text-gray-300 font-sans">
                        <strong>Root Cause:</strong> Operator_B is shared between Station_2 and Station_4. When Station_2 occupies Operator_B during a changeover, Station_4 starves, causing Buffer_4 to fill up and Station_3 to block.
                      </p>
                      <div className="flex flex-wrap gap-2 text-[10px]">
                        <span className="px-2.5 py-1 rounded-md bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-900/20 font-bold">Fix 1: Enable operator preemption</span>
                        <span className="px-2.5 py-1 rounded-md bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-900/20 font-bold">Fix 2: Add 2nd Operator to pool</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {displayedTab === 'optimize' && (
              <div className="space-y-6">
                <div className="flex items-center gap-3 pb-4 border-b border-gray-100 dark:border-[#1f2937]">
                  <TrendingUp className="text-sky-500" size={24} />
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white text-lg">Autonomous Parameter Optimization</h4>
                    <p className="text-xs text-gray-400 dark:text-gray-505">Generates experiments, trains surrogates, and finds Pareto front</p>
                  </div>
                </div>
                <div className="space-y-4 font-mono text-xs">
                  <div className="flex gap-2">
                    <span className="text-sky-600 dark:text-sky-400 font-bold">EN:</span>
                    <span className="text-gray-800 dark:text-gray-300 bg-gray-50 dark:bg-[#0b0c10] p-3 rounded-xl border border-gray-100 dark:border-[#1f2937] flex-1">
                      Maximize throughput, keeping energy/part &lt; 0.8 kWh. Adjust buffers (1-30), AGVs (2-6), operators (3-8). Budget: 200 runs.
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-cyan-600 dark:text-cyan-400 font-bold">AI:</span>
                    <div className="text-gray-800 dark:text-gray-300 bg-sky-500/[0.02] border border-sky-100 dark:border-sky-900/15 p-4 rounded-xl flex-1 space-y-3">
                      <p className="font-semibold text-sky-600 dark:text-sky-400">Optimization complete. Latin Hypercube + Genetic Algorithm (200 runs completed in 14m 32s).</p>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-[11px] border-collapse">
                          <thead>
                            <tr className="border-b border-gray-200 dark:border-[#1f2937] text-gray-500">
                              <th className="py-2">Parameter / KPI</th>
                              <th className="py-2">Before Optimization</th>
                              <th className="py-2">Optimal Configuration</th>
                              <th className="py-2 text-green-600">Delta</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr className="border-b border-gray-100 dark:border-[#1f2937]/50">
                              <td className="py-2 font-bold">Buffer Sizes</td>
                              <td className="py-2">[5, 5, 5]</td>
                              <td className="py-2">[8, 14, 6]</td>
                              <td className="py-2 text-gray-500 font-sans">Compensated Rework</td>
                            </tr>
                            <tr className="border-b border-gray-100 dark:border-[#1f2937]/50">
                              <td className="py-2 font-bold">AGV Count</td>
                              <td className="py-2">2</td>
                              <td className="py-2">4</td>
                              <td className="py-2 text-gray-500 font-sans">Minimized Waits</td>
                            </tr>
                            <tr className="border-b border-gray-100 dark:border-[#1f2937]/50">
                              <td className="py-2 font-bold">Operator Count</td>
                              <td className="py-2">4</td>
                              <td className="py-2">5</td>
                              <td className="py-2 text-gray-500 font-sans">+1 shared pool</td>
                            </tr>
                            <tr className="border-b border-gray-100 dark:border-[#1f2937]/50 text-green-600 dark:text-green-400 font-semibold bg-green-500/5">
                              <td className="py-2">Throughput</td>
                              <td className="py-2">847 parts/day</td>
                              <td className="py-2">1,024 parts/day</td>
                              <td className="py-2">+20.9%</td>
                            </tr>
                            <tr className="border-b border-gray-100 dark:border-[#1f2937]/50 text-green-600 dark:text-green-400 font-semibold bg-green-500/5">
                              <td className="py-2">Energy per Part</td>
                              <td className="py-2">0.91 kWh</td>
                              <td className="py-2">0.74 kWh</td>
                              <td className="py-2">-18.7%</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ─── MULTI-AGENT ARCHITECTURE SECTION ──────────────────────────────── */}
      <section id="architecture" className="py-20 max-w-7xl mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-16 reveal-architecture opacity-0">
          <h2 className="text-xs font-bold uppercase tracking-widest text-sky-600 dark:text-sky-400 mb-3">System Architecture</h2>
          <h3 className="text-3xl sm:text-4xl font-black tracking-tight text-gray-900 dark:text-white">
            Specialized Sub-Agents for Plant Simulation Tasks
          </h3>
          <p className="mt-4 text-gray-600 dark:text-gray-300">
            A coordinator agent parses your intent, then delegates tasks to targeted sub-agents who run code, debug errors, and calibrate experiments.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 reveal-architecture opacity-0">
          {[
            { icon: Workflow, title: "Builder Agent", desc: "Constructs object hierarchies, layouts, and station connectors based on layout rules." },
            { icon: Code, title: "Coder Agent", desc: "Generates high-quality, syntactically correct SimTalk controls, variables declarations, and loops." },
            { icon: ShieldAlert, title: "Debug Agent", desc: "Audits event streams, circular resource assignments, and flags deadlock queues." },
            { icon: TrendingUp, title: "Optimizer Agent", desc: "Configures sample bounds, runs surrogate neural sweeps, and returns optimal front Pareto curves." },
            { icon: GitCompare, title: "Reviewer Agent", desc: "Audits and compares parameters against empirical distributions, checking error boundaries." },
            { icon: Compass, title: "Explainer Agent", desc: "Translates raw event tables and graphs into clear engineering summaries and management reports." }
          ].map((agent, i) => (
            <div key={i} className="border border-gray-100 dark:border-[#1f2937] bg-white dark:bg-[#13151a] p-6 rounded-2xl hover:scale-[1.02] hover:shadow-md transition-all duration-300">
              <div className="bg-sky-50 dark:bg-sky-950/40 p-3 rounded-xl text-sky-600 dark:text-sky-400 inline-block mb-4">
                <agent.icon size={20} />
              </div>
              <h4 className="font-bold text-gray-900 dark:text-white text-base mb-2">{agent.title}</h4>
              <p className="text-xs text-gray-505 dark:text-gray-400 leading-relaxed">{agent.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── ROADMAP / FUTURE VISION SECTION ────────────────────────────────── */}
      <section id="vision" className="py-20 border-t border-gray-100 dark:border-[#1f2937]/50 bg-gray-50/30 dark:bg-[#0d0f14]/30 transition-colors">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16 reveal-vision opacity-0">
            <h2 className="text-xs font-bold uppercase tracking-widest text-sky-600 dark:text-sky-400 mb-3">Product Roadmap</h2>
            <h3 className="text-3xl sm:text-4xl font-black tracking-tight text-gray-900 dark:text-white">
              Where This Journey Goes Next
            </h3>
            <p className="mt-4 text-gray-600 dark:text-gray-300">
              From an engineering autocomplete copilot to a collaborative autonomous twin integrated with live factory floor data.
            </p>
          </div>

          <div className="relative border-l border-sky-500/30 pl-6 ml-4 space-y-12 reveal-vision opacity-0">
            {[
              { phase: "Phase 1: Copilot (Current)", title: "Conversational Scripting", desc: "Chat-based SimTalk generation, boilerplate scaffolding, and active deadlock debugging. The engineer drives; the AI accelerates." },
              { phase: "Phase 2: Agent", title: "Autonomous Optimization Loops", desc: "Give the agent high-level KPIs and target boundaries. It writes, simulates, reads output, refactors, and reports configuration fronts without manual intervention." },
              { phase: "Phase 3: Autonomous Twin", title: "Live OPC UA / MQTT Syncing", desc: "The agent hooks into live floor hardware sensors, detects baseline drift (e.g. milling head tool wear), simulates forecast impacts, and schedules preventative break maintenance." },
              { phase: "Phase 4: Collaborative Intelligence", title: "Cross-Factory Network learning", desc: "AI agents at multiple plant locations share optimized sequence paths. A scheduling breakthrough found in Plant North is tested and applied to Plant South." }
            ].map((step, idx) => (
              <div key={idx} className="relative">
                {/* Marker Dot */}
                <div className="absolute -left-[31px] top-1.5 w-4.5 h-4.5 rounded-full border-2 border-sky-600 bg-white dark:bg-[#0b0c10] flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-sky-600"></div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-widest text-sky-600 dark:text-sky-400 block mb-1">{step.phase}</span>
                  <h4 className="font-extrabold text-gray-900 dark:text-white text-base mb-1">{step.title}</h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed max-w-3xl">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FINAL CTA SECTION ─────────────────────────────────────────────── */}
      <section className="cta-card-trigger py-20 max-w-5xl mx-auto px-6 text-center relative">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl pointer-events-none dark:bg-sky-600/5"></div>
        <div className="reveal-cta-card opacity-0 bg-gradient-to-r from-sky-600 to-blue-600 dark:from-sky-900/40 dark:to-blue-950/40 border border-sky-100 dark:border-sky-900/30 p-10 sm:p-16 rounded-[40px] shadow-2xl relative z-10 overflow-hidden">
          <h3 className="text-3xl sm:text-4xl font-black text-white tracking-tight mb-4">
            Stop Writing Boilerplate SimTalk. <br />
            Start Engineering.
          </h3>
          <p className="text-sky-100 dark:text-sky-300 max-w-xl mx-auto text-sm leading-relaxed mb-8">
            Launch AI Harness Developer Preview to experience conversational simulation modeling and autonomous optimization sweeps first-hand.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <button
              onClick={() => navigate('/auth')}
              className="px-8 py-4 bg-white text-sky-600 font-bold rounded-2xl hover:bg-gray-50 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-black/10 cursor-pointer"
            >
              Get Started Now
            </button>
            <a
              href="#solution"
              onClick={(e) => handleSmoothScroll(e, 'solution')}
              className="px-8 py-4 bg-sky-700 text-white font-bold rounded-2xl hover:bg-sky-800 hover:scale-[1.02] active:scale-[0.98] transition-all border border-sky-500/40 cursor-pointer"
            >
              Learn More
            </a>
          </div>
        </div>
      </section>

      {/* ─── FOOTER ────────────────────────────────────────────────────────── */}
      <footer className="border-t border-gray-100 dark:border-[#1f2937]/50 py-10 text-center text-xs text-gray-450 dark:text-gray-650 transition-colors">
        <p className="font-bold tracking-wide uppercase mb-2">AI Harness — Concept Magazine © 2026</p>
        <p>A Vision for AI-Assisted Manufacturing Simulation · Vol. 01 — Product Concept</p>
      </footer>
    </div>
  );
}
