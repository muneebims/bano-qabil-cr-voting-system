import React, { useState, useEffect } from 'react';
import { useElection } from '../context/ElectionContext';
import { Candidate, getRoleFullTitle } from '../types';
import { maskStudentId } from '../utils/validation';
import { compressCandidateImage } from '../utils/imageUpload';
import {
  X,
  Lock,
  RotateCcw,
  Pause,
  Play,
  Download,
  ShieldAlert,
  CheckCircle2,
  Vote,
  Search,
  FileSpreadsheet,
  Sparkles,
  AlertTriangle,
  KeyRound,
  Activity,
  History,
  Sliders,
  Database,
  LogOut,
  Trophy,
  Loader2,
  ShieldCheck,
  Users,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Image as ImageIcon,
  Save
} from 'lucide-react';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ROLE_PRESETS = [
  { role: 'CR', label: 'CR Voting', defaultTitle: 'HITMS CR Voting 2026' },
  { role: 'President', label: 'President Voting', defaultTitle: 'HITMS President Voting 2026' },
  { role: 'Vice President', label: 'Vice President', defaultTitle: 'HITMS Vice President Voting 2026' },
  { role: 'General Secretary', label: 'General Secretary', defaultTitle: 'HITMS General Secretary Voting 2026' },
  { role: 'Sports Secretary', label: 'Sports Secretary', defaultTitle: 'HITMS Sports Secretary Voting 2026' }
];

const EMPTY_CANDIDATE_FORM = {
  id: '',
  name: '',
  rollNumber: '',
  track: 'BS Computer Science',
  batch: 'HITMS • Batch 2026',
  tagline: '',
  bio: '',
  photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
  manifestoPoints: [''],
  skillsText: 'Leadership, Communication, Teamwork'
};

