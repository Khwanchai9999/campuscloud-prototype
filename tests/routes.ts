import type { Role } from './helpers'

export const ROUTES: Record<Role, string[]> = {
  student: ['/app', '/app/deployments', '/app/deployments/new', '/app/assignments', '/app/portfolio', '/app/skills', '/app/career', '/app/settings', '/app/notifications'],
  instructor: ['/app', '/app/courses', '/app/manage-assignments', '/app/assessment', '/app/assessment?tab=verify', '/app/assessment?tab=portfolio', '/app/import'],
  company: ['/app', '/app?tab=opps', '/app?tab=requests', '/app/talent', '/app/talent/s01'],
  admin: ['/app/system', '/app/users', '/app/infra', '/app/data', '/app/data?tab=careers', '/app/data?tab=companies', '/app/data?tab=hist', '/app/data?tab=imports', '/app/data?tab=quality', '/app/research'],
}
