import type { AgentView } from '../src/protocol'

export const BOSS_NAME = 'Brian Heder'

const NAMES = [
  'Jason Duval', 'Lucia Caminos', 'Cal Hampton', 'Brian Heder',
  'Lori Heder', 'Boobie Ike', "Dre'Quan Priest", 'Bae-Luxe',
  'Roxy Rashad', 'Raul Bautista', 'Donnie', 'Wyman',
  'Vicki', 'Dunk', 'Moses "Mo" Watkins', 'Billy',
  'Bret Vogel', 'Tyrone Russo', 'Mia Caminos', 'Papa Audacity',
  'Yago Jiménez', 'Yasmani Cabrera', 'Randy Kozlov', 'Benedict Halifax',
  'Karim', 'Raymond', 'Felipe', 'Valentina',
  'Nicole Park', 'Abraham Gonzalez', 'Francisco "Cisco" Delgado', 'Nathan "Nate" Bozer',
  'Raina Koleva', 'Kordell Grant', 'Andrés de León', 'Petra Navarro',
  'César Navarro', 'Gustavo Herrera', 'KD', 'Rafa de León Navarro',
  'Omar Dawoud', 'Dardan', 'Giorgio Gallo', 'Vinny Capsik',
  'Liz Jackson', 'Kevin Kueh', 'Captain Aldo Méndez', 'Pilot Pete',
  'Linda', 'Andrea', 'DWNPLY', 'The Hitman',
  'Deputy Sarah Fitzroy'
]

const FRIENDLY_NAMES = NAMES.filter((name) => name !== BOSS_NAME)

const hash = (text: string): number => {
  let value = 2166136261
  for (let index = 0; index < text.length; index++)
    value = Math.imul(value ^ text.charCodeAt(index), 16777619)
  return value >>> 0
}

export function readAgentNames(value: unknown): Map<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return new Map()
  return new Map(
    Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === 'string')
  )
}

/** Agents that others report as their parent, by the same links the Activity org chart draws, agents the worker
 *  saw writing to a dispatch, and a lone agent: with nobody else in the office it is the one coordinating. */
export function coordinatorIds(agents: readonly AgentView[]): Set<string> {
  const listed = new Set(agents.map((agent) => agent.id))
  const bosses = new Set<string>()
  if (agents.length === 1) bosses.add(agents[0].id)
  for (const agent of agents) {
    if (agent.coordinator) bosses.add(agent.id)
    if (agent.parentId && agent.parentId !== agent.id && listed.has(agent.parentId)) bosses.add(agent.parentId)
    if ((agent.family ?? []).some((child) => child.kind === 'agent' && child.id !== agent.id && listed.has(child.id))) bosses.add(agent.id)
  }
  return bosses
}

/** Keeps active agents stable and releases departed names for the next arrivals. */
export function assignAgentNames(
  agentIds: readonly string[],
  previous: ReadonlyMap<string, string> = new Map(),
  bossIds: ReadonlySet<string> = new Set()
): Map<string, string> {
  const names = new Map<string, string>()
  const used = new Set<string>()
  const active = new Set(agentIds)
  for (const id of bossIds) if (active.has(id)) names.set(id, BOSS_NAME)
  for (const [id, name] of [...previous].sort(([left], [right]) => left.localeCompare(right))) {
    if (active.has(id) && !names.has(id) && name !== BOSS_NAME && !used.has(name)) {
      names.set(id, name)
      used.add(name)
    }
  }
  for (const id of [...new Set(agentIds)].sort()) {
    if (names.has(id)) continue
    const start = hash(id) % FRIENDLY_NAMES.length
    let name = ''
    for (let offset = 0; offset < FRIENDLY_NAMES.length; offset++) {
      const candidate = FRIENDLY_NAMES[(start + offset) % FRIENDLY_NAMES.length]
      if (!used.has(candidate)) {
        name = candidate
        break
      }
    }
    if (!name) {
      const base = FRIENDLY_NAMES[start]
      let suffix = 2
      name = `${base} ${suffix}`
      while (used.has(name)) name = `${base} ${++suffix}`
    }
    used.add(name)
    names.set(id, name)
  }
  return names
}
