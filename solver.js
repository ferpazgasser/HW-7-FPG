const base = [[5, 7, 40], [4, 2, 24], [-1, 0, 0], [0, -1, 0]]
const epsilon = 1e-8

// A bounded two-variable LP attains its maximum at a feasible vertex.
function relax(constraints) {
  let best = null
  for (const [i, [a, b, c]] of constraints.entries()) {
    for (const [d, e, f] of constraints.slice(i + 1)) {
      const determinant = a * e - b * d
      if (Math.abs(determinant) < epsilon) continue
      const x = (c * e - b * f) / determinant
      const y = (a * f - c * d) / determinant
      if (!constraints.every(([p, q, r]) => p * x + q * y <= r + epsilon)) continue
      const z = 8 * x + 11 * y
      if (!best || z > best.z + epsilon) best = { x, y, z }
    }
  }
  return best
}

function createSolver() {
  const pending = []
  let nextId = 1
  function makeNode(path = [], added = []) {
    const node = { id: nextId++, path, added, children: [], status: 'Pending' }
    pending.push(node)
    return node
  }
  const root = makeNode()
  const state = { root, explored: 0, incumbent: null, current: null, done: false }
  state.step = () => {
    if (state.done) return
    const node = pending.pop()
    state.current = node
    state.explored++
    const lp = node.lp = relax([...base, ...node.added])
    if (!lp) {
      node.status = 'Infeasible'
      node.reason = 'Pruned because the node constraints have no feasible intersection.'
    } else if (state.incumbent && lp.z <= state.incumbent.z + epsilon) {
      node.status = 'Pruned by bound'
      node.reason = 'The LP upper bound cannot improve the incumbent of ' + state.incumbent.z + '.'
    } else {
      const axis = [lp.x, lp.y].findIndex(value => Math.abs(value - Math.round(value)) > epsilon)
      if (axis === -1) {
        state.incumbent = { x: Math.round(lp.x), y: Math.round(lp.y), z: Math.round(lp.z) }
        node.status = 'Integer solution'
        node.reason = 'Both coordinates are integers. This solution becomes the incumbent and closes the node.'
      } else {
        const value = [lp.x, lp.y][axis]
        const symbol = ['x₁', 'x₂'][axis]
        const floor = Math.floor(value)
        const ceil = Math.ceil(value)
        const unit = axis === 0 ? [1, 0] : [0, 1]
        const leftLabel = symbol + ' ≤ ' + floor
        const rightLabel = symbol + ' ≥ ' + ceil
        const right = makeNode([...node.path, rightLabel], [...node.added, [...unit.map(v => -v), -ceil]])
        const left = makeNode([...node.path, leftLabel], [...node.added, [...unit, floor]])
        node.children = [left, right]
        node.status = 'Branched'
        node.reason = symbol + ' is fractional. Split the remaining integer points into ' + leftLabel + ' and ' + rightLabel + '.'
      }
    }
    state.done = pending.length === 0
  }
  return state
}
