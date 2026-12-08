import type { Access, FieldAccess } from 'payload'

export type Role = 'admin' | 'editor' | 'sales'

export const hasRole = (user: unknown, ...roles: Role[]) => Boolean(user && roles.includes((user as { role: Role }).role))

export const isAdmin: Access = ({ req }) => hasRole(req.user, 'admin')
export const isAdminField: FieldAccess = ({ req }) => hasRole(req.user, 'admin')
export const isLoggedIn: Access = ({ req }) => Boolean(req.user)
export const canEditContent: Access = ({ req }) => hasRole(req.user, 'admin', 'editor')
export const canHandleLeads: Access = ({ req }) => hasRole(req.user, 'admin', 'sales')
export const adminOrSelf: Access = ({ req }) => {
  if (hasRole(req.user, 'admin')) return true
  return req.user ? { id: { equals: req.user.id } } : false
}

export const hideUnless =
  (...roles: Role[]) =>
  ({ user }: { user: unknown }) =>
    !hasRole(user, ...roles)
