import { addAdult, createClassGroup, getClasses, getParentControls, setAdultsForLearner } from './parent-controls'
import { addLearner, createHousehold, getLearners, isConfigured, recordAttempt, setActiveLearner } from './store'
import { getSignedInUser, setSignedInUser, type SignedInUser } from './session'
import { createAssignment } from '../features/assignments-store'
import { addCalendarEntry } from '../features/calendar-store'

/** Only the public web demo is built with VITE_DEMO=true. Desktop and self-hosted builds keep the sign-in. */
export const isDemo = import.meta.env.VITE_DEMO === 'true'

const planKey = 'learning-world-os:teacher-lesson-plans:v2'
const secret = () => crypto.randomUUID()
const inDays = (days: number) => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/** Fills an empty browser with an invented class. Never touches a workspace that already exists. */
export async function seedDemo() {
  if (isConfigured()) return false
  await createHousehold('Sample Learning Home', secret(), 'Robin Sample')
  const robin = getLearners()[0]
  const wren = addLearner('Wren Sample', '🦊', 'Grade 3')
  await addAdult('Avery Sample', 'Teacher', 'sample-teacher', secret())
  await addAdult('Jordan Sample', 'Parent', 'sample-parent', secret())
  const { adults } = getParentControls()
  const teacher = adults.find(adult => adult.role === 'Teacher')!
  for (const learner of [robin, wren]) setAdultsForLearner(learner.id, adults.map(adult => adult.id))
  createClassGroup({ name: 'Sample Class', stage: 'Mixed stage', teacherId: teacher.id, learnerIds: [robin.id, wren.id] })
  const classId = getClasses()[0].id

  const plan = (days: number, period: string, subject: string, title: string, objective: string, outline: string) =>
    ({ id: crypto.randomUUID(), classId, date: inDays(days), period, subject, title, objective, outline, slides: '', createdAt: new Date().toISOString() })
  localStorage.setItem(planKey, JSON.stringify([
    plan(0, 'Morning', 'Science', 'Moon journal', 'Track visible changes in the Moon.', 'Draw tonight’s Moon, then predict next week’s.'),
    plan(1, 'Morning', 'Mathematics', 'Snack fractions', 'Model equal parts and fair shares.', 'Share a snack fairly, then write each share as a fraction.'),
    plan(3, 'Afternoon', 'History', 'Then and now', 'Compare an old photograph with today.', 'List what stayed the same and what changed.'),
  ]))
  for (const learner of [robin, wren]) {
    createAssignment({ learnerId: learner.id, title: 'Six-word story', description: 'Tell a whole story in six words, then draw how it begins.', points: 10 })
    createAssignment({ learnerId: learner.id, title: 'Pattern hunt', description: 'Find three patterns at home and sketch one.', points: 10 })
  }
  addCalendarEntry({ title: 'Library visit', detail: 'Bring one question to look up.', date: `${inDays(2)}T10:00`, scope: 'system', ownerKey: 'admin:owner' })
  addCalendarEntry({ title: 'Family sharing day', detail: 'Learners show one finished project.', date: `${inDays(5)}T14:00`, scope: 'system', ownerKey: 'admin:owner' })
  setActiveLearner(robin.id)
  recordAttempt({ activityId: 'science-solar-system-1', subject: 'Science', score: 2, total: 2, durationSeconds: 95 })
  return true
}

/** Everyone in this browser's demo, as accounts that open with one click. */
export function demoAccounts(): SignedInUser[] {
  return [
    ...getParentControls().adults.map(adult => ({ role: adult.role, name: adult.name, accountKey: `adult:${adult.id}` })),
    ...getLearners().map(learner => ({ role: 'Learner' as const, name: learner.name, accountKey: `learner:${learner.id}` })),
    { role: 'Admin', name: 'Administrator', accountKey: 'admin:owner' },
  ]
}

/** Loads the sample teacher, or the administrator when a home has no teacher. */
export async function startDemo() {
  await seedDemo()
  if (getSignedInUser()) return
  const accounts = demoAccounts()
  setSignedInUser(accounts.find(account => account.role === 'Teacher') ?? accounts[accounts.length - 1])
}
