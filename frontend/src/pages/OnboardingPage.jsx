import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import GlassCard from '../components/UI/GlassCard';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Upload, FileText, Check, ArrowRight, User, Award, Brain, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';

const OnboardingPage = () => {
  const navigate = useNavigate();
  const { user, fetchTwin } = useAuth();
  
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [roleInput, setRoleInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  
  const [processing, setProcessing] = useState(false);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.full_name || '');
    }
  }, [user]);

  const suggestions = [
    "Frontend Engineer",
    "ML Engineer",
    "Backend Engineer",
    "Data Scientist",
    "Product Manager",
    "DevOps Engineer",
    "Full Stack Developer",
    "AI Engineer",
    "Cloud Solutions Architect",
    "UX/UI Designer"
  ];

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type === 'application/pdf') {
      setFile(droppedFile);
      toast.success(`Selected file: ${droppedFile.name}`);
    } else {
      toast.error("Only PDF files are supported.");
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
    } else {
      toast.error("Only PDF files are supported.");
    }
  };

  const handleNextStep = () => {
    if (step === 1 && !name.trim()) {
      toast.error("Please tell us your name.");
      return;
    }
    setStep(prev => prev + 1);
  };

  const handleBackStep = () => {
    setStep(prev => prev - 1);
  };

  const handleComplete = async () => {
    setProcessing(true);
    try {
      // 1. Upload resume if set
      if (file) {
        toast.loading("Analyzing your resume...", { id: "onboard_parse" });
        const formData = new FormData();
        formData.append('file', file);
        await api.post('/resume/upload', formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
        toast.dismiss("onboard_parse");
        toast.success("Resume parsed successfully!");
      }

      // 2. Update career twin dream/target role
      const roleToSave = roleInput.trim() || "Software Specialist";
      await api.put('/twin/', {
        target_role: roleToSave
      });

      // 3. Force context refresh of CareerTwin profile
      await fetchTwin();

      // Show completion state
      setCompleted(true);
      
      // Burst confetti
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 }
      });

      // Save onboarding flag in localStorage
      localStorage.setItem('skilltwin_onboarded', 'true');
      
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);

    } catch (err) {
      console.error("Onboarding setup failed:", err);
      toast.dismiss("onboard_parse");
      toast.error("Onboarding failed. Please retry.");
    } finally {
      setProcessing(false);
    }
  };

  // Animate steps sliding from right (x: 40 -> 0)
  const slideVariants = {
    hidden: { opacity: 0, x: 40 },
    visible: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -40 }
  };

  if (completed) {
    return (
      <div className="min-h-screen bg-[#070514] text-white flex flex-col items-center justify-center p-6">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          className="text-center space-y-4 max-w-md"
        >
          <div className="w-20 h-20 bg-primary/20 border border-primary/45 rounded-full flex items-center justify-center mx-auto text-primary-light shadow-[0_0_30px_rgba(83,74,183,0.4)]">
            <Brain className="w-10 h-10 animate-pulse" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">Your Career Twin is ready!</h1>
          <p className="text-gray-400 text-sm">
            Redirecting you to your career intelligence dashboard...
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070514] text-white flex flex-col items-center justify-center p-6">
      
      {/* Progress Dots Header */}
      <div className="w-full max-w-md flex justify-between items-center mb-8 px-4 shrink-0">
        <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Onboarding Wizard</span>
        <div className="flex gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                step === s ? 'bg-primary scale-125 shadow-[0_0_8px_#534ab7]' : 'bg-zinc-700'
              }`}
            />
          ))}
        </div>
      </div>

      <GlassCard hover={false} className="w-full max-w-md border border-white/5 p-8 flex flex-col relative overflow-hidden bg-black/30 min-h-[380px] justify-between">
        <div className="absolute top-[-50px] right-[-50px] w-48 h-48 rounded-full bg-primary/5 blur-[50px] pointer-events-none" />
        
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              variants={slideVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              transition={{ duration: 0.25 }}
              className="space-y-6 flex-1 flex flex-col justify-center"
            >
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <User className="w-6 h-6 text-primary-light" />
                  <span>Welcome to SkillTwin AI!</span>
                </h2>
                <p className="text-xs text-gray-400">
                  Let's start with your profile. Confirm how you'd like your career twin to address you.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Your Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Alex Professional"
                  className="glass-input py-3.5 px-4 rounded-xl text-sm"
                />
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              variants={slideVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              transition={{ duration: 0.25 }}
              className="space-y-6 flex-1 flex flex-col justify-center"
            >
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Upload className="w-6 h-6 text-primary-light" />
                  <span>Upload your resume</span>
                </h2>
                <p className="text-xs text-gray-400">
                  Upload a PDF resume to instantly extract skills and populate your twin. You can also skip this for now.
                </p>
              </div>

              {/* Drag-drop Zone */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`w-full min-h-[140px] rounded-2xl border border-dashed flex flex-col items-center justify-center p-4 transition-all relative ${
                  dragOver 
                    ? 'border-primary bg-primary/10 shadow-[0_0_15px_rgba(83,74,183,0.3)]' 
                    : 'border-white/10 bg-white/5 hover:border-white/20'
                }`}
              >
                <input
                  type="file"
                  id="resume-file"
                  accept=".pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                
                {file ? (
                  <div className="text-center space-y-2">
                    <FileText className="w-10 h-10 text-accent-light mx-auto animate-float" />
                    <div>
                      <p className="text-xs font-bold text-white max-w-[200px] truncate mx-auto">{file.name}</p>
                      <p className="text-[10px] text-gray-400">{(file.size / 1024).toFixed(0)} KB</p>
                    </div>
                    <button
                      onClick={() => setFile(null)}
                      className="text-[10px] text-alert hover:underline cursor-pointer font-semibold uppercase tracking-wider"
                    >
                      Clear file
                    </button>
                  </div>
                ) : (
                  <label htmlFor="resume-file" className="cursor-pointer text-center space-y-2 p-2 block w-full">
                    <Upload className="w-8 h-8 text-primary-light mx-auto" />
                    <div>
                      <p className="text-xs font-semibold text-white">Drag & drop resume PDF or click to browse</p>
                      <p className="text-[9px] text-gray-500">Supports PDF format up to 5MB</p>
                    </div>
                  </label>
                )}
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              variants={slideVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              transition={{ duration: 0.25 }}
              className="space-y-6 flex-1 flex flex-col justify-center"
            >
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Award className="w-6 h-6 text-primary-light" />
                  <span>Set your target role</span>
                </h2>
                <p className="text-xs text-gray-400">
                  What is your dream role? We will map custom skill gaps and learning roadmaps tailored to this role.
                </p>
              </div>

              <div className="flex flex-col gap-2 relative">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Dream Role</label>
                <input
                  type="text"
                  value={roleInput}
                  onChange={(e) => {
                    setRoleInput(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder="e.g. Senior Machine Learning Engineer"
                  className="glass-input py-3.5 px-4 rounded-xl text-sm"
                />

                {/* Suggestions Dropdown */}
                {showSuggestions && (
                  <div className="absolute top-[75px] left-0 right-0 bg-[#14122C] border border-white/5 rounded-xl max-h-[160px] overflow-y-auto z-20 shadow-2xl no-scrollbar">
                    {suggestions
                      .filter(s => s.toLowerCase().includes(roleInput.toLowerCase()))
                      .map((s, idx) => (
                        <div
                          key={idx}
                          onClick={() => {
                            setRoleInput(s);
                            setShowSuggestions(false);
                          }}
                          className="px-4 py-2 text-xs hover:bg-primary/20 text-gray-300 hover:text-white cursor-pointer transition-colors"
                        >
                          {s}
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer controls */}
        <div className="flex items-center justify-between border-t border-white/5 pt-4 mt-6 shrink-0 z-10">
          {step > 1 ? (
            <button
              onClick={handleBackStep}
              className="px-4 py-2.5 rounded-xl border border-white/5 bg-white/5 hover:bg-white/10 text-white font-bold text-xs cursor-pointer transition-all"
            >
              Back
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              onClick={handleNextStep}
              className="px-5 py-2.5 rounded-xl bg-primary text-white font-bold text-xs flex items-center gap-1.5 hover:brightness-110 active:scale-98 transition-all cursor-pointer shadow-md"
            >
              <span>Next</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={handleComplete}
              disabled={processing}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary to-accent text-white font-bold text-xs flex items-center gap-1.5 hover:brightness-110 active:scale-98 transition-all cursor-pointer shadow-[0_0_15px_rgba(83,74,183,0.5)]"
            >
              {processing ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <span>Create My Twin</span>
                  <Check className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          )}
        </div>
      </GlassCard>
    </div>
  );
};

export default OnboardingPage;
