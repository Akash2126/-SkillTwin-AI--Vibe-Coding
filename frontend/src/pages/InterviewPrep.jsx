import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import GlassCard from '../components/UI/GlassCard';
import { motion, AnimatePresence } from 'framer-motion';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { 
  GraduationCap, 
  ArrowLeft, 
  ArrowRight, 
  Check, 
  Sparkles, 
  Eye,
  Star,
  Award,
  Zap,
  Shuffle,
  RefreshCw,
  MessageSquare
} from 'lucide-react';
import toast from 'react-hot-toast';

const InterviewPrep = () => {
  const navigate = useNavigate();
  const { twin } = useAuth();
  
  // Game states: 'setup' | 'loading' | 'practice' | 'results'
  const [step, setStep] = useState('setup');
  
  // Setup inputs
  const [role, setRole] = useState('');
  const [level, setLevel] = useState('Mid');
  const [selectedSkills, setSelectedSkills] = useState([]);
  
  // Flashcard states
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [loading, setLoading] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  
  // Mock interview states
  const [mockMode, setMockMode] = useState(false);
  const [userAnswer, setUserAnswer] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evalStream, setEvalStream] = useState('');

  // Sync setup with user twin details
  useEffect(() => {
    if (twin) {
      if (twin.target_role) setRole(twin.target_role);
      else if (twin.job_title) setRole(twin.job_title);
      
      if (twin.experience_level) {
        const lvl = twin.experience_level.toLowerCase();
        if (lvl.includes('junior') || lvl.includes('entry')) setLevel('Junior');
        else if (lvl.includes('senior')) setLevel('Senior');
        else setLevel('Mid');
      }
      
      if (twin.skills) {
        setSelectedSkills(twin.skills);
      }
    }
  }, [twin]);

  const handleToggleSkill = (skill) => {
    setSelectedSkills(prev => 
      prev.includes(skill) 
        ? prev.filter(s => s !== skill) 
        : [...prev, skill]
    );
  };

  const handleGenerateQuestions = async () => {
    if (!role.trim()) {
      toast.error("Please enter a target role.");
      return;
    }
    
    setStep('loading');
    setLoading(true);
    setIsFlipped(false);
    setCurrentIndex(0);
    setMockMode(false);
    setUserAnswer('');
    setEvalStream('');
    
    try {
      const res = await api.post('/interview/generate', {
        role: role.trim(),
        level,
        skills: selectedSkills
      });
      setQuestions(res.data);
      setStep('practice');
      toast.success("AI generated 10 target questions!");
    } catch (err) {
      console.error("Failed to generate questions:", err);
      toast.error("Error generating questions. Loaded fallbacks instead.");
      try {
        const res = await api.get('/interview/cards');
        setQuestions(res.data);
        setStep('practice');
      } catch (innerErr) {
        toast.error("Failed to load deck.");
        setStep('setup');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
  };

  const handleRateCard = async (rating) => {
    const activeCard = questions[currentIndex];
    if (!activeCard) return;
    
    // Optimistically update rating locally
    setQuestions(prev => prev.map((q, i) => i === currentIndex ? { ...q, user_rating: rating } : q));
    
    try {
      await api.patch(`/interview/card/${activeCard.id}/rate`, {
        user_rating: rating
      });
      toast.success(`Evaluated as ${rating} Star${rating > 1 ? 's' : ''}`);
    } catch (err) {
      console.error("Failed to submit rating:", err);
      toast.error("Failed to save evaluation to database.");
    }
  };

  const handleMockSubmit = async () => {
    if (!userAnswer.trim() || evaluating) return;
    setEvaluating(true);
    setEvalStream('');
    
    try {
      let mockSessionId = localStorage.getItem('interview_mock_session_id');
      if (!mockSessionId) {
        const res = await api.post('/coach/session', { session_name: "Interview Simulation" });
        mockSessionId = res.data.id;
        localStorage.setItem('interview_mock_session_id', mockSessionId);
      }
      
      const activeCard = questions[currentIndex];
      const promptText = `[Interview Evaluation Simulation]
Question: "${activeCard.question}"
Candidate Answer: "${userAnswer.trim()}"

Please evaluate this answer. Return a score from 1 to 10 and a concise, specific improvement tip of 2 sentences.`;

      const token = localStorage.getItem('skilltwin_token');
      const response = await fetch(`/api/coach/chat/${mockSessionId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({ content: promptText })
      });

      if (!response.ok) throw new Error("Mock evaluation request failed.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let done = false;
      let accumulated = "";

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: !done });
          accumulated += chunk;
          setEvalStream(accumulated);
        }
      }
    } catch (err) {
      console.error("Mock Interview Evaluation error:", err);
      toast.error("Failed to stream answer evaluation.");
    } finally {
      setEvaluating(false);
    }
  };

  const handleNext = () => {
    setIsFlipped(false);
    setUserAnswer('');
    setEvalStream('');
    
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      setStep('results');
    }
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setUserAnswer('');
    setEvalStream('');
    
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleRestart = () => {
    // Keep current set of questions, reset indexes and ratings
    setQuestions(prev => prev.map(q => ({ ...q, user_rating: null })));
    setCurrentIndex(0);
    setIsFlipped(false);
    setMockMode(false);
    setUserAnswer('');
    setEvalStream('');
    setStep('practice');
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    await handleGenerateQuestions();
    setRegenerating(false);
  };

  // Compute stats for results screen
  const ratedCards = questions.filter(q => q.user_rating !== null);
  const avgScore = ratedCards.length > 0 
    ? (ratedCards.reduce((acc, q) => acc + q.user_rating, 0) / ratedCards.length).toFixed(1)
    : '0.0';

  // Format Recharts Donut data
  const easyCount = questions.filter(q => q.difficulty === 'Easy').length;
  const medCount = questions.filter(q => q.difficulty === 'Medium').length;
  const hardCount = questions.filter(q => q.difficulty === 'Hard').length;
  
  const difficultyData = [
    { name: 'Easy', value: easyCount || 1, color: '#1D9E75' },
    { name: 'Medium', value: medCount || 1, color: '#F59E0B' },
    { name: 'Hard', value: hardCount || 1, color: '#D85A30' }
  ].filter(d => (easyCount || medCount || hardCount) ? (questions.filter(q => q.difficulty === d.name).length > 0) : true);

  const hasTwinData = twin && twin.skills && twin.skills.length > 0;

  if (!hasTwinData) {
    return (
      <div className="max-w-2xl mx-auto py-10 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-alert/10 border border-alert/20 flex items-center justify-center text-alert mx-auto">
          <GraduationCap className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-white">Profile Customization Required</h2>
        <p className="text-gray-400 max-w-md mx-auto text-sm">
          Please upload your resume first to setup your career credentials before accessing AI Interview Prep.
        </p>
        <button
          onClick={() => navigate('/resume')}
          className="px-6 py-3 rounded-xl font-bold bg-primary text-white hover:brightness-110 active:scale-98 transition-all flex items-center justify-center gap-2 mx-auto cursor-pointer"
        >
          <span>Go to Resume Upload</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8 stagger-in pb-10">
      {/* 3D Flipping CSS Styling */}
      <style>{`
        .card-container {
          perspective: 1500px;
        }
        .card-inner {
          position: relative;
          width: 100%;
          transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
          transform-style: preserve-3d;
        }
        .card-inner.flipped {
          transform: rotateY(180deg);
        }
        .card-front, .card-back {
          position: absolute;
          width: 100%;
          height: 100%;
          backface-visibility: hidden;
          border-radius: 24px;
        }
        .card-back {
          transform: rotateY(180deg);
        }
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .animate-spin-icon {
          animation: spin 0.8s linear infinite;
        }
        .spin-hover:hover .shuffle-icon {
          animation: spin 0.6s ease-in-out;
        }
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        .eval-cursor::after {
          content: '▋';
          display: inline-block;
          margin-left: 2px;
          animation: blink 0.8s infinite;
          color: #1d9e75;
        }
      `}</style>

      {/* SETUP STEP */}
      {step === 'setup' && (
        <GlassCard hover={false} className="p-6 border border-white/5 space-y-6">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Award className="w-6 h-6 text-primary-light" />
              <span>Configure AI Interview prep</span>
            </h2>
            <p className="text-xs text-gray-400">
              Customize targeted questions to align with your role profile, experience level, and verified competencies.
            </p>
          </div>

          <div className="space-y-4">
            {/* Target Role input */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-gray-400">Target Role</label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Senior Frontend Engineer"
                className="glass-input py-3 px-4 rounded-xl text-sm"
              />
            </div>

            {/* Level Select buttons */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-gray-400">Experience Level</label>
              <div className="grid grid-cols-3 gap-3">
                {['Junior', 'Mid', 'Senior'].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevel(lvl)}
                    className={`py-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      level === lvl
                        ? 'bg-primary/20 text-white border-primary shadow-sm'
                        : 'border-white/5 bg-white/5 text-gray-400 hover:text-white'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Skill Area selectors */}
            {twin.skills && twin.skills.length > 0 && (
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-gray-400">Skills focus (Toggle to Select)</label>
                <div className="flex flex-wrap gap-2">
                  {twin.skills.map((skill, idx) => {
                    const isSelected = selectedSkills.includes(skill);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleToggleSkill(skill)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-accent/20 border-accent text-white'
                            : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'
                        }`}
                      >
                        {skill}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handleGenerateQuestions}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white font-bold text-sm shadow-md hover:brightness-110 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Zap className="w-4 h-4 text-accent-light" />
            <span>Generate Questions</span>
          </button>
        </GlassCard>
      )}

      {/* LOADING STEP */}
      {step === 'loading' && (
        <GlassCard hover={false} className="p-12 border border-white/5 text-center flex flex-col items-center justify-center gap-6 min-h-[300px]">
          <div className="relative flex items-center justify-center">
            <div className="w-16 h-16 rounded-full border-4 border-primary/10 border-t-primary animate-spin" />
            <Sparkles className="w-6 h-6 text-accent-light absolute animate-pulse" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white">Assembling custom interview cards...</h3>
            <p className="text-xs text-gray-400 max-w-xs">
              Gemini is tailoring 10 interview questions covering technical specs and behavioral methodologies.
            </p>
          </div>
        </GlassCard>
      )}

      {/* PRACTICE STEP */}
      {step === 'practice' && questions.length > 0 && (
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setStep('setup')}
              className="text-xs font-semibold text-gray-400 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Modify Setup</span>
            </button>
            <span className="text-xs text-accent-light font-bold flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" />
              <span>{level} {role}</span>
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden shrink-0">
            <div 
              className="bg-primary h-full transition-all duration-300"
              style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
            />
          </div>

          {/* 3D Card Box */}
          <div className="card-container w-full h-[320px] shrink-0">
            <div className={`card-inner h-full ${isFlipped ? 'flipped' : ''}`}>
              
              {/* Card Front (Question) */}
              <div className="card-front border border-white/5 bg-[#14122C]/40 backdrop-blur-xl shadow-2xl p-6 flex flex-col justify-between overflow-hidden">
                <div className="absolute top-[-50px] right-[-50px] w-48 h-48 rounded-full bg-primary/5 blur-[50px] pointer-events-none" />
                
                {/* Badges row */}
                <div className="flex justify-between items-center w-full relative z-10">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    questions[currentIndex].type === 'Behavioral' 
                      ? 'bg-purple-950/40 text-purple-400 border border-purple-500/20'
                      : 'bg-teal-950/40 text-teal-400 border border-teal-500/20'
                  }`}>
                    {questions[currentIndex].type || 'Technical'}
                  </span>
                  
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    questions[currentIndex].difficulty === 'Easy'
                      ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-500/20'
                      : questions[currentIndex].difficulty === 'Hard'
                      ? 'bg-rose-950/40 text-rose-400 border border-rose-500/20'
                      : 'bg-amber-950/40 text-amber-400 border border-amber-500/20'
                  }`}>
                    {questions[currentIndex].difficulty || 'Medium'}
                  </span>
                </div>

                {/* Question content */}
                <div className="text-center py-2 relative z-10 px-4">
                  <h3 className="text-lg font-bold text-white leading-relaxed">
                    {questions[currentIndex].question}
                  </h3>
                </div>

                {/* Flip callout */}
                <div 
                  onClick={handleFlip}
                  className="flex items-center justify-center gap-1.5 text-xs text-gray-400 hover:text-white font-semibold cursor-pointer py-1 relative z-10 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Reveal Ideal Answer</span>
                </div>

                {/* Card index */}
                <div className="absolute bottom-3 right-5 text-[9px] font-bold text-gray-500">
                  Q{currentIndex + 1} OF {questions.length}
                </div>
              </div>

              {/* Card Back (Answer) */}
              <div className="card-back border border-white/5 bg-[#14122C]/70 backdrop-blur-xl shadow-2xl p-6 flex flex-col justify-between overflow-hidden">
                <div className="absolute top-[-50px] right-[-50px] w-48 h-48 rounded-full bg-accent/5 blur-[50px] pointer-events-none" />

                {/* Header */}
                <div className="flex justify-between items-center w-full relative z-10">
                  <span className="px-2.5 py-1 rounded-full bg-accent/15 border border-accent/20 text-accent-light text-[10px] font-bold uppercase tracking-wider">
                    Ideal Answer
                  </span>
                  <div 
                    onClick={handleFlip}
                    className="text-xs font-semibold text-gray-400 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <span>Question</span>
                    <ArrowLeft className="w-3 h-3" />
                  </div>
                </div>

                {/* Ideal answer content */}
                <div className="flex-1 py-3 text-sm text-gray-200 leading-relaxed overflow-y-auto pr-1 relative z-10 mt-2">
                  {questions[currentIndex].ideal_answer.split('\n').map((line, lIdx) => (
                    <p key={lIdx} className={lIdx > 0 ? 'mt-2' : ''}>{line}</p>
                  ))}
                </div>

                {/* star ratings row */}
                <AnimatePresence>
                  {isFlipped && (
                    <motion.div
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex flex-col items-center gap-1 border-t border-white/5 pt-3 relative z-10 shrink-0"
                    >
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">Self-evaluation score:</span>
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => {
                          const activeRating = questions[currentIndex].user_rating;
                          const isLit = star <= activeRating;
                          return (
                            <button
                              key={star}
                              onClick={() => handleRateCard(star)}
                              className="focus:outline-none transition-transform active:scale-90 hover:scale-110 cursor-pointer"
                            >
                              <Star 
                                className={`w-5 h-5 transition-colors ${
                                  isLit 
                                    ? 'text-amber-400 fill-amber-400' 
                                    : 'text-zinc-500 hover:text-amber-300'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Card index */}
                <div className="absolute bottom-3 right-5 text-[9px] font-bold text-gray-500">
                  Q{currentIndex + 1} OF {questions.length}
                </div>
              </div>

            </div>
          </div>

          {/* Toggle Mock Interview Mode */}
          <div className="bg-white/5 border border-white/5 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-primary-light" />
                <span className="text-xs font-bold text-white">⚡ Mock Interview Evaluation Mode</span>
              </div>
              <button
                type="button"
                onClick={() => setMockMode(!mockMode)}
                className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition-all cursor-pointer ${
                  mockMode 
                    ? 'bg-primary text-white' 
                    : 'bg-zinc-800 text-zinc-500'
                }`}
              >
                {mockMode ? "ON" : "OFF"}
              </button>
            </div>

            {mockMode && (
              <div className="space-y-3 mt-2 stagger-in">
                <p className="text-[11px] text-gray-400">
                  Type your verbal response to check structural alignment. Gemini will output a score out of 10 and tips.
                </p>
                <textarea
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  placeholder="Type your response to the question here..."
                  disabled={evaluating}
                  rows={3}
                  className="w-full glass-input py-2 px-3 rounded-xl text-xs"
                />
                
                <div className="flex justify-end">
                  <button
                    onClick={handleMockSubmit}
                    disabled={evaluating || !userAnswer.trim()}
                    className="px-4 py-2 bg-accent hover:brightness-110 text-white rounded-lg text-xs font-bold transition-all disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    {evaluating ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Evaluating...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Submit Response</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Stream Evaluation Result */}
                {evalStream && (
                  <div className="p-3.5 rounded-xl bg-zinc-900/90 border border-white/5 text-xs leading-relaxed text-gray-200 mt-2">
                    <span className="font-bold text-accent block mb-1">AI Evaluation Analysis:</span>
                    <p className={evaluating ? 'eval-cursor' : ''}>
                      {evalStream}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center justify-between shrink-0">
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="px-4 py-2.5 rounded-xl border border-white/5 bg-white/5 hover:bg-white/10 text-white font-bold text-xs flex items-center gap-1.5 disabled:opacity-30 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Prev Question</span>
            </button>

            <button
              onClick={handleNext}
              className="px-4 py-2.5 rounded-xl bg-primary text-white font-bold text-xs flex items-center gap-1.5 hover:brightness-110 transition-all cursor-pointer"
            >
              <span>{currentIndex === questions.length - 1 ? 'View Results' : 'Next Question'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* RESULTS STEP */}
      {step === 'results' && (
        <GlassCard hover={false} className="p-6 border border-white/5 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mx-auto">
              <Award className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-white">Deck Performance Analysis</h2>
            <p className="text-xs text-gray-400">
              Completed practicing interview session cards for <strong className="text-white">{role}</strong>.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            {/* Chart */}
            <div className="h-[200px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={difficultyData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {difficultyData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#14122C', 
                      borderColor: 'rgba(255,255,255,0.08)',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '11px'
                    }} 
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Score Stats */}
            <div className="space-y-4">
              {/* Average Rating Badge */}
              <div className="bg-white/5 border border-white/5 rounded-2xl p-4 flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Average Self-Score</span>
                <span className="text-3xl font-extrabold text-amber-400 flex items-center gap-1">
                  <span>{avgScore}</span>
                  <Star className="w-6 h-6 fill-amber-400" />
                </span>
                <span className="text-[9px] text-gray-500 font-semibold mt-1">based on {ratedCards.length} rated answers</span>
              </div>

              {/* Difficulty indicators */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs px-1">
                  <span className="text-gray-400 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Easy questions:
                  </span>
                  <span className="font-bold text-white">{easyCount}</span>
                </div>
                <div className="flex justify-between text-xs px-1">
                  <span className="text-gray-400 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Medium questions:
                  </span>
                  <span className="font-bold text-white">{medCount}</span>
                </div>
                <div className="flex justify-between text-xs px-1">
                  <span className="text-gray-400 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> Hard questions:
                  </span>
                  <span className="font-bold text-white">{hardCount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="grid grid-cols-2 gap-4 border-t border-white/5 pt-4">
            <button
              onClick={handleRestart}
              className="py-3 rounded-xl border border-white/5 bg-white/5 hover:bg-white/10 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Practice Again</span>
            </button>

            <button
              onClick={handleRegenerate}
              disabled={regenerating}
              className="py-3 rounded-xl bg-primary text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all hover:brightness-110 spin-hover"
            >
              {regenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Regenerating...</span>
                </>
              ) : (
                <>
                  <Shuffle className="w-4 h-4 shuffle-icon" />
                  <span>Regenerate Deck</span>
                </>
              )}
            </button>
          </div>
        </GlassCard>
      )}
    </div>
  );
};

export default InterviewPrep;
