export const activityInclude = {
  user: { select: { id: true, name: true } },
  contact: { select: { id: true, firstName: true, lastName: true } },
  company: { select: { id: true, name: true } },
  lead: { select: { id: true, firstName: true, lastName: true } },
  deal: { select: { id: true, title: true } },
} as const;

export const noteInclude = {
  author: { select: { id: true, name: true } },
} as const;
