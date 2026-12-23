import type {
  AnalyticsData,
  AnalyticsInsight,
  DashboardData,
  Flashcard,
  QuizAttempt,
  StudyMaterial,
  StudyPlan,
  StudySummary,
} from '../types.ts';

function isoDaysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export const DEMO_MATERIALS: StudyMaterial[] = [
  {
    id: 101,
    title: 'Cellular Respiration & ATP Synthesis',
    subject: 'Biology',
    fileName: 'cellular_respiration_ch7.pdf',
    fileType: 'pdf',
    fileSize: 412800,
    wordCount: 1840,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
    extractedText:
      'Cellular respiration is the set of metabolic reactions that convert biochemical energy from nutrients into adenosine triphosphate (ATP), releasing waste products. It consists of four main stages: glycolysis in the cytosol, pyruvate oxidation in the mitochondrial matrix, the citric acid cycle (Krebs cycle), and oxidative phosphorylation across the inner mitochondrial membrane.\n\nGlycolysis breaks one 6-carbon glucose molecule into two 3-carbon pyruvate molecules, yielding a net gain of 2 ATP and 2 NADH without requiring oxygen. In aerobic conditions, pyruvate enters the mitochondria and is converted to acetyl-CoA, releasing CO2 and generating NADH.\n\nThe citric acid cycle completes the oxidation of glucose derivatives, producing 2 ATP (or GTP), 6 NADH, and 2 FADH2 per glucose. Finally, the electron transport chain transfers electrons from NADH and FADH2 to oxygen (the final electron acceptor), pumping protons across the inner membrane to drive ATP synthase via chemiosmosis, yielding roughly 26 to 28 ATP.',
  },
  {
    id: 102,
    title: 'CPU Scheduling & Deadlock Prevention',
    subject: 'Operating Systems',
    fileName: 'os_scheduling_lecture05.docx',
    fileType: 'docx',
    fileSize: 289400,
    wordCount: 1420,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    extractedText:
      'CPU scheduling determines which ready process runs next on the processor. Common algorithms include First-Come, First-Served (FCFS), Shortest Job First (SJF), Priority Scheduling, and Round Robin (RR). FCFS is simple but suffers from the convoy effect when long jobs block short jobs. Round Robin assigns a fixed time quantum to each process in a cyclic queue, improving responsiveness in time-sharing systems.\n\nA deadlock occurs when a set of processes are permanently blocked because each holds a resource needed by another. The four Coffman conditions must hold simultaneously for deadlock: mutual exclusion, hold and wait, no preemption, and circular wait. Deadlock prevention breaks at least one of these conditions, such as imposing a global ordering on resource requests to eliminate circular wait.',
  },
  {
    id: 103,
    title: 'Macroeconomic Fiscal & Monetary Policy',
    subject: 'Economics',
    fileName: 'macro_policy_notes.txt',
    fileType: 'txt',
    fileSize: 18420,
    wordCount: 1120,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(),
    extractedText:
      'Governments stabilize business cycles using fiscal policy (taxation and government spending) and monetary policy (central bank control over interest rates and money supply). Expansionary fiscal policy increases spending or cuts taxes during recessions to boost aggregate demand, though it may raise budget deficits and partially crowd out private investment.\n\nContractionary monetary policy raises policy interest rates through open-market sales of government bonds to cool inflation. Lower aggregate demand moderates price growth but can temporarily increase unemployment. Economists evaluate these trade-offs using the short-run Phillips curve and the multiplier effect.',
  },
];

