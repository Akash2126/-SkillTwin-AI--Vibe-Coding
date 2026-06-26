import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Sparkles, 
  ArrowRight, 
  Cpu, 
  Briefcase, 
  CheckCircle2, 
  TrendingUp,
  MessageSquare,
  Milestone
} from 'lucide-react';

const LandingPage = () => {
  const navigate = useNavigate();

  const handleGetStarted = () => {
    navigate('/auth');
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 100 } }
  };

  return (
    <div className="min-h-screen bg-[#0B0A16] text-white overflow-hidden relative">
      {/* Decorative Blur Spheres */}
      <div className="absolute top-[-20%] left-[-10%] w-[60vw] h-[60vw] rounded-full bg-[#534AB7]/10 blur-[150px] pointer-events-none"></div>
      <div className="absolute bottom-[-15%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-[#1D9E75]/8 blur-[150px] pointer-events-none"></div>

      {/* Floating Sparkles in the background */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute top-1/4 left-1/3 animate-bounce" style={{ animationDuration: '4s' }}>✨</div>
        <div className="absolute top-1/2 right-1/4 animate-bounce" style={{ animationDuration: '6s' }}>✦</div>
        <div className="absolute bottom-1/4 left-10 animate-bounce" style={{ animationDuration: '5s' }}>⚡</div>
      </div>

      {/* Landing Navbar */}
      <nav className="max-w-7xl mx-auto px-6 py-6 flex justify-between items-center relative z-20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20">
            <span className="text-white font-extrabold text-xl">ST</span>
          </div>
          <div>
            <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent">
              SkillTwin AI
            </span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/auth')} 
            className="px-5 py-2.5 rounded-xl text-sm font-semibold hover:text-white text-gray-300 hover:bg-white/5 transition-all"
          >
            Sign In
          </button>
          <button 
            onClick={handleGetStarted}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-primary to-primary-light hover:brightness-110 shadow-lg shadow-primary/20 transition-all text-white"
          >
            Get Started
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative max-w-7xl mx-auto px-6 pt-16 md:pt-24 pb-20 z-10 text-center flex flex-col items-center">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary-light text-xs font-semibold uppercase tracking-wider mb-8"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Next-Gen Career Intelligence Platform</span>
        </motion.div>

        <motion.h1 
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-4xl sm:text-6xl md:text-7xl font-black font-sans leading-none tracking-tight max-w-5xl mb-6 bg-gradient-to-r from-white via-white to-gray-500 bg-clip-text text-transparent"
        >
          Meet Your <br />
          <span className="bg-gradient-to-r from-primary via-primary-light to-accent bg-clip-text text-transparent drop-shadow-[0_2px_15px_rgba(83,74,183,0.15)] animate-pulse-slow">
            Digital Career Twin.
          </span>
        </motion.h1>

        <motion.p 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-gray-400 text-lg md:text-xl max-w-3xl leading-relaxed mb-10"
        >
          Upload your resume to simulate a virtual career copy. SkillTwin analyzes your gaps, runs predictive job matches, provides simulated mock interviews, and creates personalized AI learning paths.
        </motion.p>

        <motion.div 
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex flex-col sm:flex-row gap-4 justify-center items-center"
        >
          <button 
            onClick={handleGetStarted}
            className="w-full sm:w-auto px-8 py-4 rounded-xl font-bold bg-gradient-to-r from-primary to-accent hover:brightness-110 shadow-xl shadow-primary/10 flex items-center justify-center gap-2 group transition-all"
          >
            <span>Create Your Twin Free</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
          <a 
            href="#features"
            className="w-full sm:w-auto px-8 py-4 rounded-xl font-semibold border border-white/10 hover:border-white/20 bg-white/5 hover:bg-white/10 transition-all block text-center"
          >
            Explore Features
          </a>
        </motion.div>
      </section>

      {/* Interactive Features Grid */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-20 relative z-10">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-extrabold mb-4">Startup-Grade AI Modules</h2>
          <p className="text-gray-400 text-md md:text-lg max-w-2xl mx-auto">
            Everything you need to bypass recruiting pipelines and target high-matching, relevant roles.
          </p>
        </div>

        <motion.div 
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {/* Card 1 */}
          <motion.div variants={itemVariants} className="glass-card p-6 rounded-2xl flex flex-col h-full">
            <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary-light mb-6">
              <Cpu className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Resume Parsing</h3>
            <p className="text-gray-400 text-sm leading-relaxed flex-1">
              Extract skills and milestones from PDF resumes automatically with PyMuPDF and AI classification.
            </p>
          </motion.div>

          {/* Card 2 */}
          <motion.div variants={itemVariants} className="glass-card p-6 rounded-2xl flex flex-col h-full">
            <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent-light mb-6">
              <Briefcase className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Job Match Engine</h3>
            <p className="text-gray-400 text-sm leading-relaxed flex-1">
              Perform semantic matches with vector representations in ChromaDB to verify alignment percentages.
            </p>
          </motion.div>

          {/* Card 3 */}
          <motion.div variants={itemVariants} className="glass-card p-6 rounded-2xl flex flex-col h-full">
            <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary-light mb-6">
              <Milestone className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Learning Roadmaps</h3>
            <p className="text-gray-400 text-sm leading-relaxed flex-1">
              Generate sequential roadmap stages filled with courses and projects tailored to bridge your gaps.
            </p>
          </motion.div>

          {/* Card 4 */}
          <motion.div variants={itemVariants} className="glass-card p-6 rounded-2xl flex flex-col h-full">
            <div className="w-12 h-12 rounded-xl bg-alert/10 border border-alert/20 flex items-center justify-center text-alert mb-6">
              <MessageSquare className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">AI Career Coach</h3>
            <p className="text-gray-400 text-sm leading-relaxed flex-1">
              Consult with a personalized Gemini advisor trained on your twin profile to improve interview rates.
            </p>
          </motion.div>
        </motion.div>
      </section>

      {/* Tech Stack Callout */}
      <section className="bg-black/30 border-y border-white/5 py-12 relative z-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-wrap justify-center items-center gap-x-12 gap-y-6 text-gray-500 text-sm font-semibold">
          <span>React + Vite</span>
          <span>Tailwind v4</span>
          <span>FastAPI</span>
          <span>Gemini AI</span>
          <span>ChromaDB</span>
          <span>PyMuPDF</span>
          <span>Scikit-learn</span>
          <span>SQLite</span>
        </div>
      </section>

      {/* CTA Footer */}
      <section className="max-w-4xl mx-auto px-6 py-20 text-center relative z-10">
        <div className="glass-panel p-8 md:p-12 rounded-3xl border border-white/10 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 to-accent/5 pointer-events-none"></div>
          
          <h2 className="text-2xl md:text-4xl font-extrabold text-white mb-4">
            Ready to upgrade your career journey?
          </h2>
          <p className="text-gray-400 text-sm md:text-base max-w-xl mx-auto mb-8">
            Create your digital career twin in 2 minutes. Build roadmap skills, prepare for mock assessments, and target ideal matching roles.
          </p>
          
          <button 
            onClick={handleGetStarted}
            className="px-8 py-4 rounded-xl font-bold bg-white text-[#0B0A16] hover:bg-gray-100 shadow-xl transition-all inline-flex items-center gap-2"
          >
            <span>Activate Twin Now</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-white/5 text-center text-xs text-gray-600 relative z-10">
        <p>© 2026 SkillTwin AI. Empowered by Google Gemini API. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default LandingPage;
