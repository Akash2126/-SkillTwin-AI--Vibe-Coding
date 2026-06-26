import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import GlassCard from '../components/UI/GlassCard';
import { motion } from 'framer-motion';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { 
  Award, 
  CheckCircle, 
  AlertCircle, 
  Plus, 
  ArrowRight,
  Sparkles,
  Zap,
  TrendingUp
} from 'lucide-react';
import toast from 'react-hot-toast';

const SkillGap = () => {
  const navigate = useNavigate();
  const { twin } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [gapData, setGapData] = useState(null);
  
  // Hover tracking for tooltips
  const [hoveredSkillIndex, setHoveredSkillIndex] = useState(null);

  const fetchGapData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/skills/gaps');
      setGapData(res.data);
    } catch (err) {
      console.error("Failed to load gaps data:", err);
      toast.error("Could not fetch skill gaps metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (twin && twin.skills && twin.skills.length > 0) {
      fetchGapData();
    } else {
      setLoading(false);
    }
  }, [twin]);

  const handleAddSkillToRoadmap = async (skillName) => {
    try {
      toast.loading(`Adding ${skillName} to roadmap...`);
      await api.post('/roadmap/add', { skill: skillName });
      toast.dismiss();
      toast.success(`Successfully added ${skillName} to your roadmap steps!`);
      
      // Update local state by removing the added skill or changing its state
      // (For visual feedback, we can filter it out of the gap data list)
      if (gapData) {
        setGapData({
          ...gapData,
          missing_skills: gapData.missing_skills.filter(s => s.name !== skillName)
        });
      }
    } catch (err) {
      toast.dismiss();
      console.error("Failed to append custom step:", err);
      toast.error("Failed to add skill milestone to roadmap.");
    }
  };

  if (loading) {
    return (
      <div className="h-full w-full flex items-center justify-center min-h-[50vh]">
        <div className="w-12 h-12 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
      </div>
    );
  }

  const hasTwinData = twin && twin.skills && twin.skills.length > 0;

  if (!hasTwinData) {
    return (
      <div className="max-w-2xl mx-auto py-10 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-alert/10 border border-alert/20 flex items-center justify-center text-alert mx-auto">
          <Award className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-white">Resume Required for Skill Analysis</h2>
        <p className="text-gray-400 max-w-md mx-auto text-sm">
          Please upload your resume to generate skills benchmarks before launching the skill gap analytics.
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

  return (
    <div className="space-y-8 stagger-in pb-16">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-white flex items-center gap-2">
          <span>Skill Gap Analysis</span>
          <Sparkles className="w-5 h-5 text-accent-light" />
        </h1>
        <p className="text-gray-400 text-sm">
          Granular skill coverage alignment between your profile capabilities and target role requirements
        </p>
      </div>

      {/* Hero Stat Coverage Card */}
      {gapData && (
        <GlassCard hover={false} className="border border-white/5 p-8 relative overflow-hidden bg-gradient-to-br from-[#12112C] to-[#0B0A16]">
          <div className="absolute top-[-50px] right-[-50px] w-48 h-48 rounded-full bg-accent/5 blur-[50px] pointer-events-none"></div>

          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
            <div className="space-y-2 flex-1">
              <span className="text-[10px] font-bold text-accent-light uppercase tracking-widest leading-none">Compatibility Alignment</span>
              <h2 className="text-xl md:text-2xl font-extrabold text-white">
                You have <strong className="text-accent-light">{gapData.skill_coverage_pct}%</strong> of skills needed for <span className="text-primary-light">{twin.target_role || 'your target role'}</span>
              </h2>
              
              {/* Animated coverage bar */}
              <div className="w-full bg-white/5 h-3 rounded-full overflow-hidden border border-white/5 mt-4 max-w-2xl">
                <motion.div 
                  initial={{ width: '0%' }}
                  animate={{ width: `${gapData.skill_coverage_pct}%` }}
                  transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full bg-gradient-to-r from-primary to-accent"
                />
              </div>
            </div>

            <button
              onClick={() => navigate('/roadmap')}
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-primary to-accent text-white font-bold text-sm shadow-lg hover:brightness-110 flex items-center gap-2 cursor-pointer transition-all"
            >
              <span>Explore Roadmap Steps</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </GlassCard>
      )}

      {/* Two Columns List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Left Column: Verified Skills (Teal) */}
        <GlassCard hover={false} className="border border-white/5 p-6 flex flex-col justify-between min-h-[300px]">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-1.5 leading-none">
              <CheckCircle className="w-5 h-5 text-accent-light" />
              <span>Your Verified Skills</span>
            </h3>
            <p className="text-xs text-gray-400 mt-1">Strengths parsed from your resume that matches the market</p>
            
            <div className="flex flex-wrap gap-2.5 mt-6">
              {gapData?.strong_skills.map((skill, idx) => (
                <span 
                  key={idx} 
                  className="px-3 py-1.5 rounded-lg bg-accent/10 border border-accent/15 text-accent-light text-xs font-semibold hover:bg-accent/20 transition-all cursor-default"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </GlassCard>

        {/* Right Column: Skills to Learn (Coral + Hover Tooltip) */}
        <GlassCard hover={false} className="border border-white/5 p-6 flex flex-col justify-between min-h-[300px]">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-1.5 leading-none">
              <AlertCircle className="w-5 h-5 text-alert" />
              <span>Skills to Learn</span>
            </h3>
            <p className="text-xs text-gray-400 mt-1">High demand requirements missing in your twin profile</p>
            
            <div className="flex flex-wrap gap-3 mt-6">
              {gapData?.missing_skills.map((skill, idx) => {
                const isHovered = hoveredSkillIndex === idx;
                return (
                  <div
                    key={idx}
                    className="relative"
                    onMouseEnter={() => setHoveredSkillIndex(idx)}
                    onMouseLeave={() => setHoveredSkillIndex(null)}
                  >
                    {/* Pill Badge */}
                    <span className="px-3 py-1.5 rounded-lg bg-alert/10 border border-alert/15 text-alert text-xs font-semibold flex items-center gap-1.5 hover:bg-alert/15 transition-all cursor-default">
                      <span>{skill.name}</span>
                      <span className="px-1.5 py-0.5 rounded bg-alert/20 text-[9px] font-black uppercase text-alert leading-none">
                        Pri {skill.importance}
                      </span>
                    </span>

                    {/* Hover Tooltip (in-flow overlay trigger) */}
                    {isHovered && (
                      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-36 bg-[#161432] border border-white/10 p-2 rounded-xl shadow-2xl flex flex-col items-center gap-1.5 z-20 animate-fadeIn">
                        <span className="text-[9px] text-gray-400 font-bold text-center leading-tight">Missing benchmark</span>
                        <button
                          onClick={() => handleAddSkillToRoadmap(skill.name)}
                          className="w-full py-1.5 rounded-lg bg-primary text-white text-[10px] font-bold hover:bg-primary-light flex items-center justify-center gap-1 transition-all cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add to roadmap</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Recharts Bar Chart: Missing Skills demand */}
      <GlassCard hover={false} className="border border-white/5 p-6 flex flex-col justify-between">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-1.5 leading-none">
            <TrendingUp className="w-5 h-5 text-alert" />
            <span>Missing Skills Market Importance</span>
          </h3>
          <p className="text-xs text-gray-400 mt-1">Priority index ratings reflecting frequency requirements in target jobs</p>
        </div>

        <div className="w-full pt-6 h-80">
          {gapData && gapData.missing_skills.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={gapData.missing_skills.slice(0, 8)}
                margin={{ top: 20, right: 20, left: -25, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.04)" />
                <XAxis dataKey="name" stroke="#9CA3AF" fontSize={10} tickLine={false} />
                <YAxis stroke="#9CA3AF" fontSize={10} tickLine={false} domain={[0, 10]} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(15, 13, 35, 0.95)', 
                    borderColor: 'rgba(255, 255, 255, 0.08)',
                    borderRadius: '12px',
                    color: 'white'
                  }}
                />
                <Bar dataKey="importance" name="Market Priority" fill="#D85A30" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-gray-500">
              No matching data available.
            </div>
          )}
        </div>
      </GlassCard>

    </div>
  );
};

export default SkillGap;
