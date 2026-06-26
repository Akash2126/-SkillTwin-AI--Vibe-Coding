import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import GlassCard from '../components/UI/GlassCard';
import EmptyState from '../components/UI/EmptyState';
import { motion } from 'framer-motion';
import { 
  Milestone, 
  Play, 
  CheckCircle, 
  Circle, 
  Clock, 
  RefreshCw, 
  Sparkles,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  BookOpen,
  ArrowUpRight,
  Check
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';

const Roadmap = () => {
  const navigate = useNavigate();
  const { twin } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [steps, setSteps] = useState([]);

  const fetchRoadmap = async () => {
    try {
      setLoading(true);
      const res = await api.get('/roadmap/');
      setSteps(res.data);
    } catch (err) {
      console.error("Failed to load roadmap:", err);
      toast.error("Could not fetch learning roadmap.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (twin && twin.skills && twin.skills.length > 0) {
      fetchRoadmap();
    } else {
      setLoading(false);
    }
  }, [twin]);

  const handleGenerate = async () => {
    try {
      setGenerating(true);
      toast.loading("Generating your 5-phase career roadmap with Gemini...");
      const res = await api.post('/roadmap/generate');
      toast.dismiss();
      toast.success("5-Phase Roadmap compiled successfully!");
      setSteps(res.data);
      
      confetti({
        particleCount: 120,
        spread: 70,
        colors: ['#534AB7', '#1D9E75']
      });
    } catch (err) {
      toast.dismiss();
      console.error("Failed to generate roadmap:", err);
      toast.error("Roadmap compilation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const handleStatusUpdate = async (stepId, currentStatus) => {
    let nextStatus = 'todo';
    if (currentStatus === 'todo') nextStatus = 'in-progress';
    else if (currentStatus === 'in-progress') nextStatus = 'done';
    
    try {
      const res = await api.patch(`/roadmap/step/${stepId}`, { status: nextStatus });
      setSteps(prev => prev.map(s => s.id === stepId ? res.data : s));
      
      if (nextStatus === 'done') {
        toast.success("Phase Milestone Completed!");
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.7 }
        });
      } else {
        toast.success(`Phase status updated to ${nextStatus.toUpperCase().replace('-', ' ')}`);
      }
    } catch (err) {
      console.error("Failed to update status:", err);
      toast.error("Could not update phase status.");
    }
  };

  // Safe JSON parser for serialized descriptions
  const parseDescription = (descString) => {
    try {
      return JSON.parse(descString);
    } catch (err) {
      return {
        milestone: descString,
        skills: [],
        resources: []
      };
    }
  };

  const hasTwinData = twin && twin.skills && twin.skills.length > 0;

  if (!hasTwinData) {
    return (
      <div className="max-w-2xl mx-auto py-10 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-alert/10 border border-alert/20 flex items-center justify-center text-alert mx-auto">
          <Milestone className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-white">Resume Required for Roadmap</h2>
        <p className="text-gray-400 max-w-md mx-auto text-sm">
          Please upload your resume to generate skills benchmarks before launching the career learning roadmap.
        </p>
        <button
          onClick={() => navigate('/resume')}
          className="px-6 py-3 rounded-xl font-bold bg-primary text-white hover:bg-primary-light transition-all flex items-center justify-center gap-2 mx-auto cursor-pointer"
        >
          <span>Go to Resume Upload</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // Parse weeks data for Recharts BarChart at top
  const chartData = steps.map(s => {
    const weeksMatch = s.duration.match(/\d+/);
    const weeksVal = weeksMatch ? parseInt(weeksMatch[0]) : 2;
    return {
      phase: `Phase ${s.stage}`,
      weeks: weeksVal
    };
  });

  // Find the current In-Progress phase (or the first incomplete one) to point the "You are here" marker
  const activeIndex = steps.findIndex(s => s.status === 'in-progress');
  const currentIndexMarker = activeIndex !== -1 ? activeIndex : steps.findIndex(s => s.status === 'todo');

  return (
    <div className="space-y-10 stagger-in pb-20 max-w-5xl mx-auto">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white flex items-center gap-2">
            <span>Learning Roadmap</span>
            <Sparkles className="w-5 h-5 text-accent-light" />
          </h1>
          <p className="text-gray-400 text-sm">
            Interactive, stage-by-stage learning pathway generated for <strong className="text-white">{twin.target_role || 'Senior Specialist'}</strong>
          </p>
        </div>

        {steps.length > 0 && (
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/10 text-white flex items-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
            <span>Regenerate Path</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="h-full w-full flex items-center justify-center min-h-[40vh]">
          <div className="w-12 h-12 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
        </div>
      ) : steps.length === 0 ? (
        /* Empty State */
        <EmptyState
          title="Generate Your Custom Career Pathway"
          message={`Our AI will evaluate your targets (e.g. ${twin.target_role || 'Senior Specialist'}) and build a 5-phase course/project syllabus to fast-track your progression.`}
          actionText="Compile Learning Pathway"
          onAction={handleGenerate}
          icon={Milestone}
        />
      ) : (
        /* Active View with Timeline & Charts */
        <div className="space-y-12">
          
          {/* Recharts BarChart at Top showing weeks per phase */}
          <GlassCard hover={false} className="border border-white/5 p-6">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Estimated Syllabus Duration (Weeks per Phase)</h3>
            <div className="w-full h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  layout="vertical"
                  data={chartData}
                  margin={{ top: 5, right: 10, left: -25, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.04)" />
                  <XAxis type="number" stroke="#9CA3AF" fontSize={9} tickLine={false} />
                  <YAxis type="category" dataKey="phase" stroke="#9CA3AF" fontSize={9} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgba(15, 13, 35, 0.95)', 
                      borderColor: 'rgba(255, 255, 255, 0.08)',
                      borderRadius: '12px',
                      color: 'white'
                    }}
                  />
                  <Bar dataKey="weeks" name="Duration (Weeks)" fill="#534AB7" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          {/* Alternating Vertical Timeline */}
          <div className="relative">
            {/* Center Vertical Line */}
            <div className="absolute left-6 md:left-1/2 top-4 bottom-4 w-[2px] bg-white/5 transform md:-translate-x-1/2" />

            <div className="space-y-12 relative">
              {steps.map((step, idx) => {
                const details = parseDescription(step.description);
                const isEven = idx % 2 === 0;
                
                // Status styles
                const isTodo = step.status === 'todo';
                const isProgress = step.status === 'in-progress';
                const isDone = step.status === 'done';
                
                let cardStyle = 'border-dashed border-gray-600/40 bg-white/3';
                let circleStyle = 'border-gray-600/40 text-gray-500 bg-[#0E0D24]';
                
                if (isProgress) {
                  cardStyle = 'border-yellow-500/80 bg-yellow-500/5 shadow-[0_0_20px_rgba(234,179,8,0.1)]';
                  circleStyle = 'border-yellow-500/80 text-yellow-400 bg-yellow-500/10 shadow-[0_0_10px_rgba(234,179,8,0.2)]';
                } else if (isDone) {
                  cardStyle = 'border-accent bg-accent/5 shadow-[0_0_20px_rgba(29,158,117,0.05)]';
                  circleStyle = 'border-accent text-[#0B0A16] bg-accent shadow-[0_0_10px_rgba(29,158,117,0.2)]';
                }

                const isCurrentPhase = idx === currentIndexMarker;

                return (
                  <motion.div
                    key={step.id}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-100px" }}
                    transition={{ duration: 0.5, delay: idx * 0.2 }}
                    className="grid grid-cols-1 md:grid-cols-9 gap-4 items-center relative"
                  >
                    {/* Left Card Slot (desktop left, empty on right items) */}
                    <div className={`col-span-1 md:col-span-4 pl-14 md:pl-0 flex ${isEven ? 'md:justify-end' : 'md:hidden'}`}>
                      {isEven && (
                        <div className={`w-full max-w-md p-6 rounded-3xl border glass-card text-left ${cardStyle}`}>
                          {/* Card Content (even) */}
                          <CardContent step={step} details={details} isProgress={isProgress} isDone={isDone} isCurrent={isCurrentPhase} onToggle={() => handleStatusUpdate(step.id, step.status)} />
                        </div>
                      )}
                    </div>

                    {/* Timeline Center Point (Stage Number Circle) */}
                    <div className="absolute left-0 md:relative md:left-auto md:top-auto col-span-1 md:col-span-1 flex justify-center z-10">
                      <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center font-bold text-sm leading-none shrink-0 relative ${circleStyle}`}>
                        {isDone ? <Check className="w-5 h-5" /> : step.stage}
                        
                        {/* Glowing teal pulse dot: You are here marker */}
                        {isCurrentPhase && (
                          <div className="absolute -top-1 -right-1 flex h-4 w-4">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-4 w-4 bg-accent border border-white/20"></span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right Card Slot (desktop right, empty on left items) */}
                    <div className={`col-span-1 md:col-span-4 pl-14 md:pl-0 flex ${!isEven ? 'md:justify-start' : 'md:block md:invisible md:h-0'}`}>
                      {(!isEven || window.innerWidth < 768) && (
                        <div className={`w-full max-w-md p-6 rounded-3xl border glass-card text-left ${cardStyle}`}>
                          {/* Card Content (odd / mobile) */}
                          <CardContent step={step} details={details} isProgress={isProgress} isDone={isDone} isCurrent={isCurrentPhase} onToggle={() => handleStatusUpdate(step.id, step.status)} />
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

        </div>
      )}
    </div>
  );
};

// Sub-Component for Phase Card content to keep timeline code clean
const CardContent = ({ step, details, isProgress, isDone, isCurrent, onToggle }) => {
  return (
    <div className="space-y-4">
      {/* Title + Duration Badge */}
      <div className="flex justify-between items-start gap-4">
        <div>
          <span className="text-[10px] font-bold text-primary-light uppercase tracking-widest leading-none">Stage {step.stage}</span>
          <h4 className="font-extrabold text-white text-md mt-1 leading-tight">{step.title}</h4>
        </div>
        <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-gray-300 text-[10px] font-semibold flex items-center gap-1 shrink-0">
          <Clock className="w-3 h-3 text-gray-500" />
          {step.duration}
        </span>
      </div>

      {/* Skills pills */}
      {details.skills && details.skills.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {details.skills.map((skill, sIdx) => (
            <span key={sIdx} className="px-2 py-0.5 rounded bg-primary/10 border border-primary/20 text-primary-light text-[10px] font-medium">
              {skill}
            </span>
          ))}
        </div>
      )}

      {/* Milestone info */}
      {details.milestone && (
        <div className="p-3 rounded-xl bg-white/5 border border-white/5 text-xs text-gray-300 leading-normal">
          <strong className="text-white block font-sans text-[10px] uppercase tracking-wider mb-0.5">Milestone Task</strong>
          {details.milestone}
        </div>
      )}

      {/* Resources list with external link icon */}
      {details.resources && details.resources.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">Reference Courses & Projects</span>
          {details.resources.map((res, rIdx) => (
            <a
              key={rIdx}
              href={res.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-2 rounded-lg bg-black/20 hover:bg-black/40 border border-white/5 hover:border-primary/20 text-xs text-gray-300 hover:text-white transition-all group"
            >
              <div className="flex items-center gap-1.5 truncate">
                <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${
                  res.type === 'Course' ? 'bg-primary/20 text-primary-light' : 'bg-accent/25 text-accent-light'
                }`}>
                  {res.type || 'Syllabus'}
                </span>
                <span className="truncate">{res.name}</span>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 text-gray-500 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </a>
          ))}
        </div>
      )}

      {/* Status Toggle Action Button */}
      <div className="flex justify-between items-center pt-2 border-t border-white/5">
        <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">
          {step.status === 'todo' && 'Status: Todo'}
          {step.status === 'in-progress' && 'Status: In Progress'}
          {step.status === 'done' && 'Status: Done'}
        </span>
        
        <button
          onClick={onToggle}
          className={`px-4 py-2 rounded-xl text-[10px] font-bold transition-all shadow-md cursor-pointer ${
            step.status === 'todo'
              ? 'bg-primary text-white hover:bg-primary-light'
              : step.status === 'in-progress'
                ? 'bg-accent text-[#0B0A16] hover:bg-accent-light'
                : 'bg-white/5 border border-white/10 text-gray-400 hover:text-white'
          }`}
        >
          {step.status === 'todo' && 'Start Phase'}
          {step.status === 'in-progress' && 'Mark Complete'}
          {step.status === 'done' && 'Restart Stage'}
        </button>
      </div>
    </div>
  );
};

export default Roadmap;
