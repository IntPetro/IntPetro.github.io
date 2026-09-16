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
    title: '[Your role or specialty]',
    location: '[Your location]',
    summary: '[Write a short introduction about who you are, what you build, and what you care about.]',
    email: '[your.email@example.com]',
    availability: '[Add your current availability]',
  },
  projects: [
    {
      name: 'Multipipe',
      kind: 'Project folder',
      description: '[Describe Multipipe: the problem, your contribution, and the outcome.]',
      technologies: ['[Technology]', '[Technology]', '[Technology]'],
      github: '#', live: '#', status: '[Add status]',
    },
    {
      name: 'QUIC Spin Bit Research',
      kind: 'Research folder',
      description: '[Summarize the research question, method, and key finding.]',
      technologies: ['[Research method]', '[Tooling]', '[Protocol]'],
      github: '#', live: '#', status: '[Add status]',
    },
    {
      name: 'Pipedream',
      kind: 'Project folder',
      description: '[Describe Pipedream: what it does, your role, and the result.]',
      technologies: ['[Technology]', '[Technology]', '[Technology]'],
      github: '#', live: '#', status: '[Add status]',
    },
  ] satisfies Project[],
  experience: [
    { role: '[Role title]', company: '[Company or organization]', period: '[Start – End]', details: '[Describe your responsibilities and measurable impact.]' },
    { role: '[Role title]', company: '[Company or organization]', period: '[Start – End]', details: '[Describe your responsibilities and measurable impact.]' },
  ],
  skills: [
    { category: 'Languages', items: ['[Language]', '[Language]', '[Language]'] },
    { category: 'Frameworks & tools', items: ['[Framework]', '[Tool]', '[Platform]'] },
    { category: 'Systems & networking', items: ['[Skill]', '[Skill]', '[Skill]'] },
    { category: 'Research', items: ['[Method]', '[Method]', '[Method]'] },
  ],
  education: [
    { school: '[Institution]', credential: '[Degree or credential]', period: '[Year – Year]' },
  ],
  links: {
    github: '#', linkedin: '#', website: '#', resume: '/resume.pdf',
  },
}
