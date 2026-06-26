import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import GlassCard from '../components/UI/GlassCard';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Upload, 
  FileText, 
  Check, 
  Loader2, 
  AlertCircle, 
  Briefcase, 
  Sparkles,
  ArrowRight,
  GraduationCap,
  FolderKanban
} from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';

const ResumeUpload = () => {
  const navigate = useNavigate();
  const { updateTwinState } = useAuth();
  
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState(null);
  
  // Progress flow states
  const [uploading, setUploading] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const [stepStates, setStepStates] = useState(['idle', 'idle', 'idle', 'idle']); // 'idle' | 'loading' | 'success'
  const [parsedResults, setParsedResults] = useState(null);

  const fileInputRef = useRef(null);

  const steps = [
    "Extracting text from PDF...",
    "Identifying skills and experience...",
    "Matching to job market...",
    "Building your Career Twin..."
  ];

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (selectedFile) => {
    if (selectedFile.type !== "application/pdf" && !selectedFile.name.endsWith('.pdf')) {
      toast.error("Only PDF files are supported.");
      return;
    }
    if (selectedFile.size > 5 * 1024 * 1024) {
      toast.error("File size must be under 5MB.");
      return;
    }
    setFile(selectedFile);
    toast.success(`Selected: ${selectedFile.name}`);
  };

  const triggerStepAnimations = () => {
    return new Promise((resolve) => {
      // Step 1: Loading
      setStepStates(['loading', 'idle', 'idle', 'idle']);
      setCurrentStep(0);

      // Step 2
      setTimeout(() => {
        setStepStates(['success', 'loading', 'idle', 'idle']);
        setCurrentStep(1);
      }, 600);

      // Step 3
      setTimeout(() => {
        setStepStates(['success', 'success', 'loading', 'idle']);
        setCurrentStep(2);
      }, 1200);

      // Step 4
      setTimeout(() => {
        setStepStates(['success', 'success', 'success', 'loading']);
        setCurrentStep(3);
      }, 1800);

      // Finish All Animations
      setTimeout(() => {
        setStepStates(['success', 'success', 'success', 'success']);
        resolve();
      }, 2400);
    });
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setParsedResults(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      // Start API request and step animations concurrently
      const [apiResponse] = await Promise.all([
        api.post('/resume/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        }),
        triggerStepAnimations()
      ]);

      // Set results and update Auth context CareerTwin global state
      setParsedResults(apiResponse.data);
      
      // Update global context so Dashboard / Matchers update dynamically
      try {
        const twinRes = await api.get('/twin/');
        updateTwinState(twinRes.data);
      } catch (err) {
        console.error("Failed to sync context twin:", err);
      }

      // Celebratory Confetti
      confetti({
        particleCount: 150,
        spread: 80,
        colors: ['#534AB7', '#1D9E75', '#ffffff']
      });

      toast.success("Resume parsed successfully!");

    } catch (err) {
      setUploading(false);
      setCurrentStep(-1);
      setStepStates(['idle', 'idle', 'idle', 'idle']);
      const errorMsg = err.response?.data?.detail || "Failed to process resume.";
      toast.error(errorMsg);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-6 space-y-8 stagger-in pb-16">
      <div>
        <h1 className="text-3xl font-extrabold text-white flex items-center gap-2">
          <span>Digital Career Twin Activation</span>
          <Sparkles className="w-6 h-6 text-accent" />
        </h1>
        <p className="text-gray-400 text-sm">
          Activate your Career Twin profile. Upload your resume to map skills, jobs, and certifications.
        </p>
      </div>

      <GlassCard hover={false} className="border border-white/5 p-8 relative overflow-hidden">
        <div className="absolute top-[-50px] right-[-50px] w-48 h-48 rounded-full bg-[#534AB7]/5 blur-[50px]"></div>

        {!uploading ? (
          <>
            {/* Drag & Drop Area */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current.click()}
              className={`w-full min-h-[220px] rounded-2xl flex flex-col items-center justify-center p-6 text-center transition-all cursor-pointer ${
                dragActive 
                  ? 'bg-[#534AB7]/10 scale-[1.01] border-2 border-primary' 
                  : file 
                    ? 'border-2 border-accent/40 bg-accent/5' 
                    : 'animated-dash-border'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".pdf"
                onChange={handleChange}
              />

              {file ? (
                <div className="space-y-4">
                  <div className="w-14 h-14 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center text-accent-light mx-auto">
                    <FileText className="w-7 h-7" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white max-w-[280px] truncate mx-auto">{file.name}</p>
                    <p className="text-xs text-gray-400 mt-1">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setFile(null); }}
                    className="text-xs font-bold text-alert hover:underline"
                  >
                    Remove and pick another
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 mx-auto">
                    <Upload className="w-7 h-7" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Drag and drop your resume here</p>
                    <p className="text-xs text-gray-400 mt-1">Accepts PDF files only (Max 5MB)</p>
                  </div>
                  <button
                    type="button"
                    className="text-xs font-bold text-primary-light hover:underline"
                  >
                    Or browse local drives
                  </button>
                </div>
              )}
            </div>

            {file && (
              <button
                onClick={handleUpload}
                className="w-full mt-6 py-4 rounded-xl bg-gradient-to-r from-primary to-accent text-white font-bold text-sm shadow-lg shadow-primary/20 hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Initialize AI Parsing</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </>
        ) : (
          /* Staggered Step Progress Trackers */
          <div className="w-full py-6 space-y-6">
            <h3 className="text-md font-bold text-white mb-4 px-2">Twin compilation pipeline:</h3>
            <div className="space-y-4">
              {steps.map((stepText, idx) => {
                const state = stepStates[idx];
                return (
                  <div 
                    key={idx} 
                    className={`flex items-center gap-4 p-3.5 rounded-xl border transition-all ${
                      state === 'loading' 
                        ? 'bg-primary/10 border-primary/30' 
                        : state === 'success' 
                          ? 'bg-accent/5 border-accent/10' 
                          : 'bg-white/5 border-white/5 opacity-50'
                    }`}
                  >
                    {state === 'loading' && (
                      <Loader2 className="w-5 h-5 text-primary-light animate-spin" />
                    )}
                    {state === 'success' && (
                      <div className="w-5 h-5 rounded-full bg-accent/25 flex items-center justify-center text-accent-light">
                        <Check className="w-3.5 h-3.5" />
                      </div>
                    )}
                    {state === 'idle' && (
                      <div className="w-5 h-5 rounded-full border border-white/20" />
                    )}
                    <span className={`text-sm font-semibold ${
                      state === 'loading' 
                        ? 'text-white' 
                        : state === 'success' 
                          ? 'text-gray-300' 
                          : 'text-gray-500'
                    }`}>
                      {stepText}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </GlassCard>

      {/* Spring Animated Results Card Sliding Up from Bottom */}
      <AnimatePresence>
        {parsedResults && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: "spring", stiffness: 80, damping: 15 }}
            className="w-full"
          >
            <GlassCard hover={false} className="border border-white/10 bg-gradient-to-br from-[#14122C] to-[#0E0D24] p-8 space-y-6 relative overflow-hidden">
              <div className="absolute top-[-50px] left-[-50px] w-48 h-48 rounded-full bg-accent/5 blur-[50px] pointer-events-none"></div>
              
              <div className="flex justify-between items-start gap-4 border-b border-white/5 pb-4">
                <div>
                  <h2 className="text-2xl font-extrabold text-white">{parsedResults.name || "Career Twin Activated"}</h2>
                  <p className="text-xs text-gray-400 mt-0.5">{parsedResults.email}</p>
                </div>
                <div className="px-3.5 py-1.5 rounded-xl bg-accent/15 border border-accent/20 text-accent-light text-xs font-bold uppercase tracking-wider">
                  {parsedResults.experience_years} Years Exp
                </div>
              </div>

              {/* Skills Pills */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-gray-400 uppercase tracking-widest block">Core Skills Identified</span>
                <div className="flex flex-wrap gap-2">
                  {parsedResults.skills.map((skill, idx) => (
                    <span key={idx} className="px-2.5 py-1 rounded-md bg-primary/10 border border-primary/20 text-primary-light text-xs font-semibold">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Education List */}
              {parsedResults.education && parsedResults.education.length > 0 && (
                <div className="space-y-3 pt-2">
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-widest block">Education</span>
                  {parsedResults.education.map((edu, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs leading-normal">
                      <GraduationCap className="w-4 h-4 text-primary-light shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-white">{edu.degree}</p>
                        <p className="text-gray-400">{edu.institution} • {edu.year}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Projects Summary */}
              {parsedResults.projects && parsedResults.projects.length > 0 && (
                <div className="space-y-3 pt-2">
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-widest block">Projects Analyzed</span>
                  <div className="flex items-center gap-2.5 text-xs text-gray-300">
                    <FolderKanban className="w-4.5 h-4.5 text-accent-light shrink-0" />
                    <span>Mapped <strong>{parsedResults.projects.length}</strong> project nodes to career matching categories.</span>
                  </div>
                </div>
              )}

              {/* CTA Navigation to Dashboard */}
              <button
                onClick={() => navigate('/dashboard')}
                className="w-full mt-6 py-4 rounded-xl bg-gradient-to-r from-primary to-accent text-white font-extrabold text-sm shadow-xl shadow-primary/25 hover:brightness-110 flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Initialize Dashboard Navigation</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>

      <GlassCard hover={false} className="border border-white/5 text-gray-400 text-xs leading-normal flex gap-4 items-start">
        <AlertCircle className="w-5 h-5 text-primary-light shrink-0" />
        <div className="space-y-1">
          <p className="font-bold text-white font-sans">Document Parsing Guidelines</p>
          <p>
            For best results, upload clean, text-based resumes. Image scans are supported through standard classification fallbacks but might lack precise text tokens.
          </p>
        </div>
      </GlassCard>
    </div>
  );
};

export default ResumeUpload;
