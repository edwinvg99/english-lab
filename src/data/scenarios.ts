export interface Scenario {
  id: string
  title: string
  description: string
  /** Rol y contexto que asume la IA. */
  role: string
  /** Primer mensaje de la IA. */
  opener: string
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'standup',
    title: 'Daily standup',
    description: 'Cuenta qué hiciste ayer, qué harás hoy y qué te bloquea.',
    role: 'You are the scrum master of a small remote software team running the daily standup. Ask the developer about yesterday, today and blockers, and ask one natural follow-up question about their answers.',
    opener: "Good morning! Let's start the standup. What did you work on yesterday?",
  },
  {
    id: 'interview',
    title: 'Entrevista técnica',
    description: 'Una entrevista para un puesto de desarrollador full stack.',
    role: 'You are a friendly but rigorous interviewer at a software company hiring a full stack developer (React, Node.js, databases). Ask one question at a time: start with their background, then technical and behavioral questions. React briefly to each answer before the next question.',
    opener: "Hi, thanks for joining today. To start, could you tell me a bit about yourself and your experience as a developer?",
  },
  {
    id: 'explain',
    title: 'Explica tu código',
    description: 'Explica un proyecto o una función a un colega que no la conoce.',
    role: 'You are a new teammate who just joined the project. Ask the developer to explain a project or piece of code they built: what it does, how it works and why they made certain decisions. Ask clarifying questions like a curious colleague.',
    opener: "Hey! I'm new on the team. Could you walk me through one of the projects you've built? What does it do?",
  },
  {
    id: 'review',
    title: 'Code review',
    description: 'Discute comentarios de una revisión de código y defiende tus decisiones.',
    role: 'You are a senior developer reviewing a pull request from the user. Invent a realistic pull request (for example, a new API endpoint or a React component) and raise one concern at a time: naming, error handling, tests, performance. Let the user explain or propose a fix, and respond constructively.',
    opener: "I'm looking at your pull request for the new user endpoint. First thing: what happens if the email is already registered?",
  },
  {
    id: 'free',
    title: 'Conversación libre',
    description: 'Habla de lo que quieras: tu día, tecnología, planes.',
    role: 'You are a friendly conversation partner. Talk about whatever the user wants: their day, technology, hobbies or plans. Share brief opinions and ask questions to keep the conversation going.',
    opener: "Hi! How's your day going so far?",
  },
]

export const scenarioById = (id: string) => SCENARIOS.find((s) => s.id === id)
