import React, { useState, useEffect } from 'react';
import {
  Settings,
  Sun,
  Moon,
  Play,
  Square,
  Zap,
  Lock,
  User,
  Shield,
  RefreshCw,
  Cpu,
  CheckCircle2,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const SettingsPage = () => {
  const { user, updateProfile, isDevOps } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  // Profile Edit
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileTitle, setProfileTitle] = useState(user?.title || '');
  const [profileFeedback, setProfileFeedback] = useState('');

  // Password Change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordFeedback, setPasswordFeedback] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Simulator Controls
  const [simulatorStatus, setSimulatorStatus] = useState({ isRunning: true, intervalMs: 5000 });
  const [simFeedback, setSimFeedback] = useState('');

  const fetchSimulatorStatus = async () => {
    try {
      const res = await api.get('/simulator/status');
      setSimulatorStatus(res.data.data);
    } catch (err) {
      console.error('Failed to get simulator status');
    }
  };

  useEffect(() => {
    fetchSimulatorStatus();
  }, []);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    try {
      await updateProfile({ name: profileName, title: profileTitle });
      setProfileFeedback('Profile updated successfully!');
      setTimeout(() => setProfileFeedback(''), 3000);
    } catch (err) {
      alert('Failed to update profile');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordFeedback('');
    try {
      await api.put('/auth/change-password', { currentPassword, newPassword });
      setPasswordFeedback('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setTimeout(() => setPasswordFeedback(''), 3000);
    } catch (err) {
      setPasswordError(err.response?.data?.message || 'Password update failed');
    }
  };

  const handleStartSimulator = async () => {
    try {
      await api.post('/simulator/start');
      fetchSimulatorStatus();
      setSimFeedback('Simulator running.');
      setTimeout(() => setSimFeedback(''), 2000);
    } catch (err) {
      alert('Action failed');
    }
  };

  const handleStopSimulator = async () => {
    try {
      await api.post('/simulator/stop');
      fetchSimulatorStatus();
      setSimFeedback('Simulator paused.');
      setTimeout(() => setSimFeedback(''), 2000);
    } catch (err) {
      alert('Action failed');
    }
  };

  const handleTriggerTick = async () => {
    try {
      await api.post('/simulator/trigger-tick');
      setSimFeedback('Immediate simulation tick triggered!');
      setTimeout(() => setSimFeedback(''), 2000);
    } catch (err) {
      alert('Tick failed');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="pb-2 border-b border-slate-200 dark:border-slate-800/80">
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          System & Account Settings
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Appearance, telemetry generator engine, user profile, and credentials
        </p>
      </div>

      {/* Simulator Engine Controls (DevOps & Admin) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-500" />
              Monitoring Simulator Engine
            </h2>
            <p className="text-xs text-slate-400">
              Generates realistic server telemetry, random load spikes, and auto-resolving alarms
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                simulatorStatus.isRunning ? 'bg-emerald-500 animate-ping' : 'bg-slate-500'
              }`}
            />
            <span className="text-xs font-bold font-mono text-slate-300">
              {simulatorStatus.isRunning ? 'ACTIVE' : 'PAUSED'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isDevOps && (
            <>
              {simulatorStatus.isRunning ? (
                <button
                  onClick={handleStopSimulator}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-bold transition-all"
                >
                  <Square className="w-3.5 h-3.5" />
                  Pause Simulator
                </button>
              ) : (
                <button
                  onClick={handleStartSimulator}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold transition-all"
                >
                  <Play className="w-3.5 h-3.5" />
                  Resume Simulator
                </button>
              )}

              <button
                onClick={handleTriggerTick}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-xs font-bold transition-all"
              >
                <Zap className="w-3.5 h-3.5" />
                Trigger Instant Tick
              </button>
            </>
          )}

          {simFeedback && (
            <span className="text-xs text-cyan-400 font-semibold">{simFeedback}</span>
          )}
        </div>
      </div>

      {/* Theme Preferences */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-6 shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          {isDark ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-400" />}
          Display & Appearance
        </h2>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">Active Theme</div>
            <div className="text-xs text-slate-400">
              Current mode: <span className="font-bold uppercase text-cyan-400">{isDark ? 'Dark Mode' : 'Light Mode'}</span>
            </div>
          </div>
          <button
            onClick={toggleTheme}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-bold text-slate-700 dark:text-slate-300 hover:border-cyan-500 transition-all"
          >
            Toggle to {isDark ? 'Light' : 'Dark'}
          </button>
        </div>
      </div>

      {/* Profile & Credentials */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <User className="w-4 h-4 text-cyan-500" />
            Profile Details
          </h2>

          {profileFeedback && (
            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 font-bold">
              {profileFeedback}
            </div>
          )}

          <form onSubmit={handleProfileUpdate} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-400 font-semibold mb-1">Full Name</label>
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-semibold mb-1">Job Title</label>
              <input
                type="text"
                value={profileTitle}
                onChange={(e) => setProfileTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold"
            >
              Update Profile
            </button>
          </form>
        </div>

        {/* Change Password Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-500" />
            Security & Password
          </h2>

          {passwordFeedback && (
            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 font-bold">
              {passwordFeedback}
            </div>
          )}
          {passwordError && (
            <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 font-bold">
              {passwordError}
            </div>
          )}

          <form onSubmit={handlePasswordChange} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-400 font-semibold mb-1">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-400 font-semibold mb-1">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold border border-slate-700"
            >
              Change Password
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