export const AdminModal: React.FC<AdminModalProps> = ({ isOpen, onClose }) => {
  const {
    title,
    electionRole,
    idPrefix,
    candidates,
    voteRecords,
    votedStudentIds,
    status,
    maxVotes,
    totalVotes,
    remainingVotes,
    participationPercent,
    isCompleted,
    isPaused,
    resetElectionData,
    updateElectionConfig,
    saveCandidates,
    togglePause,
    simulateQuickVotes,
    isAdminLoggedIn,
    adminUser,
    loginWithGoogle,
    logoutAdmin,
    fetchElectionHistory,
    electionHistory
  } = useElection();

  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'candidates' | 'settings' | 'audit' | 'history' | 'tools'>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{ message: string; isError?: boolean } | null>(null);

  // Election Config Form State
  const [formTitle, setFormTitle] = useState(title);
  const [formRole, setFormRole] = useState(electionRole);
  const [formPrefix, setFormPrefix] = useState(idPrefix);
  const [customMaxVotes, setCustomMaxVotes] = useState(String(maxVotes));
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  // Candidate Editor State
  const [editingCandidateId, setEditingCandidateId] = useState<string | null>(null);
  const [candForm, setCandForm] = useState(EMPTY_CANDIDATE_FORM);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSavingCandidate, setIsSavingCandidate] = useState(false);

  useEffect(() => {
    setFormTitle(title);
    setFormRole(electionRole);
    setFormPrefix(idPrefix);
    setCustomMaxVotes(String(maxVotes));
  }, [title, electionRole, idPrefix, maxVotes]);

  useEffect(() => {
    if (isOpen && isAdminLoggedIn && activeTab === 'history') {
      fetchElectionHistory();
    }
  }, [isOpen, isAdminLoggedIn, activeTab, fetchElectionHistory]);

  if (!isOpen) return null;

  const showNotification = (message: string, isError = false) => {
    setActionFeedback({ message, isError });
    setTimeout(() => setActionFeedback(null), 4500);
  };

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    setLoginError('');
    const result = await loginWithGoogle();
    setIsLoggingIn(false);
    if (result.success) {
      showNotification(result.message);
    } else {
      setLoginError(result.message);
    }
  };

  const handleRolePresetClick = (preset: { role: string; defaultTitle: string }) => {
    setFormRole(preset.role);
    setFormTitle(preset.defaultTitle);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLimit = parseInt(customMaxVotes, 10);
    if (isNaN(parsedLimit) || parsedLimit < 1) {
      showNotification('Please enter a valid vote limit (minimum 1).', true);
      return;
    }
    if (!formRole.trim() || !formTitle.trim()) {
      showNotification('Election role and title cannot be empty.', true);
      return;
    }

    setIsSavingConfig(true);
    const result = await updateElectionConfig({
      title: formTitle.trim(),
      electionRole: formRole.trim(),
      maxVotes: parsedLimit,
      idPrefix: formPrefix.trim().toUpperCase()
    });
    setIsSavingConfig(false);
    showNotification(result.message, !result.success);
  };

  // Candidate Form Handlers
  const startNewCandidate = () => {
    setEditingCandidateId('NEW');
    setCandForm({
      ...EMPTY_CANDIDATE_FORM,
      id: `candidate-${Date.now()}`,
      manifestoPoints: ['']
    });
  };

  const startEditCandidate = (cand: Candidate) => {
    setEditingCandidateId(cand.id);
    setCandForm({
      id: cand.id,
      name: cand.name,
      rollNumber: cand.rollNumber,
      track: cand.track,
      batch: cand.batch,
      tagline: cand.tagline,
      bio: cand.bio,
      photoUrl: cand.photoUrl,
      manifestoPoints: cand.manifestoPoints.length > 0 ? [...cand.manifestoPoints] : [''],
      skillsText: cand.skills.join(', ')
    });
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingPhoto(true);
    try {
      const compressedDataUrl = await compressCandidateImage(file, 400, 0.82);
      setCandForm(prev => ({ ...prev, photoUrl: compressedDataUrl }));
      showNotification('Photo uploaded & optimized successfully.');
    } catch (err: any) {
      showNotification(err.message || 'Failed to process image.', true);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSaveCandidateForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candForm.name.trim() || !candForm.rollNumber.trim()) {
      showNotification('Candidate Name and Roll Number are required.', true);
      return;
    }

    const cleanedManifesto = candForm.manifestoPoints.map(p => p.trim()).filter(Boolean);
    const cleanedSkills = candForm.skillsText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    const existing = candidates.find(c => c.id === candForm.id);
    const candidatePayload: Candidate = {
      id: candForm.id || `candidate-${Date.now()}`,
      name: candForm.name.trim(),
      rollNumber: candForm.rollNumber.trim().toUpperCase(),
      track: candForm.track.trim() || 'HITMS Department',
      batch: candForm.batch.trim() || 'HITMS • Batch 2026',
      tagline: candForm.tagline.trim() || `Committed to serving HITMS students as ${getRoleFullTitle(electionRole)}.`,
      bio: candForm.bio.trim() || 'Dedicated student leader representing peers at HITMS.',
      photoUrl: candForm.photoUrl.trim() || EMPTY_CANDIDATE_FORM.photoUrl,
      votes: existing ? existing.votes : 0,
      color: existing?.color || 'emerald',
      accentColor: existing?.accentColor || '#10B981',
      manifestoPoints: cleanedManifesto.length > 0 ? cleanedManifesto : ['Transparent student representation and academic support.'],
      skills: cleanedSkills.length > 0 ? cleanedSkills : ['Leadership', 'Communication']
    };

    const nextList = existing
      ? candidates.map(c => (c.id === candidatePayload.id ? candidatePayload : c))
      : [...candidates, candidatePayload];

    setIsSavingCandidate(true);
    const result = await saveCandidates(nextList);
    setIsSavingCandidate(false);

    if (result.success) {
      setEditingCandidateId(null);
      showNotification(result.message);
    } else {
      showNotification(result.message, true);
    }
  };

  const handleDeleteCandidate = async (candId: string) => {
    if (candidates.length <= 2) {
      showNotification('Minimum 2 candidates must remain on the ballot.', true);
      return;
    }
    const nextList = candidates.filter(c => c.id !== candId);
    const result = await saveCandidates(nextList);
    showNotification(result.message, !result.success);
  };

  const handleExecuteReset = async () => {
    setShowConfirmReset(false);
    const result = await resetElectionData();
    showNotification(result.message, !result.success);
  };

  const handleTogglePause = async () => {
    const result = await togglePause();
    showNotification(result.message, !result.success);
  };

  const handleExportCSV = () => {
    if (voteRecords.length === 0) {
      showNotification('No vote records to export yet.', true);
      return;
    }
    const headers = ['Vote #', 'Student ID (Masked)', 'Candidate ID', 'Candidate Name', 'Timestamp', 'Receipt Code'];
    const rows = voteRecords.map(r => [
      r.voteNumber,
      maskStudentId(r.studentId),
      r.candidateId,
      `"${r.candidateName}"`,
      `"${r.timestamp}"`,
      r.receiptCode
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `hitms_${electionRole.toLowerCase().replace(/\s+/g, '_')}_audit_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotification('CSV exported successfully.');
  };

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({
      institution: 'HITMS',
      electionTitle: title,
      electionRole,
      exportTimestamp: new Date().toISOString(),
      status,
      totalVotes,
      maxVotes,
      candidates,
      voteRecords
    }, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `hitms_${electionRole.toLowerCase().replace(/\s+/g, '_')}_data_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showNotification('JSON exported successfully.');
  };

  const filteredRecords = voteRecords.filter(r =>
    r.studentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.candidateName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.receiptCode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div
        className="relative w-full max-w-4xl bg-slate-900/95 border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] backdrop-blur-xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/5 bg-black/40 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  HITMS Admin <span className="text-emerald-400">Portal</span>
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white/5 text-slate-300 border border-white/10 uppercase tracking-widest flex items-center gap-1">
                  <Database className="w-3 h-3 text-emerald-400" />
                  {electionRole} Election
                </span>
              </div>
              <p className="text-xs text-slate-400">Manage candidates, photos, election title/role & live tallies</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAdminLoggedIn && (
              <div className="flex items-center gap-2">
                {adminUser?.email && (
                  <span className="hidden md:inline-block px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-mono text-emerald-400">
                    {adminUser.email}
                  </span>
                )}
                <button
                  onClick={logoutAdmin}
                  className="px-3 py-1.5 rounded-xl text-slate-300 hover:text-red-400 hover:bg-white/5 border border-white/10 transition-colors text-xs font-mono flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* LOGIN SCREEN */}
        {!isAdminLoggedIn ? (
          <div className="p-8 sm:p-12 text-center max-w-md mx-auto my-auto space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-black/60 border border-white/10 flex items-center justify-center mx-auto text-emerald-400 shadow-2xl">
              <KeyRound className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h4 className="text-lg font-bold text-white uppercase tracking-wider">HITMS Election Commissioner</h4>
              <p className="text-xs text-slate-400">
                Sign in with your authorized Google Account to upload candidates, change the election title/role, and manage voting.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoggingIn}
              className="w-full py-3.5 px-4 rounded-2xl bg-white text-black hover:bg-slate-100 font-bold text-xs uppercase tracking-wider shadow-xl transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-3"
            >
              {isLoggingIn ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4 text-emerald-600" />}
              <span>{isLoggingIn ? 'Connecting to Google...' : 'Continue with Google'}</span>
            </button>
            {loginError && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 text-left">
                {loginError}
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 overflow-hidden flex flex-col">
            {/* Navigation Tabs */}
            <div className="flex items-center gap-1 sm:gap-2 px-4 sm:px-6 pt-3 border-b border-white/5 bg-black/40 shrink-0 overflow-x-auto">
              {[
                { id: 'overview', label: 'Overview & Tally' },
                { id: 'candidates', label: `Candidates (${candidates.length})` },
                { id: 'settings', label: 'Title, Role & Limits' },
                { id: 'audit', label: `Live Audit (${voteRecords.length})` },
                { id: 'history', label: 'History' },
                { id: 'tools', label: 'Simulator' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-3 sm:px-4 py-2.5 text-[10px] uppercase font-bold tracking-widest rounded-t-xl transition-all whitespace-nowrap border-b-2 cursor-pointer ${
                    activeTab === tab.id
                      ? 'border-emerald-400 text-emerald-400 bg-white/5'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {actionFeedback && (
              <div className={`mx-6 mt-4 p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                actionFeedback.isError
                  ? 'bg-red-500/10 border border-red-500/30 text-red-300'
                  : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
              }`}>
                {actionFeedback.isError ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
                <span>{actionFeedback.message}</span>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
              {/* TAB 1: OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    <div className="p-4 rounded-2xl bg-black/40 border border-white/5">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Total Votes</p>
                      <div className="text-2xl font-bold text-white font-mono mt-1">
                        {totalVotes} <span className="text-xs text-slate-500">/ {maxVotes}</span>
                      </div>
                      <p className="text-[10px] text-emerald-400 font-mono mt-1">{remainingVotes} Remaining</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-black/40 border border-white/5">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Turnout</p>
                      <div className="text-2xl font-bold text-emerald-400 font-mono mt-1">{participationPercent}%</div>
                      <p className="text-[10px] text-slate-500 mt-1 font-mono">Target: {maxVotes}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-black/40 border border-white/5">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Active Role</p>
                      <div className="text-base font-bold text-white mt-1 truncate">{electionRole}</div>
                      <p className="text-[10px] text-emerald-400 mt-1 truncate">{title}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-black/40 border border-white/5">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Status</p>
                      <div className="text-sm font-black text-emerald-400 mt-1 uppercase">{status}</div>
                      <p className="text-[10px] text-slate-500 mt-1 font-mono">{votedStudentIds.length} Unique Voters</p>
                    </div>
                  </div>

                  <div className="p-6 rounded-2xl bg-black/40 border border-white/5 space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <Activity className="w-4 h-4 text-emerald-400" />
                      Live Candidate Tally ({title})
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {candidates.map(cand => {
                        const pct = totalVotes > 0 ? Math.round((cand.votes / totalVotes) * 100) : 0;
                        return (
                          <div key={cand.id} className="p-4 rounded-xl bg-black/60 border border-white/5 space-y-2">
                            <div className="flex justify-between items-center gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <img src={cand.photoUrl} alt={cand.name} className="w-8 h-8 rounded-lg object-cover" />
                                <span className="font-bold text-white text-sm truncate">{cand.name}</span>
                              </div>
                              <span className="font-mono font-bold text-emerald-400 text-sm shrink-0">
                                {cand.votes} ({pct}%)
                              </span>
                            </div>
                            <div className="w-full h-2 bg-black rounded-full overflow-hidden border border-white/10">
                              <div className="bg-emerald-400 h-full rounded-full transition-all duration-300" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="p-6 rounded-2xl bg-black/40 border border-white/5 space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-amber-400" />
                      Election Controls
                    </h4>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        onClick={handleTogglePause}
                        disabled={isCompleted}
                        className="px-5 py-3 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30 text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-40"
                      >
                        {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                        <span>{isPaused ? 'Resume Voting' : 'Pause Voting'}</span>
                      </button>
                      <button
                        onClick={handleExportCSV}
                        className="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-bold uppercase tracking-wider border border-white/10 flex items-center gap-2 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Export CSV</span>
                      </button>
                      <button
                        onClick={handleExportJSON}
                        className="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-bold uppercase tracking-wider border border-white/10 flex items-center gap-2 cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-blue-400" />
                        <span>Export JSON</span>
                      </button>
                      <button
                        onClick={() => setShowConfirmReset(true)}
                        className="px-5 py-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-white text-xs font-bold uppercase tracking-wider border border-red-500/30 flex items-center gap-2 ml-auto cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset / New Election</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: CANDIDATES UPLOAD & MANAGEMENT */}
              {activeTab === 'candidates' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                        <Users className="w-4 h-4 text-emerald-400" />
                        Manage {electionRole} Candidates
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Upload candidate photos, bios, roll numbers, and manifestos directly to the live ballot.
                      </p>
                    </div>
                    {!editingCandidateId && (
                      <button
                        onClick={startNewCandidate}
                        className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold uppercase tracking-wider text-xs flex items-center gap-2 cursor-pointer shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Candidate</span>
                      </button>
                    )}
                  </div>

                  {/* CANDIDATE ADD / EDIT FORM */}
                  {editingCandidateId && (
                    <form onSubmit={handleSaveCandidateForm} className="p-6 rounded-2xl bg-black/60 border border-emerald-500/30 space-y-5">
                      <div className="flex items-center justify-between border-b border-white/10 pb-3">
                        <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                          {editingCandidateId === 'NEW' ? 'Add New Candidate' : 'Edit Candidate Profile'}
                        </h5>
                        <button
                          type="button"
                          onClick={() => setEditingCandidateId(null)}
                          className="text-xs text-slate-400 hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>

                      {/* Photo Upload + Preview */}
                      <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl bg-slate-900/80 border border-white/10">
                        <img
                          src={candForm.photoUrl}
                          alt="Preview"
                          className="w-24 h-24 rounded-2xl object-cover border-2 border-emerald-400/40 shrink-0"
                        />
                        <div className="flex-1 space-y-2.5 w-full">
                          <label className="block text-[10px] font-bold text-slate-300 uppercase tracking-widest">
                            Candidate Photo (Upload from Device or Paste URL)
                          </label>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <label className="px-4 py-2 rounded-xl bg-white text-black hover:bg-emerald-400 font-bold text-xs uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors">
                              {isUploadingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                              <span>{isUploadingPhoto ? 'Processing...' : 'Upload Photo'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handlePhotoFileChange}
                                className="hidden"
                              />
                            </label>
                            <span className="text-[11px] text-slate-500">Auto-compressed for fast cloud sync</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <ImageIcon className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            <input
                              type="text"
                              value={candForm.photoUrl}
                              onChange={e => setCandForm(prev => ({ ...prev, photoUrl: e.target.value }))}
                              placeholder="Or paste direct image URL (https://...)"
                              className="w-full px-3 py-1.5 rounded-lg bg-black border border-white/10 text-xs text-slate-300 focus:outline-none focus:border-emerald-500"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Basic Info Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                            Full Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={candForm.name}
                            onChange={e => setCandForm(prev => ({ ...prev, name: e.target.value }))}
                            placeholder="e.g. Ali Raza"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                            HITMS Roll Number / ID *
                          </label>
                          <input
                            type="text"
                            required
                            value={candForm.rollNumber}
                            onChange={e => setCandForm(prev => ({ ...prev, rollNumber: e.target.value }))}
                            placeholder="e.g. 24CS028"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-white font-mono text-xs focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                            Department / Degree Program
                          </label>
                          <input
                            type="text"
                            value={candForm.track}
                            onChange={e => setCandForm(prev => ({ ...prev, track: e.target.value }))}
                            placeholder="e.g. BS Computer Science"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                            Batch / Semester
                          </label>
                          <input
                            type="text"
                            value={candForm.batch}
                            onChange={e => setCandForm(prev => ({ ...prev, batch: e.target.value }))}
                            placeholder="e.g. HITMS • Batch 2026"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                      </div>

                      {/* Tagline & Bio */}
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                          Campaign Tagline / Slogan
                        </label>
                        <input
                          type="text"
                          value={candForm.tagline}
                          onChange={e => setCandForm(prev => ({ ...prev, tagline: e.target.value }))}
                          placeholder="e.g. Voice of the Students, Action for HITMS"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                          Candidate Biography & Vision
                        </label>
                        <textarea
                          rows={3}
                          value={candForm.bio}
                          onChange={e => setCandForm(prev => ({ ...prev, bio: e.target.value }))}
                          placeholder="Write candidate background, leadership experience, and goals..."
                          className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500 resize-none"
                        />
                      </div>

                      {/* Manifesto Points */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            Manifesto Agenda Points
                          </label>
                          <button
                            type="button"
                            onClick={() => setCandForm(prev => ({ ...prev, manifestoPoints: [...prev.manifestoPoints, ''] }))}
                            className="text-[11px] text-emerald-400 hover:underline font-bold cursor-pointer"
                          >
                            + Add Point
                          </button>
                        </div>
                        {candForm.manifestoPoints.map((pt, idx) => (
                          <div key={idx} className="flex gap-2">
                            <input
                              type="text"
                              value={pt}
                              onChange={e => {
                                const updated = [...candForm.manifestoPoints];
                                updated[idx] = e.target.value;
                                setCandForm(prev => ({ ...prev, manifestoPoints: updated }));
                              }}
                              placeholder={`Agenda point #${idx + 1}`}
                              className="flex-1 px-3.5 py-2 rounded-xl bg-black border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500"
                            />
                            {candForm.manifestoPoints.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setCandForm(prev => ({
                                    ...prev,
                                    manifestoPoints: prev.manifestoPoints.filter((_, i) => i !== idx)
                                  }))
                                }
                                className="px-2.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Skills */}
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                          Skills / Strengths (Comma Separated)
                        </label>
                        <input
                          type="text"
                          value={candForm.skillsText}
                          onChange={e => setCandForm(prev => ({ ...prev, skillsText: e.target.value }))}
                          placeholder="Leadership, Public Speaking, Event Management"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      <div className="flex justify-end gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setEditingCandidateId(null)}
                          className="px-5 py-2.5 rounded-xl bg-white/5 text-slate-300 text-xs font-bold uppercase tracking-wider cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isSavingCandidate}
                          className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold uppercase tracking-wider text-xs flex items-center gap-2 cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{isSavingCandidate ? 'Saving...' : 'Save Candidate'}</span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* EXISTING CANDIDATES LIST */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {candidates.map((cand, idx) => (
                      <div key={cand.id} className="p-4 rounded-2xl bg-black/40 border border-white/10 flex flex-col justify-between gap-4">
                        <div className="flex items-start gap-3.5">
                          <img src={cand.photoUrl} alt={cand.name} className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-mono font-bold text-emerald-400">C-0{idx + 1} • {cand.rollNumber}</span>
                              <span className="text-xs font-mono font-bold text-white">{cand.votes} votes</span>
                            </div>
                            <h5 className="text-sm font-bold text-white truncate mt-0.5">{cand.name}</h5>
                            <p className="text-xs text-slate-400 truncate">{cand.track}</p>
                            <p className="text-[11px] text-slate-500 line-clamp-2 mt-1">{cand.bio}</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/5">
                          <button
                            onClick={() => startEditCandidate(cand)}
                            className="px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3 text-emerald-400" />
                            <span>Edit Details & Photo</span>
                          </button>
                          {candidates.length > 2 && (
                            <button
                              onClick={() => handleDeleteCandidate(cand.id)}
                              className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: TITLE, ROLE & VOTE LIMITS */}
              {activeTab === 'settings' && (
                <form onSubmit={handleSaveConfig} className="space-y-6">
                  <div className="p-6 rounded-2xl bg-black/40 border border-white/5 space-y-5">
                    <div>
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                        <Sliders className="w-4 h-4 text-emerald-400" />
                        Election Position, Title & Vote Cap
                      </h4>
                      <p className="text-xs text-slate-400 mt-1">
                        Switch between CR Voting, President Voting, or any custom position. All headings, ballots, and receipts update automatically.
                      </p>
                    </div>

                    {/* Quick Role Presets */}
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                        Quick Election Type Presets
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {ROLE_PRESETS.map(preset => (
                          <button
                            type="button"
                            key={preset.role}
                            onClick={() => handleRolePresetClick(preset)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                              formRole.toLowerCase() === preset.role.toLowerCase()
                                ? 'bg-emerald-500 text-black border-emerald-400'
                                : 'bg-black/60 hover:bg-white/10 text-slate-200 border-white/10'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                          Position / Role Name (e.g., CR, President)
                        </label>
                        <input
                          type="text"
                          required
                          value={formRole}
                          onChange={e => setFormRole(e.target.value)}
                          placeholder="e.g. CR or President"
                          className="w-full px-4 py-3 rounded-xl bg-black border border-white/10 text-white text-sm focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                          Display Election Title
                        </label>
                        <input
                          type="text"
                          required
                          value={formTitle}
                          onChange={e => setFormTitle(e.target.value)}
                          placeholder="e.g. HITMS President Voting 2026"
                          className="w-full px-4 py-3 rounded-xl bg-black border border-white/10 text-white text-sm focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                          Maximum Vote Cap
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="10000"
                          required
                          value={customMaxVotes}
                          onChange={e => setCustomMaxVotes(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl bg-black border border-white/10 text-white font-mono text-sm focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                          Required Student ID Prefix (Optional)
                        </label>
                        <input
                          type="text"
                          value={formPrefix}
                          onChange={e => setFormPrefix(e.target.value)}
                          placeholder="Leave blank for all HITMS IDs (or e.g. 24CS)"
                          className="w-full px-4 py-3 rounded-xl bg-black border border-white/10 text-white font-mono text-sm focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSavingConfig}
                      className="px-6 py-3.5 rounded-xl bg-white text-black hover:bg-emerald-400 font-bold uppercase tracking-wider text-xs transition-all cursor-pointer flex items-center gap-2"
                    >
                      <Save className="w-4 h-4" />
                      <span>{isSavingConfig ? 'Saving...' : 'Save Election Settings'}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 4: AUDIT LEDGER */}
              {activeTab === 'audit' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="relative w-full sm:w-80">
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder="Search by ID, candidate, receipt..."
                        className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-black border border-white/10 text-white text-xs focus:outline-none focus:border-emerald-500"
                      />
                      <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    </div>
                    <div className="text-xs text-slate-400 font-mono">
                      Showing {filteredRecords.length} of {voteRecords.length} records
                    </div>
                  </div>

                  {voteRecords.length === 0 ? (
                    <div className="p-12 text-center rounded-2xl bg-black/40 border border-white/5 space-y-2">
                      <Vote className="w-10 h-10 text-slate-600 mx-auto" />
                      <h5 className="text-sm font-bold text-slate-300">No Votes Cast Yet</h5>
                      <p className="text-xs text-slate-500">Ledger is clean (0 / {maxVotes} votes).</p>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-black/40 border border-white/5 overflow-x-auto">
                      <table className="w-full text-left text-xs font-mono">
                        <thead className="bg-black/60 text-slate-400 border-b border-white/5">
                          <tr>
                            <th className="p-3.5 font-bold">#</th>
                            <th className="p-3.5 font-bold">Student ID</th>
                            <th className="p-3.5 font-bold">Candidate</th>
                            <th className="p-3.5 font-bold">Receipt</th>
                            <th className="p-3.5 font-bold">Timestamp</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 text-slate-300">
                          {filteredRecords.map(rec => (
                            <tr key={rec.id} className="hover:bg-white/5">
                              <td className="p-3.5 text-emerald-400 font-bold">#{rec.voteNumber}</td>
                              <td className="p-3.5 text-white font-bold">{maskStudentId(rec.studentId)}</td>
                              <td className="p-3.5">{rec.candidateName}</td>
                              <td className="p-3.5 text-emerald-400">{rec.receiptCode}</td>
                              <td className="p-3.5 text-slate-400">{rec.timestamp}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: HISTORY */}
              {activeTab === 'history' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <History className="w-4 h-4 text-emerald-400" />
                      Archived HITMS Elections
                    </h4>
                    <button
                      onClick={fetchElectionHistory}
                      className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-mono border border-white/10 cursor-pointer"
                    >
                      Refresh
                    </button>
                  </div>
                  {electionHistory.length === 0 ? (
                    <div className="p-12 text-center rounded-2xl bg-black/40 border border-white/5 text-xs text-slate-500">
                      No archived elections yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {electionHistory.map(hist => (
                        <div key={hist.id} className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Trophy className="w-4 h-4 text-amber-400" />
                              <span className="font-bold text-white text-sm">{hist.title}</span>
                            </div>
                            <span className="text-xs font-mono text-emerald-400">
                              {hist.totalVotes} / {hist.maxVotes} Votes
                            </span>
                          </div>
                          <div className="text-xs text-slate-300 font-mono flex justify-between pt-2 border-t border-white/5">
                            <span>
                              Result: {hist.isTie ? <strong className="text-amber-400">Tie</strong> : <strong className="text-emerald-400">{hist.winnerName} ({hist.winnerVotes} votes)</strong>}
                            </span>
                            <span className="text-slate-500">{hist.completedAt}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 6: SIMULATOR */}
              {activeTab === 'tools' && (
                <div className="p-6 rounded-2xl bg-black/40 border border-white/5 space-y-4">
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    Test Vote Simulator
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                      onClick={() => simulateQuickVotes(1)}
                      disabled={isCompleted}
                      className="p-4 rounded-xl bg-black/60 hover:bg-white/5 border border-white/10 text-left cursor-pointer disabled:opacity-40"
                    >
                      <div className="font-bold text-xs text-white">+1 Test Vote</div>
                      <div className="text-[11px] text-slate-500 mt-1">Simulates 1 HITMS student vote</div>
                    </button>
                    <button
                      onClick={() => simulateQuickVotes(5)}
                      disabled={isCompleted}
                      className="p-4 rounded-xl bg-black/60 hover:bg-white/5 border border-white/10 text-left cursor-pointer disabled:opacity-40"
                    >
                      <div className="font-bold text-xs text-white">+5 Test Votes</div>
                      <div className="text-[11px] text-slate-500 mt-1">Distributes 5 votes across candidates</div>
                    </button>
                    <button
                      onClick={() => {
                        const needed = maxVotes - totalVotes;
                        if (needed > 0) simulateQuickVotes(needed, 'c1');
                      }}
                      disabled={isCompleted}
                      className="p-4 rounded-xl bg-black/60 hover:bg-white/5 border border-white/10 text-left cursor-pointer disabled:opacity-40"
                    >
                      <div className="font-bold text-xs text-emerald-400">Complete Election</div>
                      <div className="text-[11px] text-slate-500 mt-1">Fills remaining votes to {maxVotes}</div>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* RESET CONFIRMATION */}
        {showConfirmReset && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm">
            <div className="w-full max-w-md bg-slate-900 border border-red-500/30 rounded-3xl p-6 space-y-5">
              <h4 className="text-lg font-bold text-white text-center">Start New HITMS Election?</h4>
              <p className="text-xs text-slate-300 text-center leading-relaxed">
                This archives the current <strong className="text-white">{totalVotes} votes</strong>, resets all candidate tallies to 0, and opens voting for all HITMS students again.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowConfirmReset(false)}
                  className="flex-1 py-3 rounded-xl bg-white/5 text-slate-200 font-bold text-xs uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleExecuteReset}
                  className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase cursor-pointer"
                >
                  Confirm Reset
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
