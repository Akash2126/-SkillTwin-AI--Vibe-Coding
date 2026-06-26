import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, User as UserIcon, ArrowRight, Sparkles, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';

const AuthPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successSlide, setSuccessSlide] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password || (!isLogin && !fullName)) {
      toast.error("Please fill in all required fields.");
      return;
    }

    setLoading(true);
    try {
      if (isLogin) {
        // 1. POST Login request
        const res = await api.post('/auth/login', { email, password });
        
        // 2. Trigger slide transition on success
        setSuccessSlide(true);
        
        setTimeout(() => {
          // 3. Call context login
          login(res.data.access_token, {
            id: res.data.user_id,
            email: res.data.email,
            full_name: res.data.full_name
          });
          toast.success(`Welcome back, ${res.data.full_name}!`);
          navigate('/dashboard');
        }, 600); // Allow time for slide animation
        
      } else {
        // 1. POST Register request
        const res = await api.post('/auth/register', { 
          email, 
          password, 
          full_name: fullName 
        });
        
        // 2. Trigger slide transition on success
        setSuccessSlide(true);
        
        setTimeout(() => {
          // 3. Call context login
          login(res.data.access_token, {
            id: res.data.user_id,
            email: res.data.email,
            full_name: res.data.full_name
          });
          toast.success("Account created successfully! Welcome to SkillTwin.");
          navigate('/dashboard');
        }, 600);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.detail || "Authentication failed. Please verify credentials.";
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // Crossfade variants for switching forms
  const crossfadeVariants = {
    initial: { opacity: 0, scale: 0.98 },
    animate: { opacity: 1, scale: 1, transition: { duration: 0.3, ease: "easeOut" } },
    exit: { opacity: 0, scale: 0.98, transition: { duration: 0.2, ease: "easeIn" } }
  };

  // Slide-out variant on successful login
  const cardVariants = {
    normal: { x: 0, opacity: 1 },
    slideOut: { x: '-150vw', opacity: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } }
  };

  return (
    <div className="min-h-screen bg-[#0B0A16] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Decorative Blurs */}
      <div className="absolute top-[-25%] left-[-15%] w-[60vw] h-[60vw] rounded-full bg-primary/10 blur-[130px] pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-15%] w-[50vw] h-[50vw] rounded-full bg-accent/8 blur-[130px] pointer-events-none"></div>

      <div className="w-full max-w-md relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div 
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-3 cursor-pointer hover:opacity-85 transition-opacity mb-4 justify-center"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center shadow-lg">
              <span className="text-white font-extrabold text-md">ST</span>
            </div>
            <h1 className="font-sans font-bold text-2xl tracking-tight text-white">SkillTwin AI</h1>
          </div>
          <p className="text-gray-400 text-sm">
            {isLogin ? "Welcome back! Access your Digital Career Twin." : "Create your account to start mapping your career path."}
          </p>
        </div>

        {/* Auth Glass Card Container */}
        <motion.div 
          variants={cardVariants}
          animate={successSlide ? "slideOut" : "normal"}
          className="glass-panel p-8 rounded-3xl border border-white/5 shadow-2xl relative overflow-hidden"
        >
          {/* Tab Selector */}
          <div className="flex border-b border-white/5 mb-6 relative">
            <button
              onClick={() => { setIsLogin(true); setEmail(''); setPassword(''); setShowPassword(false); }}
              className={`flex-1 py-3 text-sm font-semibold transition-all relative z-10 ${isLogin ? 'text-white' : 'text-gray-400 hover:text-white'}`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setIsLogin(false); setEmail(''); setPassword(''); setFullName(''); setShowPassword(false); }}
              className={`flex-1 py-3 text-sm font-semibold transition-all relative z-10 ${!isLogin ? 'text-white' : 'text-gray-400 hover:text-white'}`}
            >
              Create Account
            </button>
            {/* Sliding Indicator */}
            <motion.div
              layoutId="activeTabIndicator"
              className="absolute bottom-0 h-[2px] bg-gradient-to-r from-primary to-accent"
              initial={false}
              animate={{ x: isLogin ? '0%' : '100%', width: '50%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            />
          </div>

          <AnimatePresence mode="wait">
            <motion.form
              key={isLogin ? 'login' : 'register'}
              variants={crossfadeVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onSubmit={handleSubmit}
              className="space-y-4"
            >
              {/* Full Name (Register only) */}
              {!isLogin && (
                <div className="space-y-1.5 animate-fadeIn">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Full Name</label>
                  <div className="relative">
                    <UserIcon className="w-5 h-5 absolute left-3 top-3.5 text-gray-500" />
                    <input
                      type="text"
                      placeholder="Jane Doe"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      className="w-full glass-input py-3.5 pl-10 pr-4 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                  </div>
                </div>
              )}

              {/* Email Address */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Email Address</label>
                <div className="relative">
                  <Mail className="w-5 h-5 absolute left-3 top-3.5 text-gray-500" />
                  <input
                    type="email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full glass-input py-3.5 pl-10 pr-4 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Password</label>
                <div className="relative">
                  <Lock className="w-5 h-5 absolute left-3 top-3.5 text-gray-500" />
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full glass-input py-3.5 pl-10 pr-10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                  {/* Password Visibility Toggle */}
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3.5 text-gray-500 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Submit Button (Deep Purple) */}
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-6 py-4 rounded-xl bg-primary hover:bg-primary-light text-white font-bold text-sm shadow-lg shadow-primary/20 hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2 group cursor-pointer"
              >
                {loading ? (
                  <div className="w-5 h-5 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                ) : (
                  <>
                    <span>{isLogin ? "Sign In" : "Register Twin"}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </motion.form>
          </AnimatePresence>

          {/* Helper Credentials Box */}
          {isLogin && (
            <div className="mt-6 pt-4 border-t border-white/5 flex items-center gap-2 text-[10px] text-gray-500 leading-normal">
              <Sparkles className="w-3.5 h-3.5 text-accent-light shrink-0" />
              <span>Use standard sandbox registration. DB and Vector index resides completely on local storage.</span>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default AuthPage;
