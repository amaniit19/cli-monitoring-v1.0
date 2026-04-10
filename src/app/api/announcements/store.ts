// Shared in-memory announcements store
export const announcements = [
  { id: '1', title: 'Safety Awareness Week', message: 'All CLIs are reminded to follow safety protocols during inspections. Special focus on speed compliance this week.', priority: 'high', createdAt: new Date(Date.now() - 2 * 86400000).toISOString() },
  { id: '2', title: 'Monthly Report Deadline', message: 'Please ensure all pending foot plate and ambush reports are submitted by the 25th of this month.', priority: 'medium', createdAt: new Date(Date.now() - 5 * 86400000).toISOString() },
  { id: '3', title: 'New Inspection Guidelines', message: 'Updated ambush inspection checklist now includes CVVRS verification. All CLIs must follow the new checklist effective immediately.', priority: 'low', createdAt: new Date(Date.now() - 8 * 86400000).toISOString() },
];
