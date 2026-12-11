import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  doc,
  collection,
  onSnapshot,
  setDoc,
  getDoc,
  getDocs,
  runTransaction,
  query,
  orderBy,
  limit,
  serverTimestamp
} from 'firebase/firestore';
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { db, auth } from '../firebase';
import {
  Candidate,
  VoteRecord,
  ElectionStatus,
  WinnerResult,
  ElectionState,
  DEFAULT_MAX_VOTES,
  ElectionHistoryItem,
  getRoleFullTitle
} from '../types';
import { INITIAL_CANDIDATES } from '../data/initialCandidates';
import { validateStudentId, generateReceiptCode } from '../utils/validation';
import { playCelebrationFanfare, playVoteSubmitChime } from '../utils/audio';

interface CastVoteResponse {
  success: boolean;
  message: string;
  receipt?: VoteRecord;
  isFinalVote?: boolean;
}

export interface VoteStatusResult {
  hasVoted: boolean;
  voteRecord?: VoteRecord;
  message: string;
  status: 'valid_voted' | 'valid_not_voted' | 'invalid_id' | 'unauthorized_id';
}

interface ElectionConfigInput {
  title: string;
  electionRole: string;
  maxVotes: number;
  idPrefix: string;
}

interface ElectionContextType {
  electionId: string;
  title: string;
  electionRole: string;
  roleFullTitle: string;
  idPrefix: string;
  candidates: Candidate[];
  voteRecords: VoteRecord[];
  votedStudentIds: string[];
  status: ElectionStatus;
  maxVotes: number;
  totalVotes: number;
  remainingVotes: number;
  participationPercent: number;
  isFull: boolean;
  isCompleted: boolean;
  isActive: boolean;
  isPaused: boolean;
  isLoading: boolean;
  error: string | null;
  winnerResult: WinnerResult | null;
  soundEnabled: boolean;
  showWinnerModal: boolean;
  lastVoteReceipt: VoteRecord | null;
  electionHistory: ElectionHistoryItem[];

  adminUser: User | null;
  isAdminLoggedIn: boolean;

  castVote: (studentId: string, candidateId: string) => Promise<CastVoteResponse>;
  checkVoteStatus: (studentId: string) => Promise<VoteStatusResult>;
  verifyVoteStatus: (studentId: string) => VoteRecord | undefined;
  resetElectionData: () => Promise<{ success: boolean; message: string }>;
  updateMaxVotes: (newLimit: number) => Promise<{ success: boolean; message: string }>;
  updateElectionConfig: (config: ElectionConfigInput) => Promise<{ success: boolean; message: string }>;
  saveCandidates: (updatedCandidates: Candidate[]) => Promise<{ success: boolean; message: string }>;
  togglePause: () => Promise<{ success: boolean; message: string }>;
  toggleSound: () => void;
  openWinnerModal: () => void;
  closeWinnerModal: () => void;
  clearLastVoteReceipt: () => void;
  playWinnerSound: () => void;
  simulateQuickVotes: (count: number, candidatePreference?: 'c1' | 'c2' | 'balanced') => Promise<void>;
  loginWithGoogle: () => Promise<{ success: boolean; message: string }>;
  logoutAdmin: () => Promise<void>;
  fetchElectionHistory: () => Promise<void>;
}

const ElectionContext = createContext<ElectionContextType | null>(null);

const CURRENT_ELECTION_DOC = 'current_election';
const COMMISSIONER_ADMIN_EMAIL = 'muhammadmuneebims@gmail.com';

