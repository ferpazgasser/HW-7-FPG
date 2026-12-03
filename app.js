const get = id => document.getElementById(id)
const format = value => Number(value.toFixed(4)).toString()
const point = ({ x, y, z }) => 'x₁ = ' + format(x) + ', x₂ = ' + format(y) + ' · z = ' + format(z)
let state = createSolver()
let selected = state.root

get('relaxation').textContent = point(relax(base))

function treeItem(node) {
  const item = document.createElement('li')
  const button = document.createElement('button')
  button.className = 'node'
  button.dataset.node = node.id
  button.dataset.status = node.status
  button.setAttribute('aria-pressed', String(node === selected))
  button.textContent = 'Node ' + node.id + ' · ' + node.status
  const summary = document.createElement('small')
  summary.textContent = node.path.at(-1) || 'Original relaxation'
  if (node.lp) summary.textContent += ' · ' + point(node.lp)
  button.append(summary)
  button.onclick = () => {
    selected = node
    render()
    get('tree').querySelector('[data-node="' + node.id + '"]').focus()
  }
  item.append(button)
  if (node.children.length) {
    const children = document.createElement('ul')
    children.append(...node.children.map(treeItem))
    item.append(children)
  }
  return item
}

function render() {
  get('tree').replaceChildren(treeItem(state.root))
  const title = document.createElement('h2')
  title.textContent = 'Node ' + selected.id
  const lines = [
    selected.status,
    'Branch constraints: ' + (selected.path.join(', ') || 'None'),
    selected.lp ? 'LP solution and upper bound: ' + point(selected.lp) : '',
    selected.reason || 'This node is waiting to be explored.'
  ]
  const paragraphs = lines.filter(Boolean).map(line => {
    const paragraph = document.createElement('p')
    paragraph.textContent = line
    return paragraph
  })
  get('details').replaceChildren(title, ...paragraphs)
  get('result-title').textContent = state.done ? 'Optimal integer solution' : 'Incumbent'
  get('result').textContent = state.incumbent ? point(state.incumbent) : 'No integer solution found yet'
  get('count').textContent = 'Nodes explored: ' + state.explored
  get('progress').textContent = state.done ? 'Search complete' : 'Ready for next node'
  get('step').disabled = get('finish').disabled = state.done
}

get('step').onclick = () => {
  state.step()
  selected = state.current
  render()
}
get('finish').onclick = () => {
  while (!state.done) state.step()
  selected = state.current
  render()
}
get('reset').onclick = () => {
  state = createSolver()
  selected = state.root
  render()
}
render()
