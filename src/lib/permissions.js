export const ROLE_LABELS = {
  admin: 'Admin',
  president: 'President',
  vp: 'Vice-President',
  secretary: 'Secretary',
  logistics: 'Logistics',
  steering: 'Project Steering',
}

export const PERMISSIONS = {
  admin: [
  'dashboard:view', 'dashboard:projects', 'events:view', 'events:viewPending',
  'events:approve', 'events:reopen', 'projects:view', 'projects:manage',
  'projects:reopen', 'inventory:view', 'inventory:edit', 'inventory:manage',
  'files:view', 'files:edit', 'members:view', 'members:edit', 'members:delete',
  'users:manage', 'announcements:post', 'announcements:manage',
],
  president: [
  'dashboard:view', 'dashboard:bags', 'dashboard:projects', 'events:view',
  'events:approve', 'projects:view', 'inventory:view', 'files:view',
  'members:view', 'announcements:post', 'events:viewPending',
],
vp: [
  'dashboard:view', 'dashboard:bags', 'dashboard:projects', 'events:view',
  'projects:view', 'inventory:view', 'files:view', 'members:view',
  'announcements:post', 'events:viewPending',
],
secretary: [
  'dashboard:view', 'dashboard:bags', 'dashboard:projects', 'events:view',
  'events:create', 'events:edit', 'projects:view', 'inventory:view',
  'files:view', 'files:edit', 'members:view', 'members:edit',
  'attendance:edit', 'announcements:post',
],
logistics: [
  'dashboard:view', 'dashboard:bags', 'events:view', 'projects:view', 'inventory:view',
  'inventory:edit', 'files:view', 'requests:fulfil',
],
  steering: [
  'dashboard:view', 'events:view', 'events:create', 'events:edit',
  'projects:view', 'projects:edit', 'inventory:view', 'files:view',
  'attendance:edit', 'requests:submit',
],
}

export const can = (role, permission) =>
  PERMISSIONS[role]?.includes(permission) ?? false