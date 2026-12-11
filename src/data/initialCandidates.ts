import { Candidate } from '../types';

export const INITIAL_CANDIDATES: Candidate[] = [
  {
    id: 'candidate-1',
    name: 'Muhammad Ahmed',
    rollNumber: '24CS015',
    track: 'BS Computer Science',
    batch: 'HITMS • Batch 2026',
    tagline: 'Empowering HITMS Students with Tech Workshops, Open Collaboration & Transparent Representation',
    bio: 'Dedicated Computer Science student and active event organizer at HITMS. Focused on transparent communication between students and faculty, organizing coding hackathons, and ensuring every student voice is heard.',
    photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
    votes: 0,
    color: 'emerald',
    accentColor: '#10B981',
    manifestoPoints: [
      'Organize weekly peer-to-peer coding study circles & exam revision sessions.',
      'Establish a structured student feedback channel for rapid faculty coordination.',
      'Maintain a shared repository for lecture notes, lab manuals, and past papers.',
      'Host career prep mock interviews and tech talks with industry mentors.',
      'Advocate for extended computer lab access and modern campus resources.'
    ],
    skills: ['Full-Stack Dev', 'Team Leadership', 'Event Management', 'Public Speaking'],
    socialLinks: {
      email: 'ahmed.student@hitms.edu.pk'
    }
  },
  {
    id: 'candidate-2',
    name: 'Syed Hamza Ali',
    rollNumber: '24SE042',
    track: 'BS Software Engineering',
    batch: 'HITMS • Batch 2026',
    tagline: 'Bridging Classroom Learning with Practical Industry Projects, Discipline & Student Welfare',
    bio: 'Passionate Software Engineering student and society coordinator at HITMS. Committed to building a collaborative campus culture and connecting students with real-world internships and project teams.',
    photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
    votes: 0,
    color: 'blue',
    accentColor: '#3B82F6',
    manifestoPoints: [
      'Bring guest speakers from leading software houses to HITMS Hyderabad.',
      'Form cross-semester project teams to build portfolio-ready applications.',
      'Coordinate fair, conflict-free assignment and quiz schedules with faculty.',
      'Organize campus tech competitions and student networking events.',
      'Provide mentorship and doubt-clearing support for incoming batches.'
    ],
    skills: ['Software Engineering', 'Student Advocacy', 'Project Planning', 'Cloud Systems'],
    socialLinks: {
      email: 'hamza.student@hitms.edu.pk'
    }
  }
];
