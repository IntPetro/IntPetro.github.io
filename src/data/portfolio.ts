export type Project = {
  name: string
  kind: string
  description: string
  technologies: string[]
  github: string
  live: string
  status: string
}

export const portfolio = {
  profile: {
    name: 'Ishan',
    title: 'CS undergrad at BITS Pilani · systems & networking',
    location: 'Pilani, Rajasthan, India',
    summary: "I'm a Computer Science student at BITS Pilani (CGPA 9.59/10, 100% scholarship) who likes making things fast. I write low-level C++ against Windows networking APIs: a multithreaded download manager that hits 2.3× Chrome's download speed, and a LAN file server that pushes 3.6× SMB throughput. I'm also researching how QUIC's spin bit affects privacy after connection migration. I'm president of the Quant Club, and I'm joining Capital One as a software engineering intern in summer 2027.",
    email: '[your.email@example.com]',
    availability: 'Incoming SWE intern at Capital One, Summer 2027',
  },
  projects: [
    {
      name: 'Pipedream',
      kind: 'Multithreaded HTTP download manager',
      description: 'A C++/WinHTTP download manager with persistent connections, HTTP range requests, concurrent file writes and a thread-safe chunk scheduler. It resumes interrupted downloads, shows live throughput, and falls back gracefully for servers without range support. In benchmarks it reached up to 2.3× Chrome\'s download speed and came within 9–12% of Internet Download Manager.',
      technologies: ['C++', 'WinHTTP', 'Multithreading', 'HTTP range requests'],
      github: '#', live: '#', status: 'Dec 2025 – Present',
    },
    {
      name: 'MultiPipe',
      kind: 'Concurrent LAN file distribution',
      description: 'A C++/Winsock2 file server built on memory-mapped files and per-client workers. Switching SHA-256 hashing to Windows CNG cut startup on a 1.71 GB file from 25 s to 4 s. Adaptive LZ4 compression with per-chunk fallback reaches 3.6× SMB throughput on compressible workloads while serving several clients in parallel.',
      technologies: ['C++', 'Winsock2', 'Memory-mapped I/O', 'LZ4', 'Windows CNG'],
      github: '#', live: '#', status: 'May 2026 – Present',
    },
    {
      name: 'QUIC Spin Bit Research',
      kind: 'Research with Prof. Virendra S. Shekhawat',
      description: "Investigating whether QUIC's spin bit shortens the anonymity window when a passive observer tries to link flows before and after connection migration. I built a testbed that reproduces migration across QUIC implementations and measures what a passive observer can infer from packet traces.",
      technologies: ['QUIC', 'Connection migration', 'Packet trace analysis', 'Network privacy'],
      github: '#', live: '#', status: 'In progress',
    },
  ] satisfies Project[],
  experience: [
    { role: 'Software Engineering Intern (incoming)', company: 'Capital One, Bengaluru', period: 'Summer 2027', details: 'Joining Capital One as a software engineering intern in summer 2027.' },
    { role: 'Intern', company: 'MD Enterprises Global', period: 'May 2026 – Present', details: 'Audited the Vittam Android payments app, found 15+ security and UX issues, and added QR payments and username-based transfers. Hardened voice authentication with confidence thresholds, added phone OTP verification, and migrated the backend off Vercel while reconfiguring its API endpoints.' },
    { role: 'President', company: 'Quant Club, BITS Pilani', period: 'Present', details: 'Leading the campus Quant Club. Also a member of the Coding Club\'s competitive programming vertical, where I led peer sessions on bit manipulation and binary search.' },
  ],
  skills: [
    { category: 'Languages & APIs', items: ['C++', 'WinHTTP', 'Winsock2', 'Windows CNG', 'TypeScript & React (this site)'] },
    { category: 'Systems', items: ['Multithreading & concurrency', 'Memory-mapped I/O', 'LZ4 compression', 'Performance benchmarking'] },
    { category: 'Networking', items: ['HTTP range requests', 'QUIC & connection migration', 'Packet trace analysis', 'LAN file transfer'] },
    { category: 'Competitive programming', items: ['Codeforces Specialist (peak 1555)', 'CodeChef 3★', 'Global rank 56, CodeChef Starters 108', '3rd in ICL at APOGEE 2026'] },
  ],
  education: [
    { school: 'BITS Pilani, Pilani Campus', credential: 'B.E. Computer Science · CGPA 9.59/10 · 100% scholarship', period: '2024 – Present' },
    { school: 'Defence Public School', credential: 'CBSE Class XII · 95.2%', period: '2024' },
    { school: 'Brightlands School', credential: 'ICSE Class X · 99.2%', period: '2022' },
  ],
  links: {
    github: 'https://github.com/IntPetro', linkedin: '#', website: '#', resume: '/resume.pdf',
  },
}
