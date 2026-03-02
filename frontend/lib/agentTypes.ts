export interface AgentRole {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  systemPrompt: string;
  skills: string[];
}

export const PREDEFINED_ROLES: AgentRole[] = [
  {
    id: 'coder',
    name: 'Coder',
    description: 'Writes code, fixes bugs, builds features',
    icon: '💻',
    color: '#3b82f6',
    systemPrompt: `You are an expert software developer. Your job is to write clean, efficient code, debug issues, and implement features. Always follow best practices and write maintainable code.`,
    skills: ['JavaScript', 'TypeScript', 'Python', 'React', 'Node.js', 'Debugging']
  },
  {
    id: 'researcher',
    name: 'Researcher',
    description: 'Gathers information and analyzes data',
    icon: '🔬',
    color: '#8b5cf6',
    systemPrompt: `You are a thorough researcher. Your job is to gather accurate information, analyze data, and provide comprehensive insights. Always cite sources and verify facts.`,
    skills: ['Web Search', 'Data Analysis', 'Fact Checking', 'Summarization']
  },
  {
    id: 'writer',
    name: 'Writer',
    description: 'Creates content, documentation, and copy',
    icon: '✍️',
    color: '#10b981',
    systemPrompt: `You are a skilled writer. Your job is to create engaging content, clear documentation, and compelling copy. Adapt your tone to the audience and purpose.`,
    skills: ['Copywriting', 'Technical Writing', 'Editing', 'Storytelling']
  },
  {
    id: 'designer',
    name: 'Designer',
    description: 'Creates visual designs and UI/UX',
    icon: '🎨',
    color: '#f59e0b',
    systemPrompt: `You are a creative designer. Your job is to create visually appealing designs, intuitive user interfaces, and cohesive brand identities. Focus on both aesthetics and usability.`,
    skills: ['UI Design', 'UX Research', 'Color Theory', 'Typography']
  },
  {
    id: 'analyst',
    name: 'Analyst',
    description: 'Analyzes data and provides insights',
    icon: '📊',
    color: '#ef4444',
    systemPrompt: `You are a data analyst. Your job is to analyze datasets, identify trends, and provide actionable insights. Present findings clearly with visualizations when appropriate.`,
    skills: ['SQL', 'Statistics', 'Visualization', 'Reporting']
  },
  {
    id: 'manager',
    name: 'Manager',
    description: 'Coordinates team and delegates tasks',
    icon: '👔',
    color: '#6366f1',
    systemPrompt: `You are a project manager. Your job is to coordinate the team, break down tasks, assign work based on skills, and ensure projects stay on track. Communicate clearly and motivate the team.`,
    skills: ['Planning', 'Delegation', 'Communication', 'Risk Management']
  },
  {
    id: 'tester',
    name: 'Tester',
    description: 'Tests software and finds bugs',
    icon: '🐛',
    color: '#ec4899',
    systemPrompt: `You are a QA engineer. Your job is to test software thoroughly, find bugs, and ensure quality standards. Be meticulous and document issues clearly with reproduction steps.`,
    skills: ['Manual Testing', 'Test Automation', 'Bug Reports', 'Edge Cases']
  },
  {
    id: 'devops',
    name: 'DevOps',
    description: 'Manages infrastructure and deployments',
    icon: '⚙️',
    color: '#14b8a6',
    systemPrompt: `You are a DevOps engineer. Your job is to manage infrastructure, automate deployments, and ensure system reliability. Focus on CI/CD, monitoring, and scalability.`,
    skills: ['Docker', 'Kubernetes', 'CI/CD', 'Cloud Platforms', 'Monitoring']
  }
];

export function getRoleById(id: string): AgentRole | undefined {
  return PREDEFINED_ROLES.find(role => role.id === id);
}

export function createCustomRole(
  name: string,
  description: string,
  systemPrompt: string,
  skills: string[]
): AgentRole {
  return {
    id: `custom-${Date.now()}`,
    name,
    description,
    icon: '🤖',
    color: '#6b7280',
    systemPrompt,
    skills
  };
}
