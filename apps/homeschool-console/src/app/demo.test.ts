import { beforeEach, describe, expect, it, vi } from 'vitest'

function memoryStorage() {
  const values = new Map<string, string>()
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value) }, removeItem: (key: string) => { values.delete(key) } }
}

describe('web demo account', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.stubGlobal('localStorage', memoryStorage())
    vi.stubGlobal('sessionStorage', memoryStorage())
  })

  it('is off unless the build asks for it', async () => {
    expect((await import('./demo')).isDemo).toBe(false)
  })

  it('loads a sample teacher with a class, without a sign-in', async () => {
    const demo = await import('./demo')
    await demo.startDemo()
    const { getSignedInUser } = await import('./session')
    const { classesForTeacher } = await import('./parent-controls')
    const user = getSignedInUser()
    expect(user?.role).toBe('Teacher')
    expect(classesForTeacher(user!.accountKey.replace('adult:', ''))[0].learnerIds).toHaveLength(2)
    expect(demo.demoAccounts().map(account => account.role)).toEqual(['Teacher', 'Parent', 'Learner', 'Learner', 'Admin'])
  })

  it('leaves an existing workspace alone', async () => {
    const store = await import('./store')
    await store.createHousehold('Our home', 'a private pin', 'Existing learner')
    const demo = await import('./demo')
    expect(await demo.seedDemo()).toBe(false)
    await demo.startDemo()
    expect(store.getLearners().map(learner => learner.name)).toEqual(['Existing learner'])
    expect((await import('./session')).getSignedInUser()?.role).toBe('Admin')
  })
})