export const DEMO_SUMMARIES: StudySummary[] = [
  {
    id: 201,
    materialId: 101,
    materialTitle: 'Cellular Respiration & ATP Synthesis',
    subject: 'Biology',
    mode: 'detailed',
    title: 'Sample Study Guide: Cellular Respiration Stages',
    overview:
      'Sample demo summary illustrating how glucose energy is converted step-by-step into ATP inside eukaryotic cells, moving from anaerobic glycolysis to oxygen-dependent oxidative phosphorylation.',
    sections: [
      {
        heading: '1. Glycolysis (Cytosol)',
        bullets: [
          'Splits one 6-carbon glucose into two 3-carbon pyruvate molecules.',
          'Occurs outside the mitochondria and does not require oxygen.',
          'Produces a net yield of 2 ATP and 2 NADH energy carriers.',
        ],
        simpleExplanation:
          'Think of glycolysis as the opening step that cracks a large bill (glucose) into two smaller bills (pyruvate) so your cells can spend them more easily.',
      },
      {
        heading: '2. Citric Acid Cycle (Mitochondrial Matrix)',
        bullets: [
          'Pyruvate converts to acetyl-CoA, releasing carbon dioxide.',
          'Generates electron carriers: 6 NADH and 2 FADH2 per glucose.',
          'Directly creates 2 ATP molecules through substrate-level phosphorylation.',
        ],
        simpleExplanation:
          'This cycle works like a recharge station: it harvests high-energy electrons onto shuttle trucks (NADH and FADH2) headed for the final power plant.',
      },
      {
        heading: '3. Oxidative Phosphorylation (Inner Membrane)',
        bullets: [
          'Electron transport chain pumps protons (H+) into the intermembrane space.',
          'Oxygen serves as the final electron acceptor, forming water (H2O).',
          'ATP synthase uses the proton gradient (chemiosmosis) to produce 26–28 ATP.',
        ],
        simpleExplanation:
          'Protons flow back through ATP synthase like water rushing through a hydroelectric dam, spinning a molecular turbine that builds most of your cell’s ATP.',
      },
    ],
    keyConcepts: [
      { term: 'ATP', definition: 'Primary energy currency used to power cellular work.' },
      { term: 'Chemiosmosis', definition: 'Diffusion of protons across a membrane through ATP synthase to synthesize ATP.' },
      { term: 'NADH & FADH2', definition: 'Electron carrier molecules that transport energy to the electron transport chain.' },
      { term: 'Final Electron Acceptor', definition: 'Oxygen (O2), which accepts electrons and combines with H+ to produce water.' },
    ],
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  },
  {
    id: 202,
    materialId: 102,
    materialTitle: 'CPU Scheduling & Deadlock Prevention',
    subject: 'Operating Systems',
    mode: 'short',
    title: 'Sample Quick Review: Scheduling & Deadlocks',
    overview:
      'Sample concise overview of how operating systems share CPU time fairly and prevent processes from permanently blocking one another.',
    sections: [
      {
        heading: 'CPU Scheduling Trade-offs',
        bullets: [
          'FCFS can trigger the convoy effect when long tasks block short ones.',
          'SJF minimizes average waiting time but needs burst-time estimates.',
          'Round Robin uses a fixed time quantum for responsive multitasking.',
        ],
        simpleExplanation:
          'Round Robin acts like taking turns on a single oven with a kitchen timer so nobody waits forever for a quick meal.',
      },
      {
        heading: 'Four Conditions for Deadlock',
        bullets: [
          'Mutual exclusion, hold and wait, no preemption, and circular wait.',
          'Breaking any single condition prevents deadlocks from forming.',
        ],
        simpleExplanation:
          'Deadlock is like a four-way gridlock where every car needs the space occupied by the car ahead of it.',
      },
    ],
    keyConcepts: [
      { term: 'Time Quantum', definition: 'Fixed CPU slice given to each process in Round Robin scheduling.' },
      { term: 'Convoy Effect', definition: 'Slowdown caused when many short processes wait behind one long process.' },
      { term: 'Circular Wait', definition: 'Closed chain of processes each waiting for a resource held by the next.' },
    ],
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
];

export const DEMO_FLASHCARDS: Flashcard[] = [
  {
    id: 301,
    materialId: 101,
    materialTitle: 'Cellular Respiration & ATP Synthesis',
    subject: 'Biology',
    topic: 'Glycolysis',
    question: 'Where does glycolysis take place and does it require oxygen?',
    answer: 'Glycolysis takes place in the cytosol and does not require oxygen (it is anaerobic).',
    status: 'known',
    lastReviewedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  },
  {
    id: 302,
    materialId: 101,
    materialTitle: 'Cellular Respiration & ATP Synthesis',
    subject: 'Biology',
    topic: 'Oxidative Phosphorylation',
    question: 'What is the final electron acceptor in the electron transport chain?',
    answer: 'Oxygen (O2), which combines with electrons and protons (H+) to form water.',
    status: 'known',
    lastReviewedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  },
  {
    id: 303,
    materialId: 101,
    materialTitle: 'Cellular Respiration & ATP Synthesis',
    subject: 'Biology',
    topic: 'Citric Acid Cycle',
    question: 'How many NADH and FADH2 are generated per glucose in the citric acid cycle?',
    answer: '6 NADH and 2 FADH2 (plus 2 ATP/GTP) per glucose molecule across two turns of the cycle.',
    status: 'review',
    lastReviewedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  },
  {
    id: 304,
    materialId: 102,
    materialTitle: 'CPU Scheduling & Deadlock Prevention',
    subject: 'Operating Systems',
    topic: 'Deadlock Conditions',
    question: 'Name the four Coffman conditions required simultaneously for deadlock.',
    answer: 'Mutual exclusion, hold and wait, no preemption, and circular wait.',
    status: 'review',
    lastReviewedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  },
  {
    id: 305,
    materialId: 102,
    materialTitle: 'CPU Scheduling & Deadlock Prevention',
    subject: 'Operating Systems',
    topic: 'CPU Scheduling',
    question: 'Which scheduling algorithm prevents starvation by rotating processes after a fixed time quantum?',
    answer: 'Round Robin (RR) scheduling rotates through the ready queue using equal time slices.',
    status: 'known',
    lastReviewedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  },
  {
    id: 306,
    materialId: 103,
    materialTitle: 'Macroeconomic Fiscal & Monetary Policy',
    subject: 'Economics',
    topic: 'Monetary Policy',
    question: 'How does a central bank typically cool high inflation using open-market operations?',
    answer: 'It sells government bonds, lowering bank reserves and raising interest rates to moderate aggregate demand.',
    status: 'new',
    lastReviewedAt: null,
    createdAt: new Date().toISOString(),
  },
];

export const DEMO_QUIZZES: QuizAttempt[] = [
  {
    id: 401,
    materialId: 101,
    materialTitle: 'Cellular Respiration & ATP Synthesis',
    subject: 'Biology',
    title: 'Sample Quiz: Cellular Respiration Basics',
    totalQuestions: 4,
    score: 3,
    percentage: 75,
    answers: [1, 2, 0, 1],
    completedAt: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
    questions: [
      {
        question: 'Which stage of cellular respiration generates the greatest amount of ATP?',
        options: ['Glycolysis', 'Oxidative phosphorylation', 'Pyruvate oxidation', 'Citric acid cycle'],
        correctIndex: 1,
        explanation: 'Oxidative phosphorylation produces roughly 26–28 ATP via chemiosmosis, far exceeding earlier stages.',
        topic: 'Oxidative Phosphorylation',
      },
      {
        question: 'What molecule enters the citric acid cycle after pyruvate oxidation?',
        options: ['Glucose-6-phosphate', 'Lactate', 'Acetyl-CoA', 'FADH2'],
        correctIndex: 2,
        explanation: 'Pyruvate is oxidized into 2-carbon acetyl-CoA before entering the citric acid cycle.',
        topic: 'Citric Acid Cycle',
      },
      {
        question: 'What is the net ATP gain directly produced during glycolysis?',
        options: ['2 ATP', '4 ATP', '12 ATP', '28 ATP'],
        correctIndex: 0,
        explanation: 'Glycolysis produces 4 ATP total but consumes 2 ATP during the investment phase, leaving a net gain of 2 ATP.',
        topic: 'Glycolysis',
      },
      {
        question: 'Which molecule serves as the final electron acceptor in aerobic respiration?',
        options: ['Carbon dioxide', 'ATP synthase', 'NAD+', 'Oxygen'],
        correctIndex: 3,
        explanation: 'Oxygen accepts low-energy electrons at the end of the electron transport chain and forms water.',
        topic: 'Oxidative Phosphorylation',
      },
    ],
  },
  {
    id: 402,
    materialId: 102,
    materialTitle: 'CPU Scheduling & Deadlock Prevention',
    subject: 'Operating Systems',
    title: 'Sample Quiz: Scheduling & Deadlocks',
    totalQuestions: 4,
    score: 2,
    percentage: 50,
    answers: [0, 1, 2, 0],
    completedAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
    questions: [
      {
        question: 'What performance issue affects FCFS when a long CPU burst arrives before several short bursts?',
        options: ['Convoy effect', 'Thrashing', 'Fragmentation', 'Starvation of long jobs'],
        correctIndex: 0,
        explanation: 'The convoy effect occurs when short jobs wait behind one long-running process in FCFS.',
        topic: 'CPU Scheduling',
      },
      {
        question: 'Enforcing a strict global ordering on resource lock requests breaks which deadlock condition?',
        options: ['Mutual exclusion', 'No preemption', 'Hold and wait', 'Circular wait'],
        correctIndex: 3,
        explanation: 'Global ordering makes it impossible for processes to form a cycle of waiting requests.',
        topic: 'Deadlock Conditions',
      },
      {
        question: 'Which scheduling algorithm prioritizes interactivity using a fixed time quantum?',
        options: ['FCFS', 'SJF', 'Round Robin', 'Batch FIFO'],
        correctIndex: 2,
        explanation: 'Round Robin cycles through ready processes with fixed time quanta to guarantee responsiveness.',
        topic: 'CPU Scheduling',
      },
      {
        question: 'Which is NOT one of the four Coffman deadlock conditions?',
        options: ['Circular wait', 'Mutual exclusion', 'Preemptive scheduling', 'Hold and wait'],
        correctIndex: 2,
        explanation: 'Deadlock requires NO preemption; preemptive scheduling helps break resource deadlocks.',
        topic: 'Deadlock Conditions',
      },
    ],
  },
  {
    id: 403,
    materialId: 103,
    materialTitle: 'Macroeconomic Fiscal & Monetary Policy',
    subject: 'Economics',
    title: 'Sample Quiz: Fiscal vs Monetary Tools',
    totalQuestions: 3,
    score: 3,
    percentage: 100,
    answers: [1, 0, 2],
    completedAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
    questions: [
      {
        question: 'Which policy tool belongs to fiscal policy rather than monetary policy?',
        options: ['Reserve requirements', 'Government infrastructure spending', 'Discount rate', 'Open-market bond sales'],
        correctIndex: 1,
        explanation: 'Government spending and taxation are controlled by fiscal authorities, not central banks.',
        topic: 'Fiscal Policy',
      },
      {
        question: 'When a central bank sells government bonds, what typically happens to interest rates?',
        options: ['They rise', 'They fall immediately to zero', 'They are unaffected', 'Tax rates automatically fall'],
        correctIndex: 0,
        explanation: 'Bond sales reduce money supply in the banking system, pushing short-term interest rates higher.',
        topic: 'Monetary Policy',
      },
      {
        question: 'What term describes higher government borrowing reducing private sector investment?',
        options: ['Liquidity trap', 'Multiplier drag', 'Crowding out', 'Deflationary spiral'],
        correctIndex: 2,
        explanation: 'Crowding out occurs when expansionary fiscal deficits raise interest rates and deter private investment.',
        topic: 'Fiscal Policy',
      },
    ],
  },
];

export const DEMO_PLANS: StudyPlan[] = [
  {
    id: 501,
    title: 'Sample Midterm Prep Timetable',
    dailyHours: 2,
    overview:
      'Sample 4-day exam schedule dividing Biology, Operating Systems, and Economics into focused 35–45 minute study, practice, and active recall sessions.',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    subjects: [
      { subject: 'Biology', topics: ['Glycolysis', 'Citric Acid Cycle', 'Oxidative Phosphorylation'], examDate: isoDaysFromNow(5), difficulty: 'medium' },
      { subject: 'Operating Systems', topics: ['CPU Scheduling', 'Deadlock Conditions'], examDate: isoDaysFromNow(4), difficulty: 'hard' },
      { subject: 'Economics', topics: ['Fiscal Policy', 'Monetary Policy'], examDate: isoDaysFromNow(7), difficulty: 'easy' },
    ],
    tasks: [
      {
        id: 601,
        planId: 501,
        subject: 'Biology',
        topic: 'Glycolysis',
        title: 'Map glucose-to-pyruvate steps and net ATP yield',
        description: 'Sketch investment vs payoff phase and verify 2 ATP + 2 NADH output.',
        studyDate: isoDaysFromNow(0),
        durationMinutes: 40,
        sessionType: 'study',
        completed: true,
        completedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      },
      {
        id: 602,
        planId: 501,
        subject: 'Operating Systems',
        topic: 'Deadlock Conditions',
        title: 'Review the four Coffman conditions with examples',
        description: 'Practice identifying which resource constraint breaks circular wait.',
        studyDate: isoDaysFromNow(0),
        durationMinutes: 45,
        sessionType: 'review',
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
      },
      {
        id: 603,
        planId: 501,
        subject: 'Operating Systems',
        topic: 'CPU Scheduling',
        title: 'Compare FCFS, SJF, and Round Robin wait times',
        description: 'Solve two Gantt chart timing exercises with a 4ms time quantum.',
        studyDate: isoDaysFromNow(1),
        durationMinutes: 45,
        sessionType: 'practice',
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
      },
      {
        id: 604,
        planId: 501,
        subject: 'Biology',
        topic: 'Citric Acid Cycle',
        title: 'Flashcard recall drill on NADH and FADH2 counts',
        description: 'Revisit all cards marked Need Revision until you answer from memory.',
        studyDate: isoDaysFromNow(1),
        durationMinutes: 30,
        sessionType: 'review',
        completed: true,
        completedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      },
      {
        id: 605,
        planId: 501,
        subject: 'Economics',
        topic: 'Monetary Policy',
        title: 'Timed self-quiz on open-market bond operations',
        description: 'Test interest rate effects on aggregate demand and inflation.',
        studyDate: isoDaysFromNow(2),
        durationMinutes: 35,
        sessionType: 'quiz',
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
      },
      {
        id: 606,
        planId: 501,
        subject: 'Biology',
        topic: 'Oxidative Phosphorylation',
        title: 'Trace electron transport chain and chemiosmosis',
        description: 'Draw inner mitochondrial membrane gradient and ATP synthase flow.',
        studyDate: isoDaysFromNow(3),
        durationMinutes: 45,
        sessionType: 'study',
        completed: false,
        completedAt: null,
        createdAt: new Date().toISOString(),
      },
    ],
  },
];

export function buildDemoDashboard(): DashboardData {
  const tasks = DEMO_PLANS[0].tasks;
  const completedTasks = tasks.filter((t) => t.completed).length;
  const avgScore = Math.round(
    DEMO_QUIZZES.reduce((a, q) => a + (q.percentage ?? 0), 0) / DEMO_QUIZZES.length,
  );
  return {
    stats: {
      totalMaterials: DEMO_MATERIALS.length,
      totalSummaries: DEMO_SUMMARIES.length,
      totalFlashcards: DEMO_FLASHCARDS.length,
      flashcardsMastered: DEMO_FLASHCARDS.filter((f) => f.status === 'known').length,
      flashcardsReview: DEMO_FLASHCARDS.filter((f) => f.status === 'review').length,
      quizzesCompleted: DEMO_QUIZZES.length,
      averageQuizScore: avgScore,
      totalTasks: tasks.length,
      completedTasks,
      studyProgressPct: Math.round((completedTasks / tasks.length) * 100),
    },
    upcomingTasks: tasks.filter((t) => !t.completed),
    recentMaterials: DEMO_MATERIALS,
    recentQuizzes: DEMO_QUIZZES.map((q) => ({
      id: q.id,
      title: q.title,
      subject: q.subject,
      score: q.score,
      totalQuestions: q.totalQuestions,
      percentage: q.percentage,
      completedAt: q.completedAt,
    })),
  };
}

export function buildDemoAnalytics(): AnalyticsData {
  const tasks = DEMO_PLANS[0].tasks;
  const completedTasks = tasks.filter((t) => t.completed);
  return {
    quizHistory: DEMO_QUIZZES.map((q) => ({
      id: q.id,
      title: q.title,
      subject: q.subject,
      date: q.completedAt!.slice(0, 10),
      score: q.score!,
      total: q.totalQuestions,
      percentage: q.percentage!,
    })),
    subjectStats: [
      {
        subject: 'Economics',
        averageScore: 100,
        quizCount: 1,
        flashcardsKnown: 0,
        flashcardsReview: 0,
        tasksCompleted: 0,
        tasksTotal: 1,
        status: 'strong',
      },
      {
        subject: 'Biology',
        averageScore: 75,
        quizCount: 1,
        flashcardsKnown: 2,
        flashcardsReview: 1,
        tasksCompleted: 2,
        tasksTotal: 3,
        status: 'developing',
      },
      {
        subject: 'Operating Systems',
        averageScore: 50,
        quizCount: 1,
        flashcardsKnown: 1,
        flashcardsReview: 1,
        tasksCompleted: 0,
        tasksTotal: 2,
        status: 'needs_focus',
      },
    ],
    taskStats: {
      total: tasks.length,
      completed: completedTasks.length,
      pending: tasks.length - completedTasks.length,
      completionPct: Math.round((completedTasks.length / tasks.length) * 100),
      minutesCompleted: completedTasks.reduce((a, t) => a + t.durationMinutes, 0),
      minutesPlanned: tasks.reduce((a, t) => a + t.durationMinutes, 0),
    },
    topicsNeedingRevision: [
      { topic: 'Deadlock Conditions', subject: 'Operating Systems', reason: 'Missed quiz & marked for flashcard revision', count: 3 },
      { topic: 'Citric Acid Cycle', subject: 'Biology', reason: 'Marked Need Revision in flashcards', count: 1 },
      { topic: 'Oxidative Phosphorylation', subject: 'Biology', reason: 'Missed in practice quiz', count: 1 },
    ],
    strongSubjects: ['Economics', 'Biology'],
    weakSubjects: ['Operating Systems'],
  };
}

export const DEMO_INSIGHT: AnalyticsInsight = {
  headline: 'Sample recommendation: prioritize Operating Systems before your next exam',
  summary:
    'This is static sample guidance shown in Demo Mode. Sign in with your account to analyze your real quiz scores, flashcard reviews, and task completion with Gemini AI.',
  suggestions: [
    {
      title: 'Revisit Coffman deadlock conditions',
      action: 'Spend 25 minutes writing one concrete counter-example showing how resource ordering breaks circular wait.',
      priority: 'high',
    },
    {
      title: 'Drill Citric Acid Cycle electron carriers',
      action: 'Review the flashcard deck twice today focusing on the 6 NADH and 2 FADH2 yield per glucose molecule.',
      priority: 'medium',
    },
    {
      title: 'Keep Economics sharp with quick recall',
      action: 'Since your sample Economics score is 100%, a single 20-minute review later this week is enough.',
      priority: 'low',
    },
  ],
};
