export const SKILLS = [
  'Design',
  'Frontend',
  'Backend',
  'AI',
  'Marketing',
  'Pitching',
  'User testing',
  'Korean',
]

// Every skill owns a color — chips, dots and loop edges all speak it.
export const SKILL_COLORS = {
  Design: '#e0569a',
  Frontend: '#3d83d4',
  Backend: '#3d9e5e',
  AI: '#8a63d8',
  Marketing: '#e67b32',
  Pitching: '#d9534a',
  'User testing': '#2ea39c',
  Korean: '#d9a30c',
}

export function skillColor(skill) {
  return SKILL_COLORS[skill] ?? '#8a8577'
}