export const ElectionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [electionState, setElectionState] = useState<ElectionState>({
    electionId: 'hitms_vote_2026_v1',
    title: 'HITMS CR Voting 2026',
    electionRole: 'CR',
    idPrefix: '',
    version: 1,
    candidates: INITIAL_CANDIDATES.map(c => ({ ...c, votes: 0 })),
    voteRecords: [],
    votedStudentIds: [],
    status: 'ACTIVE',
    maxVotes: DEFAULT_MAX_VOTES,
    totalVotes: 0,
    soundEnabled: true,
    startedAt: new Date().toISOString()
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showWinnerModal, setShowWinnerModal] = useState<boolean>(false);
  const [lastVoteReceipt, setLastVoteReceipt] = useState<VoteRecord | null>(null);
  const [electionHistory, setElectionHistory] = useState<ElectionHistoryItem[]>([]);
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(false);

  const celebrationTriggeredElectionId = useRef<string | null>(null);

  // Sync browser tab title dynamically whenever the election title changes
  useEffect(() => {
    document.title = `${electionState.title} | HITMS`;
  }, [electionState.title]);

  const verifyAdminAuthorization = useCallback(async (user: User | null): Promise<boolean> => {
    if (!user) return false;
    try {
      const adminDocByUid = await getDoc(doc(db, 'admins', user.uid));
      if (adminDocByUid.exists()) return true;

      if (user.email) {
        const adminDocByEmail = await getDoc(doc(db, 'admins', user.email.toLowerCase()));
        if (adminDocByEmail.exists()) {
          await setDoc(doc(db, 'admins', user.uid), {
            email: user.email.toLowerCase(),
            displayName: user.displayName || 'Commissioner',
            role: 'commissioner',
            authorizedAt: serverTimestamp()
          }, { merge: true });
          return true;
        }

        if (user.email.toLowerCase() === COMMISSIONER_ADMIN_EMAIL.toLowerCase()) {
          await setDoc(doc(db, 'admins', user.uid), {
            email: user.email.toLowerCase(),
            displayName: user.displayName || 'Election Commissioner',
            role: 'commissioner',
            authorizedAt: serverTimestamp()
          }, { merge: true });
          return true;
        }
      }
    } catch (err) {
      console.warn('Admin authorization check notice:', err);
      if (user.email && user.email.toLowerCase() === COMMISSIONER_ADMIN_EMAIL.toLowerCase()) {
        return true;
      }
    }
    return false;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const isAuthAdmin = await verifyAdminAuthorization(user);
        setAdminUser(isAuthAdmin ? user : null);
        setIsAdminLoggedIn(isAuthAdmin);
      } else {
        setAdminUser(null);
        setIsAdminLoggedIn(false);
      }
    });
    return () => unsubscribe();
  }, [verifyAdminAuthorization]);

  // Real-time Firestore listener for master election document
  useEffect(() => {
    setIsLoading(true);
    const electionDocRef = doc(db, 'elections', CURRENT_ELECTION_DOC);

    const unsubscribe = onSnapshot(
      electionDocRef,
      async (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          const electionId = data.electionId || 'hitms_vote_2026_v1';
          const maxVotes = typeof data.maxVotes === 'number' && data.maxVotes > 0 ? data.maxVotes : DEFAULT_MAX_VOTES;
          const electionRole = (data.electionRole || 'CR').trim();
          const title = (data.title || `HITMS ${electionRole} Voting 2026`).trim();
          const idPrefix = (data.idPrefix || '').trim();

          const candidatesData: Candidate[] = Array.isArray(data.candidates) && data.candidates.length > 0
            ? data.candidates.map((c: any) => ({
                ...c,
                votes: typeof c.votes === 'number' && !isNaN(c.votes) ? Math.max(0, c.votes) : 0
              }))
            : INITIAL_CANDIDATES.map(c => ({ ...c, votes: 0 }));

          const totalVotes = candidatesData.reduce((acc, c) => acc + c.votes, 0);
          const isCompleted = totalVotes >= maxVotes || data.status === 'COMPLETED';
          const currentStatus: ElectionStatus = isCompleted
            ? 'COMPLETED'
            : (data.status === 'PAUSED' ? 'PAUSED' : 'ACTIVE');

          setElectionState(prev => ({
            ...prev,
            electionId,
            title,
            electionRole,
            idPrefix,
            version: data.version || 1,
            candidates: candidatesData,
            status: currentStatus,
            maxVotes,
            totalVotes,
            startedAt: data.startedAt || prev.startedAt,
            completedAt: isCompleted ? (data.completedAt || new Date().toLocaleString()) : undefined,
            lastResetAt: data.lastResetAt
          }));
          setIsLoading(false);
        } else {
          const initialData = {
            electionId: 'hitms_vote_2026_v1',
            title: 'HITMS CR Voting 2026',
            electionRole: 'CR',
            idPrefix: '',
            version: 1,
            candidates: INITIAL_CANDIDATES.map(c => ({ ...c, votes: 0 })),
            status: 'ACTIVE',
            maxVotes: DEFAULT_MAX_VOTES,
            totalVotes: 0,
            startedAt: new Date().toISOString(),
            createdAt: serverTimestamp()
          };

          try {
            await setDoc(electionDocRef, initialData);
            setElectionState(prev => ({
              ...prev,
              ...initialData,
              voteRecords: [],
              votedStudentIds: []
            }));
          } catch (initErr) {
            console.error('Failed to initialize election doc in Firestore', initErr);
          }
          setIsLoading(false);
        }
      },
      (err) => {
        console.error('Firestore onSnapshot error:', err);
        setError('Unable to connect to the HITMS voting server. Please check your network.');
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Real-time listener for vote audit records
  useEffect(() => {
    if (!electionState.electionId) return;

    const votesCollectionRef = collection(db, 'elections', electionState.electionId, 'votes');
    const votesQuery = query(votesCollectionRef, orderBy('voteNumber', 'desc'), limit(500));

    const unsubscribeVotes = onSnapshot(
      votesQuery,
      (snapshot) => {
        const records: VoteRecord[] = [];
        const studentIds: string[] = [];

        snapshot.forEach(docSnap => {
          const rec = docSnap.data() as VoteRecord;
          records.push(rec);
          if (rec.studentId && !studentIds.includes(rec.studentId)) {
            studentIds.push(rec.studentId);
          }
        });

        setElectionState(prev => ({
          ...prev,
          voteRecords: records,
          votedStudentIds: studentIds
        }));
      },
      (err) => {
        console.warn('Live votes listener notice:', err);
      }
    );

    return () => unsubscribeVotes();
  }, [electionState.electionId]);

  const maxVotes = electionState.maxVotes || DEFAULT_MAX_VOTES;
  const totalVotes = electionState.totalVotes || 0;
  const remainingVotes = Math.max(0, maxVotes - totalVotes);
  const participationPercent = Math.min(100, Math.round((totalVotes / maxVotes) * 100));
  const isFull = totalVotes >= maxVotes;
  const isCompleted = isFull || electionState.status === 'COMPLETED';
  const isPaused = electionState.status === 'PAUSED' && !isCompleted;
  const isActive = electionState.status === 'ACTIVE' && !isCompleted && !isPaused;
  const roleFullTitle = getRoleFullTitle(electionState.electionRole);

  // Multi-candidate winner & tie calculation
  const winnerResult: WinnerResult | null = React.useMemo(() => {
    const candidates = electionState.candidates;
    if (!candidates || candidates.length === 0) return null;

    const sorted = [...candidates].sort((a, b) => b.votes - a.votes);
    const topVotes = sorted[0]?.votes ?? 0;
    const topCandidates = sorted.filter(c => c.votes === topVotes);
    const isTie = sorted.length > 1 && topCandidates.length > 1;
    const winnerCandidate = isTie ? undefined : sorted[0];
    const secondVotes = sorted[1]?.votes ?? 0;
    const voteDifference = Math.max(0, topVotes - secondVotes);

    return {
      isTie,
      winnerCandidate,
      tiedCandidates: isTie ? topCandidates : undefined,
      candidates: sorted,
      totalVotes,
      maxVotes,
      voteDifference,
      completedAt: electionState.completedAt || new Date().toLocaleString()
    };
  }, [electionState.candidates, totalVotes, maxVotes, electionState.completedAt]);

  useEffect(() => {
    if (isCompleted && totalVotes >= maxVotes && celebrationTriggeredElectionId.current !== electionState.electionId) {
      celebrationTriggeredElectionId.current = electionState.electionId;
      setShowWinnerModal(true);
      if (electionState.soundEnabled) {
        playCelebrationFanfare();
      }
    }
  }, [isCompleted, totalVotes, maxVotes, electionState.electionId, electionState.soundEnabled]);

  const verifyVoteStatus = useCallback((studentId: string): VoteRecord | undefined => {
    const clean = studentId.trim().toUpperCase();
    return electionState.voteRecords.find(r => r.studentId.toUpperCase() === clean);
  }, [electionState.voteRecords]);

  const checkVoteStatus = useCallback(async (studentId: string): Promise<VoteStatusResult> => {
    const validation = validateStudentId(studentId, electionState.idPrefix);
    if (!validation.isValid || !validation.cleanId) {
      return {
        hasVoted: false,
        status: 'invalid_id',
        message: validation.error || 'Invalid HITMS Student ID.'
      };
    }

    const cleanId = validation.cleanId;

    try {
      try {
        const authDocRef = doc(db, 'authorized_students', cleanId);
        const authSnap = await getDoc(authDocRef);
        if (authSnap.exists() && authSnap.data()?.authorized === false) {
          return {
            hasVoted: false,
            status: 'unauthorized_id',
            message: `Unauthorized Student ID. ${cleanId} is not eligible to vote in this HITMS election.`
          };
        }
      } catch {
        // Optional roster collection not seeded
      }

      const voterDocRef = doc(db, 'elections', electionState.electionId, 'voted_students', cleanId);
      const voterSnap = await getDoc(voterDocRef);

      if (voterSnap.exists()) {
        const voterData = voterSnap.data();
        const record: VoteRecord = {
          id: voterData.id || `VR-${cleanId}`,
          studentId: cleanId,
          candidateId: voterData.candidateId,
          candidateName: voterData.candidateName,
          timestamp: voterData.timestamp || 'Recorded',
          receiptCode: voterData.receiptCode || 'HITMS-VERIFIED',
          voteNumber: voterData.voteNumber || 1
        };

        return {
          hasVoted: true,
          voteRecord: record,
          status: 'valid_voted',
          message: `You have already voted with HITMS ID ${cleanId}.`
        };
      }

      return {
        hasVoted: false,
        status: 'valid_not_voted',
        message: `Student ID ${cleanId} has not voted yet and is eligible.`
      };
    } catch (err) {
      console.error('Error verifying vote status in Firestore:', err);
      const localRec = electionState.voteRecords.find(r => r.studentId.toUpperCase() === cleanId);
      if (localRec) {
        return {
          hasVoted: true,
          voteRecord: localRec,
          status: 'valid_voted',
          message: `You have already voted with HITMS ID ${cleanId}.`
        };
      }
      return {
        hasVoted: false,
        status: 'valid_not_voted',
        message: `Student ID ${cleanId} is eligible to vote.`
      };
    }
  }, [electionState.electionId, electionState.idPrefix, electionState.voteRecords]);

  const castVote = useCallback(async (studentId: string, candidateId: string): Promise<CastVoteResponse> => {
    const validation = validateStudentId(studentId, electionState.idPrefix);
    if (!validation.isValid || !validation.cleanId) {
      return {
        success: false,
        message: validation.error || 'Please enter a valid HITMS Student ID.'
      };
    }
    const cleanId = validation.cleanId;

    try {
      const currentDocRef = doc(db, 'elections', CURRENT_ELECTION_DOC);

      const transactionResult = await runTransaction(db, async (transaction) => {
        const electionSnap = await transaction.get(currentDocRef);
        if (!electionSnap.exists()) {
          throw new Error('Unable to connect to the HITMS voting server. Election not initialized.');
        }

        const data = electionSnap.data();
        const electionId = data.electionId || 'hitms_vote_2026_v1';
        const electionRole = data.electionRole || 'CR';
        const limitVotes = typeof data.maxVotes === 'number' && data.maxVotes > 0 ? data.maxVotes : DEFAULT_MAX_VOTES;

        if (data.status === 'PAUSED') {
          throw new Error('Voting is temporarily paused by the Election Commissioner.');
        }

        const existingCandidates: Candidate[] = Array.isArray(data.candidates)
          ? data.candidates.map((c: any) => ({
              ...c,
              votes: typeof c.votes === 'number' && !isNaN(c.votes) ? Math.max(0, c.votes) : 0
            }))
          : INITIAL_CANDIDATES.map(c => ({ ...c, votes: 0 }));

        const currentTotal = existingCandidates.reduce((acc, c) => acc + c.votes, 0);

        if (currentTotal >= limitVotes || data.status === 'COMPLETED') {
          throw new Error('Election vote capacity limit reached.');
        }

        const candIndex = existingCandidates.findIndex(c => c.id === candidateId);
        if (candIndex === -1) {
          throw new Error('Selected candidate not found on the ballot.');
        }

        const voterDocRef = doc(db, 'elections', electionId, 'voted_students', cleanId);
        const voterSnap = await transaction.get(voterDocRef);

        if (voterSnap.exists()) {
          throw new Error('This HITMS Student ID has already cast a vote.');
        }

        const newTotalVotes = currentTotal + 1;
        const targetCandidate = existingCandidates[candIndex];
        existingCandidates[candIndex] = {
          ...targetCandidate,
          votes: (targetCandidate.votes || 0) + 1
        };

        const isFinalVote = newTotalVotes >= limitVotes;
        const now = new Date();
        const timestampStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' - ' + now.toLocaleDateString();
        const receiptCode = generateReceiptCode(cleanId, candIndex, newTotalVotes, electionRole);

        const newReceipt: VoteRecord = {
          id: `VR-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          studentId: cleanId,
          candidateId: targetCandidate.id,
          candidateName: targetCandidate.name,
          timestamp: timestampStr,
          receiptCode,
          voteNumber: newTotalVotes
        };

        transaction.set(voterDocRef, {
          studentId: cleanId,
          candidateId: targetCandidate.id,
          candidateName: targetCandidate.name,
          timestamp: timestampStr,
          receiptCode,
          voteNumber: newTotalVotes,
          createdAt: serverTimestamp()
        });

        const voteAuditDocRef = doc(db, 'elections', electionId, 'votes', newReceipt.id);
        transaction.set(voteAuditDocRef, {
          ...newReceipt,
          createdAt: serverTimestamp()
        });

        const updatePayload: any = {
          candidates: existingCandidates,
          totalVotes: newTotalVotes,
          status: isFinalVote ? 'COMPLETED' : data.status,
          updatedAt: serverTimestamp()
        };

        if (isFinalVote) {
          updatePayload.completedAt = now.toLocaleString();
        }

        transaction.update(currentDocRef, updatePayload);

        return {
          receipt: newReceipt,
          isFinalVote,
          candidateName: targetCandidate.name
        };
      });

      setLastVoteReceipt(transactionResult.receipt);

      if (electionState.soundEnabled) {
        if (transactionResult.isFinalVote) {
          playCelebrationFanfare();
        } else {
          playVoteSubmitChime();
        }
      }

      return {
        success: true,
        message: transactionResult.isFinalVote
          ? `Final ${maxVotes}th vote recorded! Election is now COMPLETED.`
          : `Vote successfully cast for ${transactionResult.candidateName}!`,
        receipt: transactionResult.receipt,
        isFinalVote: transactionResult.isFinalVote
      };
    } catch (err: any) {
      console.error('castVote transaction failure:', err);
      return {
        success: false,
        message: err.message || 'Unable to connect to the voting server. Please try again.'
      };
    }
  }, [electionState.idPrefix, electionState.soundEnabled, maxVotes]);

  // Admin: Update Election Title, Role (CR / President / etc.), Vote Cap & ID Prefix
  const updateElectionConfig = useCallback(async (config: ElectionConfigInput): Promise<{ success: boolean; message: string }> => {
    if (!isAdminLoggedIn || !auth.currentUser) {
      return { success: false, message: 'Unauthorized: Commissioner login required.' };
    }
    if (config.maxVotes < 1) {
      return { success: false, message: 'Maximum votes must be at least 1.' };
    }

    try {
      const currentDocRef = doc(db, 'elections', CURRENT_ELECTION_DOC);
      const docSnap = await getDoc(currentDocRef);
      if (!docSnap.exists()) {
        return { success: false, message: 'Election document not found.' };
      }

      const data = docSnap.data();
      const currentTotal = Array.isArray(data.candidates)
        ? data.candidates.reduce((acc: number, c: any) => acc + (c.votes || 0), 0)
        : 0;

      const isCompletedNow = currentTotal >= config.maxVotes;
      const cleanRole = (config.electionRole || 'CR').trim();
      const cleanTitle = (config.title || `HITMS ${cleanRole} Voting`).trim();

      await setDoc(currentDocRef, {
        ...data,
        title: cleanTitle,
        electionRole: cleanRole,
        idPrefix: (config.idPrefix || '').trim().toUpperCase(),
        maxVotes: config.maxVotes,
        status: isCompletedNow ? 'COMPLETED' : (data.status === 'PAUSED' ? 'PAUSED' : 'ACTIVE'),
        completedAt: isCompletedNow ? (data.completedAt || new Date().toLocaleString()) : null,
        updatedAt: serverTimestamp()
      }, { merge: true });

      return {
        success: true,
        message: `Updated election to "${cleanTitle}" (${cleanRole}) with ${config.maxVotes}-vote cap.`
      };
    } catch (err: any) {
      console.error('Failed to update election config:', err);
      return {
        success: false,
        message: err.message || 'Failed to update election settings.'
      };
    }
  }, [isAdminLoggedIn]);

  // Admin: Add, Edit, or Remove Candidates (with uploaded photos & bios)
  const saveCandidates = useCallback(async (updatedCandidates: Candidate[]): Promise<{ success: boolean; message: string }> => {
    if (!isAdminLoggedIn || !auth.currentUser) {
      return { success: false, message: 'Unauthorized: Commissioner login required.' };
    }
    if (!updatedCandidates || updatedCandidates.length < 2) {
      return { success: false, message: 'At least 2 candidates are required on the ballot.' };
    }

    try {
      const currentDocRef = doc(db, 'elections', CURRENT_ELECTION_DOC);
      const docSnap = await getDoc(currentDocRef);
      if (!docSnap.exists()) {
        return { success: false, message: 'Election document not found.' };
      }

      const data = docSnap.data();
      const sanitizedCandidates = updatedCandidates.map(c => ({
        ...c,
        votes: typeof c.votes === 'number' && !isNaN(c.votes) ? Math.max(0, c.votes) : 0
      }));
      const recalculatedTotal = sanitizedCandidates.reduce((sum, c) => sum + c.votes, 0);

      await setDoc(currentDocRef, {
        ...data,
        candidates: sanitizedCandidates,
        totalVotes: recalculatedTotal,
        updatedAt: serverTimestamp()
      }, { merge: true });

      return {
        success: true,
        message: `Saved ${sanitizedCandidates.length} candidate profiles to the live HITMS ballot.`
      };
    } catch (err: any) {
      console.error('Failed to save candidates:', err);
      return {
        success: false,
        message: err.message || 'Failed to save candidate updates. Ensure uploaded photos are under 200KB each.'
      };
    }
  }, [isAdminLoggedIn]);

  const updateMaxVotes = useCallback(async (newLimit: number) => {
    return updateElectionConfig({
      title: electionState.title,
      electionRole: electionState.electionRole,
      maxVotes: newLimit,
      idPrefix: electionState.idPrefix
    });
  }, [updateElectionConfig, electionState.title, electionState.electionRole, electionState.idPrefix]);

  const togglePause = useCallback(async (): Promise<{ success: boolean; message: string }> => {
    if (!isAdminLoggedIn || !auth.currentUser) {
      return { success: false, message: 'Unauthorized: Commissioner login required.' };
    }

    try {
      const currentDocRef = doc(db, 'elections', CURRENT_ELECTION_DOC);
      const docSnap = await getDoc(currentDocRef);
      if (!docSnap.exists()) {
        return { success: false, message: 'Election document not found.' };
      }

      const data = docSnap.data();
      if (data.status === 'COMPLETED' || totalVotes >= maxVotes) {
        return { success: false, message: 'Cannot pause an election that has already completed.' };
      }

      const nextStatus: ElectionStatus = data.status === 'PAUSED' ? 'ACTIVE' : 'PAUSED';
      await setDoc(currentDocRef, {
        ...data,
        status: nextStatus,
        updatedAt: serverTimestamp()
      }, { merge: true });

      return {
        success: true,
        message: nextStatus === 'PAUSED' ? 'Voting has been PAUSED.' : 'Voting has RESUMED.'
      };
    } catch (err: any) {
      console.error('Failed to toggle pause in Firebase:', err);
      return {
        success: false,
        message: err.message || 'Failed to toggle pause state.'
      };
    }
  }, [isAdminLoggedIn, totalVotes, maxVotes]);

  // Reset election while preserving current candidates (resetting their votes to 0) and current title/role
  const resetElectionData = useCallback(async (): Promise<{ success: boolean; message: string }> => {
    if (!isAdminLoggedIn || !auth.currentUser) {
      return { success: false, message: 'Unauthorized: Commissioner login required.' };
    }

    try {
      const currentDocRef = doc(db, 'elections', CURRENT_ELECTION_DOC);
      const docSnap = await getDoc(currentDocRef);

      if (docSnap.exists()) {
        const oldData = docSnap.data();
        const oldCandidates: Candidate[] = Array.isArray(oldData.candidates) ? oldData.candidates : [];
        const oldTotal = oldCandidates.reduce((sum, c) => sum + (c.votes || 0), 0);

        if (oldTotal > 0 || oldData.status === 'COMPLETED') {
          const sorted = [...oldCandidates].sort((a, b) => (b.votes || 0) - (a.votes || 0));
          const topVotes = sorted[0]?.votes || 0;
          const topCount = sorted.filter(c => (c.votes || 0) === topVotes).length;
          const isTie = sorted.length > 1 && topCount > 1;
          const winner = !isTie ? sorted[0] : undefined;

          const historyDocRef = doc(collection(db, 'election_history'));
          await setDoc(historyDocRef, {
            electionId: oldData.electionId || `election_${Date.now()}`,
            title: oldData.title || electionState.title,
            electionRole: oldData.electionRole || electionState.electionRole,
            startedAt: oldData.startedAt || new Date().toISOString(),
            completedAt: oldData.completedAt || new Date().toLocaleString(),
            maxVotes: oldData.maxVotes || maxVotes,
            totalVotes: oldTotal,
            candidates: oldCandidates,
            isTie,
            winnerName: winner?.name || null,
            winnerVotes: winner?.votes || 0,
            archivedAt: serverTimestamp()
          });
        }
      }

      const newElectionId = `hitms_vote_${Date.now()}`;
      const resetCandidates = (electionState.candidates.length > 0 ? electionState.candidates : INITIAL_CANDIDATES)
        .map(c => ({ ...c, votes: 0 }));

      await setDoc(currentDocRef, {
        electionId: newElectionId,
        title: electionState.title,
        electionRole: electionState.electionRole,
        idPrefix: electionState.idPrefix,
        version: (electionState.version || 1) + 1,
        candidates: resetCandidates,
        status: 'ACTIVE',
        maxVotes: electionState.maxVotes || DEFAULT_MAX_VOTES,
        totalVotes: 0,
        startedAt: new Date().toISOString(),
        completedAt: null,
        lastResetAt: new Date().toLocaleString(),
        updatedAt: serverTimestamp()
      });

      celebrationTriggeredElectionId.current = null;
      setShowWinnerModal(false);
      setLastVoteReceipt(null);

      return {
        success: true,
        message: `New election initialized! Candidate votes reset to 0 / ${electionState.maxVotes || DEFAULT_MAX_VOTES}.`
      };
    } catch (err: any) {
      console.error('Failed to reset election in Firebase:', err);
      return {
        success: false,
        message: err.message || 'Failed to reset election.'
      };
    }
  }, [isAdminLoggedIn, electionState, maxVotes]);

  const fetchElectionHistory = useCallback(async () => {
    try {
      const historyCollection = collection(db, 'election_history');
      const q = query(historyCollection, orderBy('archivedAt', 'desc'), limit(20));
      const snap = await getDocs(q);
      const items: ElectionHistoryItem[] = [];
      snap.forEach(docSnap => {
        const d = docSnap.data();
        items.push({
          id: docSnap.id,
          electionId: d.electionId || docSnap.id,
          title: d.title || 'HITMS Election',
          electionRole: d.electionRole || 'CR',
          startedAt: d.startedAt || '',
          completedAt: d.completedAt || '',
          maxVotes: d.maxVotes || DEFAULT_MAX_VOTES,
          totalVotes: d.totalVotes || 0,
          candidates: d.candidates || [],
          isTie: !!d.isTie,
          winnerName: d.winnerName,
          winnerVotes: d.winnerVotes
        });
      });
      setElectionHistory(items);
    } catch (err) {
      console.warn('Could not fetch election history:', err);
    }
  }, []);

  const loginWithGoogle = useCallback(async (): Promise<{ success: boolean; message: string }> => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });

      const userCredential = await signInWithPopup(auth, provider);
      const user = userCredential.user;
      const isAuth = await verifyAdminAuthorization(user);

      if (!isAuth) {
        await signOut(auth);
        setAdminUser(null);
        setIsAdminLoggedIn(false);
        return {
          success: false,
          message: `Access Denied: Google account (${user.email || user.uid}) is not authorized as an Election Commissioner.`
        };
      }

      setAdminUser(user);
      setIsAdminLoggedIn(true);

      return {
        success: true,
        message: `Welcome Commissioner! Authenticated as ${user.displayName || user.email}.`
      };
    } catch (err: any) {
      console.error('Firebase Google Auth error during admin login:', err);
      return {
        success: false,
        message: err.message || 'Google Sign-In failed. Please try again.'
      };
    }
  }, [verifyAdminAuthorization]);

  const logoutAdmin = useCallback(async () => {
    try {
      await signOut(auth);
    } finally {
      setAdminUser(null);
      setIsAdminLoggedIn(false);
    }
  }, []);

  const toggleSound = useCallback(() => {
    setElectionState(prev => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const openWinnerModal = useCallback(() => setShowWinnerModal(true), []);
  const closeWinnerModal = useCallback(() => setShowWinnerModal(false), []);
  const clearLastVoteReceipt = useCallback(() => setLastVoteReceipt(null), []);
  const playWinnerSound = useCallback(() => {
    if (electionState.soundEnabled) playCelebrationFanfare();
  }, [electionState.soundEnabled]);

  const simulateQuickVotes = useCallback(async (count: number, preference: 'c1' | 'c2' | 'balanced' = 'balanced') => {
    if (!isAdminLoggedIn || isCompleted || totalVotes >= maxVotes) return;

    const availableSlots = maxVotes - totalVotes;
    const votesToAdd = Math.min(count, availableSlots);
    if (votesToAdd <= 0) return;

    const prefix = electionState.idPrefix || '24CS';
    for (let i = 0; i < votesToAdd; i++) {
      const mockId = `${prefix}${Math.floor(1000 + Math.random() * 8999)}`;
      let candIdx = 0;
      if (preference === 'c1') candIdx = 0;
      else if (preference === 'c2') candIdx = 1;
      else candIdx = Math.floor(Math.random() * electionState.candidates.length);

      const chosen = electionState.candidates[candIdx] || electionState.candidates[0];
      await castVote(mockId, chosen.id);
    }
  }, [isAdminLoggedIn, isCompleted, totalVotes, maxVotes, electionState.idPrefix, electionState.candidates, castVote]);

  return (
    <ElectionContext.Provider
      value={{
        electionId: electionState.electionId,
        title: electionState.title,
        electionRole: electionState.electionRole,
        roleFullTitle,
        idPrefix: electionState.idPrefix,
        candidates: electionState.candidates,
        voteRecords: electionState.voteRecords,
        votedStudentIds: electionState.votedStudentIds,
        status: electionState.status,
        maxVotes,
        totalVotes,
        remainingVotes,
        participationPercent,
        isFull,
        isCompleted,
        isActive,
        isPaused,
        isLoading,
        error,
        winnerResult,
        soundEnabled: electionState.soundEnabled,
        showWinnerModal,
        lastVoteReceipt,
        electionHistory,
        adminUser,
        isAdminLoggedIn,
        castVote,
        checkVoteStatus,
        verifyVoteStatus,
        resetElectionData,
        updateMaxVotes,
        updateElectionConfig,
        saveCandidates,
        togglePause,
        toggleSound,
        openWinnerModal,
        closeWinnerModal,
        clearLastVoteReceipt,
        playWinnerSound,
        simulateQuickVotes,
        loginWithGoogle,
        logoutAdmin,
        fetchElectionHistory
      }}
    >
      {children}
    </ElectionContext.Provider>
  );
};

export const useElection = () => {
  const context = useContext(ElectionContext);
  if (!context) {
    throw new Error('useElection must be used within an ElectionProvider');
  }
  return context;
};
