import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import GlassCard from '../components/UI/GlassCard';
import ProgressRing from '../components/UI/ProgressRing';
import EmptyState from '../components/UI/EmptyState';
import { 
  Briefcase, 
  MapPin, 
  DollarSign, 
  CheckCircle, 
  AlertTriangle,
  ArrowRight,
  Search,
  Sparkles,
  ChevronLeft,
  GraduationCap
} from 'lucide-react';
import toast from 'react-hot-toast';

const JobMatcher = () => {
  const navigate = useNavigate();
  const { twin } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [matches, setMatches] = useState([]);
  
  // Filters
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [minMatchFilter, setMinMatchFilter] = useState(0);
  
  // Selected active job for inline in-flow overlay detail
  const [selectedJobMatch, setSelectedJobMatch] = useState(null);

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        setLoading(true);
        const res = await api.get('/jobs/matches');
        setMatches(res.data);
      } catch (err) {
        console.error("Failed to load matches:", err);
        toast.error("Could not fetch vector job matches.");
      } finally {
        setLoading(false);
      }
    };

    fetchMatches();
  }, []);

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
          <Briefcase className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-white">Resume Required for Vector Matching</h2>
        <p className="text-gray-400 max-w-md mx-auto text-sm">
          Please upload your resume to generate skills benchmarks before launching the job matching engine.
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

  // Filter listings
  const filteredMatches = matches.filter(m => {
    // Category filter
    const matchesCategory = 
      categoryFilter === 'All' || 
      m.title.toLowerCase().includes(categoryFilter.toLowerCase()) || 
      (categoryFilter === 'DevOps' && m.title.toLowerCase().includes('devops')) ||
      (categoryFilter === 'Data Science' && (m.title.toLowerCase().includes('data') || m.title.toLowerCase().includes('analyst')));
      
    // Match percentage filter
    const matchesScore = m.score >= minMatchFilter;
    
    return matchesCategory && matchesScore;
  });

  const categoriesList = ['All', 'Frontend', 'Backend', 'DevOps', 'Data Science', 'ML', 'AI', 'UX Designer'];

  return (
    <div className="space-y-8 stagger-in pb-16">
      
      {/* Detail In-Flow Overlay (Full Job details + Description) */}
      {selectedJobMatch ? (
        <div className="w-full min-h-[600px] glass-panel border border-white/10 rounded-3xl p-8 flex flex-col justify-between stagger-in relative">
          <div className="absolute top-[-50px] right-[-50px] w-48 h-48 rounded-full bg-primary/5 blur-[50px]"></div>

          <div className="space-y-6">
            {/* Back Button */}
            <button
              onClick={() => setSelectedJobMatch(null)}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/10 text-white flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back to Listings</span>
            </button>

            {/* Header Details */}
            <div className="flex flex-col md:flex-row justify-between items-start gap-4 border-b border-white/5 pb-6">
              <div>
                <h2 className="text-2xl font-black text-white">{selectedJobMatch.title}</h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2 text-sm text-gray-400 font-medium">
                  <span className="text-white font-bold">{selectedJobMatch.company}</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {selectedJobMatch.location}
                  </span>
                  {selectedJobMatch.salary_range && (
                    <span className="flex items-center gap-1 text-accent-light">
                      <DollarSign className="w-3.5 h-3.5" />
                      {selectedJobMatch.salary_range}
                    </span>
                  )}
                </div>
              </div>

              <div className="shrink-0">
                <ProgressRing score={selectedJobMatch.score} size={85} strokeWidth={6} />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-white uppercase tracking-widest">Job Description</h4>
              <p className="text-sm text-gray-300 leading-relaxed max-w-4xl">
                {selectedJobMatch.description}
              </p>
            </div>

            {/* Skills Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
              {/* Matched skills */}
              <div className="p-5 rounded-2xl bg-accent/5 border border-accent/10 space-y-3">
                <h5 className="text-xs font-bold text-accent-light uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4" />
                  <span>Matching Skills ({selectedJobMatch.matched_skills.length})</span>
                </h5>
                <div className="flex flex-wrap gap-2">
                  {selectedJobMatch.matched_skills.map((s, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-md bg-accent/15 border border-accent/20 text-accent-light text-[11px] font-semibold">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {/* Missing skills */}
              <div className="p-5 rounded-2xl bg-alert/5 border border-alert/10 space-y-3">
                <h5 className="text-xs font-bold text-alert uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Missing Gaps ({selectedJobMatch.missing_skills.length})</span>
                </h5>
                <div className="flex flex-wrap gap-2">
                  {selectedJobMatch.missing_skills.map((s, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-md bg-alert/15 border border-alert/20 text-alert text-[11px] font-semibold">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* CTA: Start Learning Missing Skills */}
          {selectedJobMatch.missing_skills.length > 0 && (
            <button
              onClick={() => navigate('/roadmap')}
              className="w-full mt-10 py-4 rounded-xl bg-gradient-to-r from-primary to-accent text-white font-extrabold text-sm shadow-xl shadow-primary/25 hover:brightness-110 flex items-center justify-center gap-2 cursor-pointer"
            >
              <GraduationCap className="w-5 h-5" />
              <span>Start Learning Missing Skills</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        /* Listings Panel */
        <>
          {/* Header */}
          <div>
            <h1 className="text-3xl font-extrabold text-white flex items-center gap-2">
              <span>Job Match Engine</span>
              <Sparkles className="w-5 h-5 text-accent-light" />
            </h1>
            <p className="text-gray-400 text-sm">
              Vector representation matching analyzing your Digital Twin alignments against market specifications
            </p>
          </div>

          {/* Filters Bar */}
          <div className="glass-panel p-5 rounded-2xl border border-white/5 flex flex-wrap gap-6 items-center justify-between">
            {/* Category filter */}
            <div className="flex items-center gap-3 overflow-x-auto scrollbar-none py-1">
              {categoriesList.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    categoryFilter === cat 
                      ? 'bg-primary text-white shadow-md' 
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Min match percentage filter */}
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Min Match: {minMatchFilter}%</span>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={minMatchFilter}
                onChange={(e) => setMinMatchFilter(parseInt(e.target.value))}
                className="w-32 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
              />
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredMatches.length > 0 ? (
              filteredMatches.map((match) => (
                <GlassCard
                  key={match.job_id}
                  hover={true}
                  onClick={() => setSelectedJobMatch(match)}
                  className="border border-white/5 p-6 flex flex-col justify-between h-72 group relative overflow-hidden"
                >
                  {/* Score colored left boundary */}
                  <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                    match.score >= 80 ? 'bg-accent' : match.score >= 60 ? 'bg-yellow-500' : 'bg-alert'
                  }`} />

                  {/* Header Row */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Company Avatar Initial */}
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-primary-dark flex items-center justify-center font-bold text-white shrink-0">
                        {match.company.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-white text-sm truncate leading-tight group-hover:text-primary-light transition-colors">
                          {match.title}
                        </h4>
                        <p className="text-[11px] text-gray-400 truncate mt-0.5">{match.company}</p>
                      </div>
                    </div>
                    {/* Ring progress */}
                    <div className="shrink-0 scale-[0.85] origin-top-right">
                      <ProgressRing score={match.score} size={60} strokeWidth={5} animate={false} />
                    </div>
                  </div>

                  {/* Details */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-[11px] text-gray-500 font-semibold">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {match.location}
                    </span>
                    {match.salary_range && (
                      <span className="flex items-center gap-0.5 text-accent-light">
                        <DollarSign className="w-3.5 h-3.5" />
                        {match.salary_range}
                      </span>
                    )}
                  </div>

                  {/* Skills lists */}
                  <div className="space-y-2.5 pt-2">
                    {/* Matching skills preview */}
                    <div className="flex items-center gap-1.5 overflow-hidden">
                      <span className="text-[9px] font-bold text-accent-light uppercase shrink-0">Matched:</span>
                      <div className="flex gap-1.5 overflow-hidden truncate">
                        {match.matched_skills.slice(0, 3).map((s, idx) => (
                          <span key={idx} className="px-2 py-0.5 rounded bg-accent/10 border border-accent/15 text-accent-light text-[9px] font-medium shrink-0">
                            {s}
                          </span>
                        ))}
                        {match.matched_skills.length > 3 && (
                          <span className="text-[9px] text-gray-500 font-bold">+{match.matched_skills.length - 3}</span>
                        )}
                      </div>
                    </div>

                    {/* Missing skills preview */}
                    <div className="flex items-center gap-1.5 overflow-hidden">
                      <span className="text-[9px] font-bold text-alert uppercase shrink-0">Gaps:</span>
                      <div className="flex gap-1.5 overflow-hidden truncate">
                        {match.missing_skills.slice(0, 3).map((s, idx) => (
                          <span key={idx} className="px-2 py-0.5 rounded bg-alert/10 border border-alert/15 text-alert text-[9px] font-medium shrink-0">
                            {s}
                          </span>
                        ))}
                        {match.missing_skills.length > 3 && (
                          <span className="text-[9px] text-gray-500 font-bold">+{match.missing_skills.length - 3}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* CTA link details */}
                  <button className="w-full mt-4 py-2 bg-white/5 group-hover:bg-primary/10 border border-white/5 group-hover:border-primary/20 text-xs text-gray-400 group-hover:text-white font-bold rounded-xl transition-all cursor-pointer">
                    Inspect Alignment
                  </button>
                </GlassCard>
              ))
            ) : (
              <div className="col-span-full py-4">
                <EmptyState
                  title="No Matching Jobs Found"
                  message="Try relaxing your filters or decreasing the minimum match threshold to discover more listings."
                  actionText="Reset Filters"
                  onAction={() => {
                    setCategoryFilter('All');
                    setMinMatchFilter(0);
                  }}
                  icon={Briefcase}
                />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default JobMatcher;
