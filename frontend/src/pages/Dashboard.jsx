import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import GlassCard from '../components/UI/GlassCard';
import { motion } from 'framer-motion';
import { 
  Sparkles, 
  Upload, 
  Briefcase, 
  Award, 
  Milestone, 
  ArrowRight,
  TrendingUp,
  BrainCircuit,
  Sun,
  Moon,
  ChevronRight,
  MapPin
} from 'lucide-react';
import { 
  Radar, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  ResponsiveContainer,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import toast from 'react-hot-toast';

// ---------------------------------------------------------
// CUSTOM ANIMATION COMPONENTS (requestAnimationFrame)
// ---------------------------------------------------------

const AnimatedCircle = ({ score, strokeColor, duration = 1400 }) => {
  const [currentScore, setCurrentScore] = useState(0);

  useEffect(() => {
    let startTimestamp = null;
    let animFrameId = null;

    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      setCurrentScore(progress * score);
      if (progress < 1) {
        animFrameId = window.requestAnimationFrame(step);
      }
    };
    animFrameId = window.requestAnimationFrame(step);

    return () => {
      if (animFrameId) window.cancelAnimationFrame(animFrameId);
    };
  }, [score, duration]);

  const size = 70;
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (currentScore / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg className="transform -rotate-90" width={size} height={size}>
        <circle className="stroke-white/5" fill="transparent" strokeWidth={strokeWidth} r={radius} cx={size / 2} cy={size / 2} />
        <circle
          className={`${strokeColor} transition-all duration-100 ease-out`}
          fill="transparent"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
      </svg>
      <div className="absolute text-[13px] font-black text-[var(--text-base)]">{Math.round(currentScore)}%</div>
    </div>
  );
};

const AnimatedNumber = ({ value, duration = 1000 }) => {
  const [currentValue, setCurrentValue] = useState(0);

  useEffect(() => {
    let startTimestamp = null;
    let animFrameId = null;

    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      setCurrentValue(Math.floor(progress * value));
      if (progress < 1) {
        animFrameId = window.requestAnimationFrame(step);
      }
    };
    animFrameId = window.requestAnimationFrame(step);

    return () => {
      if (animFrameId) window.cancelAnimationFrame(animFrameId);
    };
  }, [value, duration]);

  return <span className="text-3xl font-extrabold text-white leading-none">{currentValue}</span>;
};

// ---------------------------------------------------------
// SKELETON LOADER
// ---------------------------------------------------------
const DashboardSkeleton = () => (
  <div className="space-y-8 animate-pulse">
    <div className="h-8 w-64 bg-white/5 rounded-lg" />
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="h-24 bg-white/5 rounded-2xl border border-white/5" />
      ))}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 h-[380px] bg-white/5 rounded-2xl border border-white/5" />
      <div className="h-[380px] bg-white/5 rounded-2xl border border-white/5" />
    </div>
    <div className="h-[180px] bg-white/5 rounded-2xl border border-white/5" />
  </div>
);

