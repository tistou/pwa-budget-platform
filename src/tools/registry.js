export const tools = [
  {
    id: 'budget',
    name: 'Budget Tracker',
    description: 'Track shared expenses across devices in real-time.',
    icon: '💰',
    color: '#B5EAD7',
    badge: 'CRDT Sync',
    component: () => import('./budget/index.js')
  },
  {
    id: 'notes',
    name: 'Markdown Notes',
    description: 'Write and preview markdown. Works fully offline.',
    icon: '📝',
    color: '#BAD7FF',
    badge: 'Offline',
    externalUrl: '/tools/static-demo/'
  },
  {
    id: 'gpxtosvg',
    name: 'GPX → SVG',
    description: 'Convert GPX tracks to clean SVG maps with country and city overlays.',
    icon: '🗺️',
    color: '#B5EAD7',
    badge: 'Offline',
    externalUrl: '/tools/gpxtosvg/'
  }
]
