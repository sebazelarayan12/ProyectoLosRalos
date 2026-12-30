import type { SelectFieldOption } from '@/components/SelectField'
import { ROLES } from '@/features/auth/lib/roles'

export const OPCIONES_ROL: SelectFieldOption[] = ROLES.map((rol) => ({ value: rol, label: rol }))
