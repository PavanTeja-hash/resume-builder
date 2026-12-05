// Dummy data used to render full-size template previews.
export const sampleResume = {
  personalInfo: {
    fullName: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    phone: '+91 98765 43210',
    location: 'Hyderabad, India',
    linkedin: 'linkedin.com/in/aarav-sharma',
    github: 'github.com/aaravsharma',
    portfolio: 'aaravsharma.dev',
  },
  summary:
    'Final-year Computer Science student with hands-on experience building full-stack web applications in React and Node.js. Completed a backend internship focused on API performance, and enjoys turning messy problems into simple, reliable software.',
  education: [
    {
      institution: 'National Institute of Technology, Warangal',
      degree: 'B.Tech',
      branch: 'Computer Science and Engineering',
      score: '8.7',
      scoreType: 'CGPA',
      startDate: '2022-08',
      endDate: '2026-05',
    },
    {
      institution: 'Sri Chaitanya Junior College',
      degree: '12th Standard',
      branch: 'MPC (Telangana State Board)',
      score: '96.4%',
      scoreType: 'Percentage',
      startDate: '2020-06',
      endDate: '2022-04',
    },
    {
      institution: 'Delhi Public School',
      degree: '10th Standard',
      branch: 'CBSE',
      score: '94.2%',
      scoreType: 'Percentage',
      startDate: '2019-06',
      endDate: '2020-05',
    },
  ],
  experience: [
    {
      company: 'Finlytics Pvt. Ltd.',
      role: 'Backend Developer Intern',
      location: 'Bengaluru (Remote)',
      startDate: '2025-05',
      endDate: '2025-07',
      description:
        'Built 6 REST endpoints in Node.js and Express for the loan-tracking dashboard used by 40+ analysts\nCut average API response time by 35% by adding Redis caching and indexing slow PostgreSQL queries\nWrote Jest integration tests that raised backend test coverage from 48% to 81%',
    },
  ],
  projects: [
    {
      title: 'CampusCart — College Marketplace',
      techStack: 'React, Node.js, MongoDB, Socket.io',
      link: 'github.com/aaravsharma/campuscart',
      description:
        'Built a buy-and-sell marketplace for students with real-time chat and image uploads\nGrew to 1,200+ registered users across 3 campuses within the first semester\nImplemented JWT auth and role-based moderation to keep listings spam-free',
    },
    {
      title: 'Attendance Tracker using Face Recognition',
      techStack: 'Python, OpenCV, Flask, SQLite',
      link: 'github.com/aaravsharma/face-attendance',
      description:
        'Automated classroom attendance with face recognition at 94% accuracy on a 60-student test set\nReduced time spent on roll call from about 8 minutes to under 1 minute per lecture',
    },
  ],
  skills: ['JavaScript', 'TypeScript', 'Python', 'Java', 'React', 'Node.js', 'Express.js', 'PostgreSQL', 'MongoDB', 'Redis', 'REST APIs', 'Git', 'Docker', 'Data Structures', 'Algorithms'],
  certifications: [
    { name: 'AWS Certified Cloud Practitioner', issuer: 'Amazon Web Services', date: '2025-02' },
    { name: 'Meta Front-End Developer', issuer: 'Coursera', date: '2024-09' },
  ],
  achievements: [
    { title: 'Winner, Smart India Hackathon 2024', description: 'Led a team of 6 to build a crop-disease detection app' },
    { title: 'Top 3% in LeetCode Weekly Contests', description: 'Solved 600+ problems; peak rating 2050' },
  ],
  languages: [
    { language: 'English', proficiency: 'Fluent' },
    { language: 'Hindi', proficiency: 'Native' },
    { language: 'Telugu', proficiency: 'Conversational' },
  ],
  hobbies: 'Chess, Open-source contribution, Badminton',
};
