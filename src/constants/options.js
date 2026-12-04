export const activeStatusFilterOptions = [
  { label: 'Todos los estados', value: '' },
  { label: 'Solo activos', value: 'active' },
  { label: 'Solo inactivos', value: 'inactive' },
]

export const userRoleOptions = [
  {
    label: 'Administrador',
    value: 'admin',
    icon: 'admin_panel_settings',
    color: 'primary',
    description: 'Acceso total y configuración del ERP',
  },
  {
    label: 'Técnico',
    value: 'technician',
    icon: 'engineering',
    color: 'secondary',
    description: 'Recepción, diagnóstico y reparación de equipos',
  },
]

export const userRoleFilterOptions = [
  { label: 'Todos los roles', value: '' },
  ...userRoleOptions.map(({ label, value }) => ({ label, value })),
]

export const serviceOrderPriorityOptions = [
  { label: 'Normal', value: 'normal' },
  { label: 'Urgente', value: 'urgent' },
  { label: 'Alta', value: 'high' },
]

export const serviceOrderStatusOptions = [
  { label: 'Recibido', value: 'received' },
  { label: 'En proceso', value: 'in_progress' },
  { label: 'Finalizado', value: 'completed' },
  { label: 'Entregado', value: 'delivered' },
]

export const serviceOrderStatusFilterOptions = [
  { label: 'Todos los estatus', value: '' },
  ...serviceOrderStatusOptions,
]

export const customerAssetStatusOptions = [
  { label: 'Activo', value: 'active' },
  { label: 'Inactivo', value: 'inactive' },
  { label: 'En mantenimiento', value: 'maintenance' },
  { label: 'Dado de baja', value: 'retired' },
]

export const serviceOrderAssetStatusOptions = [
  { label: 'Recibido', value: 'received' },
  { label: 'En diagnóstico', value: 'in_diagnosis' },
  { label: 'Diagnosticado', value: 'diagnosed' },
  { label: 'En reparación', value: 'in_repair' },
  { label: 'Reparado', value: 'repaired' },
  { label: 'Entregado', value: 'delivered' },
]

export const diagnosticSeverityOptions = [
  { label: 'Baja', value: 'baja' },
  { label: 'Media', value: 'media' },
  { label: 'Alta', value: 'alta' },
]

export const diagnosticResultOptions = [
  { label: 'Reparable', value: 'repairable' },
  { label: 'Requiere refacciones', value: 'needs_parts' },
  { label: 'No reparable', value: 'not_repairable' },
  { label: 'Sin falla', value: 'no_fault' },
]

export const diagnosticCauseTypeOptions = [
  { label: 'Desgaste', value: 'wear' },
  { label: 'Mal uso', value: 'misuse' },
  { label: 'Defecto de fábrica', value: 'manufacturing' },
  { label: 'Ambiental', value: 'environmental' },
  { label: 'Desconocida', value: 'unknown' },
]

export const licenseStatusOptions = [
  { label: 'Pendiente', value: 'pending' },
  { label: 'Activa', value: 'active' },
  { label: 'Vencida', value: 'expired' },
  { label: 'Suspendida', value: 'suspended' },
  { label: 'Cancelada', value: 'cancelled' },
]

export const licenseStatusFilterOptions = [
  { label: 'Todos los estados', value: '' },
  ...licenseStatusOptions,
]
