export const DEFAULT_MAX_VOTES = 100;
export const MAX_TOTAL_VOTES = 100;

export interface Candidate {
  id: string;
  name: string;
  rollNumber: string;
  track: string; // Department / Program (e.g., BS Computer Science)
  batch: string; // Batch / Semester (e.g., Batch 2026 • 4th Semester)
  tagline: string;
  bio: string;
  photoUrl: string;
  votes: number;
  color: string;
  accentColor: string;
  manifestoPoints: string[];
  skills: string[];
  socialLinks?: {
    github?: string;
    linkedin?: string;
    email?: string;
  };
}

export interface VoteRecord {
  id: string;
  studentId: string;
  candidateId: string;
  candidateName: string;
  timestamp: string;
  receiptCode: string;
  voteNumber: number;
}

export type ElectionStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED';

export interface WinnerResult {
  isTie: boolean;
  winnerCandidate?: Candidate;
  tiedCandidates?: Candidate[];
  candidates: Candidate[];
  totalVotes: number;
  maxVotes: number;
  voteDifference: number;
  completedAt: string;
}

export interface ElectionHistoryItem {
  id: string;
  electionId: string;
  title: string;
  electionRole?: string;
  startedAt: string;
  completedAt: string;
  maxVotes: number;
  totalVotes: number;
  candidates: Candidate[];
  isTie: boolean;
  winnerName?: string;
  winnerVotes?: number;
}

export interface ElectionState {
  electionId: string;
  title: string;
  electionRole: string; // e.g., 'CR', 'President', 'Vice President', 'General Secretary'
  idPrefix: string; // Optional batch filter (e.g., '24CS'); empty string allows all HITMS IDs
  version: number;
  candidates: Candidate[];
  voteRecords: VoteRecord[];
  votedStudentIds: string[];
  status: ElectionStatus;
  maxVotes: number;
  totalVotes: number;
  soundEnabled: boolean;
  startedAt: string;
  completedAt?: string;
  lastResetAt?: string;
}

export interface DeveloperProfile {
  id: string;
  name: string;
  studentId: string;
  program: string;
  role: string;
  education?: string;
  bio?: string;
  skills?: string[];
  certifications?: string[];
  photoUrl: string;
  githubUrl?: string;
  linkedinUrl?: string;
  isLead?: boolean;
}

/**
 * Helper to expand short role codes like 'CR' into full titles
 */
export function getRoleFullTitle(role: string): string {
  const clean = (role || 'CR').trim();
  if (clean.toUpperCase() === 'CR') return 'Class Representative';
  if (clean.toUpperCase() === 'GR') return 'Girls Representative';
  return clean;
}