// ---------------------------------------------------------
// MAIN COMPONENT
// ---------------------------------------------------------
const Dashboard = () => {
  const navigate = useNavigate();
  const { user, twin, fetchTwin } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(true);

  // Time-based greetings
  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return "Good morning";
    if (hours < 18) return "Good afternoon";
    return "Good evening";
  };

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        // Refresh profile twin
        await fetchTwin();
        
        // Fetch specific compiled dashboard telemetry
        const res = await api.get('/twin/dashboard');
        setDashboardData(res.data);
      } catch (err) {
        console.error("Failed to load twin dashboard statistics:", err);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  const hasTwinData = twin && twin.skills && twin.skills.length > 0;

  // Empty State landing
  if (!hasTwinData) {
    return (
      <div className="max-w-4xl mx-auto py-10 space-y-8 stagger-in">
        <div className="text-center space-y-3">
          <h1 className="text-4xl md:text-5xl font-black text-white">
            {getGreeting()}, {user?.full_name}!
          </h1>
          <p className="text-gray-400 text-sm md:text-base">
            Let's spin up your AI Digital Career Twin to map your career trajectory.
          </p>
        </div>

        <GlassCard hover={false} className="border border-primary/20 bg-gradient-to-br from-[#13112E] to-[#0E0D24] p-12 text-center relative overflow-hidden">
          <div className="absolute top-[-50px] right-[-50px] w-48 h-48 rounded-full bg-primary/10 blur-[50px]"></div>
          
          <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary-light mx-auto mb-6">
            <BrainCircuit className="w-8 h-8 animate-float" />
          </div>

          <h2 className="text-2xl font-bold text-white mb-3">Activate Your Digital Career Twin</h2>
          <p className="text-gray-400 max-w-xl mx-auto mb-8 text-sm md:text-base leading-relaxed">
            By uploading your resume, our AI parses your core strengths, indexes your skills, evaluates target job specs, and outputs custom flashcards and roadmaps.
          </p>

          <button
            onClick={() => navigate('/resume')}
            className="px-8 py-4 rounded-xl font-bold bg-gradient-to-r from-primary to-accent text-white shadow-lg shadow-primary/25 hover:brightness-110 active:scale-[0.98] transition-all inline-flex items-center gap-2 cursor-pointer"
          >
            <Upload className="w-5 h-5" />
            <span>Upload Resume (PDF)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </GlassCard>
      </div>
    );
  }

  // Active Dashboard
  return (
    <div className="space-y-8 stagger-in pb-16">
      
      {/* Top Bar Navigation */}
      <div className="flex justify-between items-center bg-white/5 border border-white/5 px-6 py-4 rounded-2xl">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-white">
            {getGreeting()}, {user?.full_name?.split(' ')[0]} 👋
          </h1>
          <p className="text-[11px] text-accent font-semibold tracking-widest uppercase mt-0.5">Digital Twin Synced</p>
        </div>

        {/* Dark Mode Toggle */}
        <button
          onClick={() => {
            setIsDarkMode(!isDarkMode);
            toast.success(`${!isDarkMode ? 'Dark' : 'Light'} Mode set (simulated)`);
          }}
          className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-all duration-300 relative"
        >
          <div className="relative w-5 h-5 overflow-hidden">
            <div className={`absolute transition-transform duration-300 ${isDarkMode ? 'translate-y-0' : '-translate-y-10'}`}>
              <Moon className="w-5 h-5" />
            </div>
            <div className={`absolute transition-transform duration-300 ${!isDarkMode ? 'translate-y-0' : 'translate-y-10'}`}>
              <Sun className="w-5 h-5" />
            </div>
          </div>
        </button>
      </div>

      {/* KPI Row (Staggered Mount) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Career Readiness circular KPI */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.08 }}
        >
          <GlassCard hover={false} className="flex items-center justify-between border border-[var(--glass-border)] p-5 h-28">
            <div>
              <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest leading-none">Readiness</p>
              <h4 className="text-xs font-bold text-[var(--text-base)] mt-1 leading-tight">Career Twin Score</h4>
            </div>
            <AnimatedCircle score={dashboardData.career_readiness_score} strokeColor="stroke-primary" />
          </GlassCard>
        </motion.div>

        {/* Job Match circular KPI */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.16 }}
        >
          <GlassCard hover={false} className="flex items-center justify-between border border-[var(--glass-border)] p-5 h-28">
            <div>
              <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest leading-none">Job Match</p>
              <h4 className="text-xs font-bold text-[var(--text-base)] mt-1 leading-tight">Target Compatibility</h4>
            </div>
            <AnimatedCircle score={dashboardData.job_match_score} strokeColor="stroke-accent" />
          </GlassCard>
        </motion.div>

        {/* Skills count Counter */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.24 }}
        >
          <GlassCard hover={false} className="flex items-center gap-4 border border-[var(--glass-border)] p-5 h-28">
            <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 text-primary-light shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest leading-none">Verified</p>
              <div className="flex items-baseline gap-1 mt-1">
                <AnimatedNumber value={dashboardData.skills_count} />
                <span className="text-xs font-semibold text-[var(--text-muted)]">Skills</span>
              </div>
            </div>
          </GlassCard>
        </motion.div>

        {/* Certifications Count Pop */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.32 }}
        >
          <GlassCard hover={false} className="flex items-center gap-4 border border-[var(--glass-border)] p-5 h-28">
            <div className="p-3 rounded-xl bg-accent/10 border border-accent/20 text-accent-light shrink-0">
              <Milestone className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-widest leading-none">Milestones</p>
              <div className="flex items-baseline gap-1 mt-1">
                <motion.div
                  initial={{ scale: 0.3, opacity: 0 }}
                  animate={{ scale: [1.2, 0.9, 1], opacity: 1 }}
                  transition={{ type: "spring", stiffness: 200, damping: 10, delay: 0.5 }}
                  className="text-3xl font-extrabold text-[var(--text-base)]"
                >
                  {dashboardData.certifications_count}
                </motion.div>
                <span className="text-xs font-semibold text-[var(--text-muted)]">Credentials</span>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      </div>

      {/* Main Charts & Gap Analysis Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Radar Chart (Recharts) */}
        <GlassCard hover={false} className="lg:col-span-2 border border-[var(--glass-border)] p-6 flex flex-col justify-between h-[390px]">
          <div>
            <h3 className="text-lg font-bold text-[var(--text-base)] leading-tight">Digital Twin Competency Map</h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">Evaluation of your parsed capability vectors across 8 coordinates</p>
          </div>

          <div className="flex-1 w-full min-h-[250px] flex items-center justify-center pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={dashboardData.skill_radar}>
                <PolarGrid stroke="var(--border-color)" />
                <PolarAngleAxis dataKey="skill" stroke="var(--text-muted)" fontSize={10} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="var(--border-color)" fontSize={9} />
                <Radar 
                  name="Verified Competency" 
                  dataKey="score" 
                  stroke="#534AB7" 
                  fill="#534AB7" 
                  fillOpacity={0.35} 
                  animationBegin={300}
                  animationDuration={1200}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'var(--bg-base)', 
                    borderColor: 'var(--border-color)',
                    borderRadius: '12px',
                    color: 'var(--text-base)'
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        {/* Skill Gap Bar Chart (Recharts) */}
        <GlassCard hover={false} className="border border-[var(--glass-border)] p-6 flex flex-col justify-between h-[390px]">
          <div>
            <h3 className="text-lg font-bold text-[var(--text-base)] flex items-center gap-1.5 leading-tight">
              <span>Missing Market Skills</span>
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">Top missing skills required by matching job listings</p>
          </div>

          <div className="flex-1 w-full pt-4 min-h-[220px]">
            {dashboardData.top_skill_gaps.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  layout="vertical"
                  data={dashboardData.top_skill_gaps}
                  margin={{ top: 5, right: 10, left: -25, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis type="number" stroke="var(--text-muted)" fontSize={9} tickLine={false} domain={[0, 10]} />
                  <YAxis type="category" dataKey="skill" stroke="var(--text-muted)" fontSize={9} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'var(--bg-base)', 
                      borderColor: 'var(--border-color)',
                      borderRadius: '12px',
                      color: 'var(--text-base)'
                    }}
                  />
                  <Bar dataKey="importance" name="Market Demand" fill="#D85A30" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-gray-500">
                All requirements satisfied! No gaps found.
              </div>
            )}
          </div>
        </GlassCard>
      </div>

      {/* Top Job Matches (Horizontal Scroll Row) */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-lg font-bold text-[var(--text-base)] leading-none">Optimal Job Recommendations</h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">Based on semantic vector matching against your skill profile</p>
          </div>
          <button
            onClick={() => navigate('/jobs')}
            className="text-xs font-bold text-primary-light hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Explore Matches</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Row */}
        <div className="flex overflow-x-auto pb-4 gap-6 scrollbar-thin">
          {dashboardData.top_job_matches.map((match, idx) => (
            <GlassCard 
              hover={false} 
              key={idx} 
              className="w-80 border border-[var(--glass-border)] p-6 shrink-0 flex flex-col justify-between h-44 hover:border-primary/30 hover:scale-[1.01] transition-all"
            >
              <div>
                <div className="flex justify-between items-start gap-2">
                  <h4 className="font-bold text-[var(--text-base)] text-sm truncate max-w-[180px]">{match.title}</h4>
                  
                  {/* Color coded match badges */}
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    match.match_pct >= 80 
                      ? 'bg-accent/15 text-accent border border-accent/20' 
                      : match.match_pct >= 60 
                        ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20' 
                        : 'bg-alert/15 text-alert border border-alert/20'
                  }`}>
                    {match.match_pct}% Fit
                  </span>
                </div>
                
                <p className="text-xs font-semibold text-[var(--text-muted)] mt-1">{match.company}</p>
                
                <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)] mt-3">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{match.location}</span>
                </div>
              </div>

              <button
                onClick={() => navigate('/jobs')}
                className="w-full mt-4 py-2 rounded-xl border border-[var(--glass-border)] hover:border-primary/30 hover:bg-primary/5 text-xs text-[var(--text-muted)] hover:text-[var(--text-base)] font-semibold transition-all cursor-pointer"
              >
                Inspect Alignment
              </button>
            </GlassCard>
          ))}
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
