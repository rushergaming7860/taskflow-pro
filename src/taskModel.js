import { v4 as uuid } from 'uuid'

// Build a task object in the same shape the app's store uses.
export function createTask(patch = {}) {
  return {
    id: uuid(),
    title: 'Untitled task',
    priority: 'medium',
    status: 'todo',
    notes: '',
    targetMinutes: 30,
    spentMinutes: 0,
    assignedTo: 'AM',
    deadline: patch.scheduleDate || null,
    scheduleDate: patch.scheduleDate || null,
    time: '',
    createdAt: Date.now(),
    ...patch,
  }
}
