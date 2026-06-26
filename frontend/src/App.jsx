import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import AuthRoute from './components/AuthRoute';
import Layout from './components/Layout/Layout';
import { Toaster } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

// Import Pages
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import ResumeUpload from './pages/ResumeUpload';
import JobMatcher from './pages/JobMatcher';
import SkillGap from './pages/SkillGap';
import Roadmap from './pages/Roadmap';
import AICoach from './pages/AICoach';
import InterviewPrep from './pages/InterviewPrep';
import OnboardingPage from './pages/OnboardingPage';

const PageTransition = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, x: 20 }}
    animate={{ opacity: 1, x: 0 }}
    exit={{ opacity: 0, x: -20 }}
    transition={{ duration: 0.25 }}
    className="h-full w-full"
  >
    {children}
  </motion.div>
);

function AnimatedRoutes() {
  const location = useLocation();
  
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Public Routes */}
        <Route path="/" element={<PageTransition><LandingPage /></PageTransition>} />
        <Route path="/auth" element={<PageTransition><AuthPage /></PageTransition>} />

        {/* Protected Onboarding Wizard */}
        <Route
          path="/onboarding"
          element={
            <AuthRoute>
              <PageTransition>
                <OnboardingPage />
              </PageTransition>
            </AuthRoute>
          }
        />

        {/* Protected Dashboard Routes */}
        <Route
          path="/dashboard"
          element={
            <AuthRoute>
              <Layout>
                <PageTransition>
                  <Dashboard />
                </PageTransition>
              </Layout>
            </AuthRoute>
          }
        />
        <Route
          path="/resume"
          element={
            <AuthRoute>
              <Layout>
                <PageTransition>
                  <ResumeUpload />
                </PageTransition>
              </Layout>
            </AuthRoute>
          }
        />
        <Route
          path="/jobs"
          element={
            <AuthRoute>
              <Layout>
                <PageTransition>
                  <JobMatcher />
                </PageTransition>
              </Layout>
            </AuthRoute>
          }
        />
        <Route
          path="/skills"
          element={
            <AuthRoute>
              <Layout>
                <PageTransition>
                  <SkillGap />
                </PageTransition>
              </Layout>
            </AuthRoute>
          }
        />
        <Route
          path="/roadmap"
          element={
            <AuthRoute>
              <Layout>
                <PageTransition>
                  <Roadmap />
                </PageTransition>
              </Layout>
            </AuthRoute>
          }
        />
        <Route
          path="/coach"
          element={
            <AuthRoute>
              <Layout>
                <PageTransition>
                  <AICoach />
                </PageTransition>
              </Layout>
            </AuthRoute>
          }
        />
        <Route
          path="/interview"
          element={
            <AuthRoute>
              <Layout>
                <PageTransition>
                  <InterviewPrep />
                </PageTransition>
              </Layout>
            </AuthRoute>
          }
        />

        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AnimatedRoutes />
      </Router>
      
      {/* Global Toast configurations */}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'rgba(20, 18, 48, 0.95)',
            color: '#fff',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            backdropFilter: 'blur(12px)',
            borderRadius: '12px',
          },
          success: {
            iconTheme: {
              primary: '#1D9E75',
              secondary: '#fff',
            },
          },
          error: {
            iconTheme: {
              primary: '#D85A30',
              secondary: '#fff',
            },
          },
        }}
      />
    </AuthProvider>
  );
}

export default App;
