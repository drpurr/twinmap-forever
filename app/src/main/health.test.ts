import { expect, test } from 'vitest'
import { describe, fault, startHealth } from './health'

test("an error goes in the app's record, and nowhere else", () => {
  const said: string[] = []
  startHealth((line) => said.push(line))
  fault(`map: ${describe(new Error('cannot open'))}`)
  expect(said).toHaveLength(1)
  expect(said[0]).toMatch(/^error: map: Error: cannot open/)
})
