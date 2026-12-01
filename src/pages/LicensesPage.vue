<template>
  <q-page class="q-pa-lg">
    <!-- Header del Módulo -->
    <div class="row items-center justify-between q-mb-md">
      <div>
        <div class="text-h5 text-weight-bolder text-dark row items-center">
          <q-avatar size="38px" color="primary" text-color="white" class="q-mr-sm shadow-2">
            <q-icon name="vpn_key" size="24px" />
          </q-avatar>
          Licencias
          <q-badge
            color="blue-1"
            text-color="primary"
            class="q-ml-sm text-weight-bold q-px-sm q-py-xs border-primary"
          >
            {{ totalLicenses }} {{ totalLicenses === 1 ? 'licencia' : 'licencias' }}
          </q-badge>
        </div>
        <div class="text-caption text-grey-8 q-mt-xs">
          Gestión de licencias de software, suscripciones, equipos asignados, vigencias y renovaciones
        </div>
      </div>

      <div>
        <q-btn
          color="secondary"
          icon="add_box"
          label="Nueva Licencia"
          no-caps
          unelevated
          class="border-radius-8 text-weight-bold shadow-2 q-px-md"
          @click="openCreateDialog"
        />
      </div>
    </div>

    <!-- Barra de Filtros y Búsqueda -->
    <q-card flat class="q-pa-md q-mb-md border-radius-12 bg-white card-border shadow-1">
      <div class="row q-col-gutter-md items-center">
        <!-- Búsqueda en Tiempo Real -->
        <div class="col-12 col-md-6">
          <q-input
            v-model="filters.search"
            placeholder="Buscar por producto, suscripción, correo, serie o equipo..."
            outlined
            dense
            clearable
            debounce="350"
            @update:model-value="loadLicenses"
          >
            <template #prepend>
              <q-icon name="search" color="primary" />
            </template>
          </q-input>
        </div>

        <!-- Filtro por Estado -->
        <div class="col-12 col-sm-6 col-md-5">
          <q-select
            v-model="filters.status"
            :options="statusFilterOptions"
            emit-value
            map-options
            outlined
            dense
            label="Filtrar por Estado"
            @update:model-value="loadLicenses"
          >
            <template #prepend>
              <q-icon name="toggle_on" color="grey-7" size="18px" />
            </template>
          </q-select>
        </div>

        <!-- Botón Recargar -->
        <div class="col-12 col-md-1 row justify-end">
          <q-btn
            flat
            round
            dense
            color="primary"
            icon="refresh"
            :loading="loading"
            @click="loadLicenses"
          >
            <q-tooltip>Actualizar listado</q-tooltip>
          </q-btn>
        </div>
      </div>
    </q-card>

    <!-- Tabla Principal de Licencias -->
    <q-card flat class="border-radius-12 bg-white card-border shadow-1 overflow-hidden">
      <q-table
        :rows="licenses"
        :columns="columns"
        row-key="id"
        :loading="loading"
        v-model:pagination="pagination"
        @request="onRequest"
        flat
        binary-state-sort
        rows-per-page-label="Registros por página:"
        no-data-label="No se encontraron licencias registradas"
        class="licenses-table"
      >
        <!-- Slot personalizado para manejar la fila principal y la sección desplegable -->
        <template #body="props">
          <q-tr :props="props">
            <!-- Botón para expandir secciones -->
            <q-td auto-width>
              <q-btn
                flat
                dense
                round
                :icon="props.expand ? 'keyboard_arrow_up' : 'keyboard_arrow_down'"
                color="primary"
                @click="props.expand = !props.expand"
              >
                <q-tooltip>Ver toda la información de la licencia</q-tooltip>
              </q-btn>
            </q-td>

            <!-- Columna Licencia / Cliente -->
            <q-td key="product_name" :props="props">
              <div class="column">
                <span class="text-weight-bold text-dark text-body2">
                  {{ props.row.product_name }}
                </span>
                <span class="text-caption text-primary text-weight-medium" v-if="props.row.customer">
                  Cliente: {{ props.row.customer.legal_name || props.row.customer.trade_name || props.row.customer.name }}
                </span>
                <span class="text-caption text-grey-6" v-if="props.row.license_type || props.row.version">
                  {{ props.row.license_type || 'General' }} <span v-if="props.row.version">• v{{ props.row.version }}</span>
                </span>
              </div>
            </q-td>

            <!-- Columna Equipo y Suscripción -->
            <q-td key="assignment" :props="props">
              <div class="column">
                <span class="text-weight-bold text-dark">
                  {{ props.row.assigned_equipment || (props.row.customer_asset ? props.row.customer_asset.name : 'Sin equipo asignado') }}
                </span>
                <span class="text-caption text-grey-7" v-if="props.row.equipment_serial_number">
                  Serie: {{ props.row.equipment_serial_number }}
                </span>
                <span class="text-caption text-grey-6" v-if="props.row.subscription_number">
                  Suscripción: {{ props.row.subscription_number }}
                </span>
              </div>
            </q-td>

            <!-- Columna Vigencia y Renovación -->
            <q-td key="lifecycle" :props="props">
              <div class="column">
                <span class="text-weight-bold text-dark">
                  Vence: {{ props.row.expiration_date || 'Pendiente / Sin fecha' }}
                </span>
                <span class="text-caption text-grey-7">
                  Renovación: ${{ Number(props.row.renewal_cost || 0).toFixed(2) }}
                </span>
                <span class="text-caption text-grey-6" v-if="props.row.auto_renewal">
                  Renovación automática activa
                </span>
              </div>
            </q-td>

            <!-- Columna Clave / Registro -->
            <q-td key="credentials_summary" :props="props">
              <div class="column items-start">
                <q-badge
                  v-if="props.row.license_key_last_five"
                  color="blue-1"
                  text-color="primary"
                  class="text-weight-bold q-px-sm border-primary"
                >
                  ••••• {{ props.row.license_key_last_five }}
                </q-badge>
                <span v-else class="text-caption text-grey-6">Sin clave registrada</span>
                <span class="text-caption text-grey-6 q-mt-xs" v-if="props.row.registration_email">
                  {{ props.row.registration_email }}
                </span>
              </div>
            </q-td>

            <!-- Columna Estado -->
            <q-td key="status" :props="props">
              <q-chip
                v-if="props.row.status === 'active'"
                dense
                class="q-px-sm status-chip-active text-weight-bold"
              >
                <span class="status-dot dot-active q-mr-xs"></span>
                Activa
              </q-chip>
              <q-chip
                v-else-if="props.row.status === 'pending'"
                dense
                class="q-px-sm status-chip-pending text-weight-bold"
              >
                <span class="status-dot dot-pending q-mr-xs"></span>
                Pendiente
              </q-chip>
              <q-chip v-else dense class="q-px-sm status-chip-inactive text-weight-bold">
                <span class="status-dot dot-inactive q-mr-xs"></span>
                {{ statusLabel(props.row.status) }}
              </q-chip>
            </q-td>

            <!-- Columna de Acciones -->
            <q-td key="actions" :props="props" class="text-right">
              <div class="row items-center justify-end q-gutter-x-xs no-wrap">
                <q-btn
                  flat
                  round
                  dense
                  color="primary"
                  icon="edit"
                  class="action-btn"
                  @click="openEditDialog(props.row)"
                >
                  <q-tooltip>Editar licencia</q-tooltip>
                </q-btn>

                <q-btn
                  flat
                  round
                  dense
                  color="negative"
                  icon="delete"
                  class="action-btn"
                  @click="confirmDeleteLicense(props.row)"
                >
                  <q-tooltip>Eliminar definitivamente</q-tooltip>
                </q-btn>
              </div>
            </q-td>
          </q-tr>

          <!-- FILA EXPANDIBLE: SECCIONES DETALLADAS DE LA LICENCIA -->
          <q-tr v-show="props.expand" :props="props">
            <q-td colspan="100%" class="bg-grey-1 q-pa-md">
              <div class="row q-col-gutter-md">
                <!-- Sección 1: Relaciones y Credenciales -->
                <div class="col-12 col-md-4">
                  <q-card flat class="q-pa-sm border-radius-8 bg-white card-border h-100">
                    <div class="text-weight-bold text-primary q-mb-xs row items-center">
                      <q-icon name="key" size="18px" class="q-mr-xs" /> Credenciales y Relaciones
                    </div>
                    <div class="text-caption text-grey-8"><b>ID Producto:</b> {{ props.row.product_id || 'N/D' }}</div>
                    <div class="text-caption text-grey-8"><b>ID Activo Cliente:</b> {{ props.row.customer_asset_id || 'Sin asignar' }}</div>
                    <div class="text-caption text-grey-8"><b>ID Orden Servicio:</b> {{ props.row.service_order_id || 'No vinculada' }}</div>
                    <div class="text-caption text-grey-8"><b>Correo Registro:</b> {{ props.row.registration_email || 'No especificado' }}</div>
                    <div class="text-caption text-grey-8"><b>No. Suscripción:</b> {{ props.row.subscription_number || 'No especificado' }}</div>
                    <div class="text-caption text-grey-8"><b>Últimos 5:</b> {{ props.row.license_key_last_five || 'N/D' }}</div>
                    <div class="text-caption text-grey-8" v-if="props.row.management_portal_url">
                      <b>Portal:</b> {{ props.row.management_portal_url }}
                    </div>
                  </q-card>
                </div>

                <!-- Sección 2: Vigencia y Renovación -->
                <div class="col-12 col-md-4">
                  <q-card flat class="q-pa-sm border-radius-8 bg-white card-border h-100">
                    <div class="text-weight-bold text-primary q-mb-xs row items-center">
                      <q-icon name="event_repeat" size="18px" class="q-mr-xs" /> Vigencia y Renovación
                    </div>
                    <div class="text-caption text-grey-8"><b>Fecha de Compra:</b> {{ props.row.purchase_date || 'No registrada' }}</div>
                    <div class="text-caption text-grey-8"><b>Fecha de Activación:</b> {{ props.row.activation_date || 'Pendiente' }}</div>
                    <div class="text-caption text-grey-8"><b>Fecha de Expiración:</b> {{ props.row.expiration_date || 'Pendiente' }}</div>
                    <div class="text-caption text-grey-8"><b>Días de Notificación:</b> {{ props.row.notification_days ?? 14 }} días</div>
                    <div class="text-caption text-grey-8"><b>Renovación Automática:</b> {{ props.row.auto_renewal ? 'Sí' : 'No' }}</div>
                    <div class="text-caption text-grey-8"><b>Costo Renovación:</b> ${{ Number(props.row.renewal_cost || 0).toFixed(2) }}</div>
                    <div class="text-caption text-grey-8"><b>Responsable:</b> {{ props.row.renewal_manager || 'No asignado' }}</div>
                  </q-card>
                </div>

                <!-- Sección 3: Notas y Detalles -->
                <div class="col-12 col-md-4">
                  <q-card flat class="q-pa-sm border-radius-8 bg-white card-border h-100">
                    <div class="text-weight-bold text-primary q-mb-xs row items-center">
                      <q-icon name="description" size="18px" class="q-mr-xs" /> Notas y Observaciones
                    </div>
                    <div class="text-caption text-grey-7"><b>Equipo Asignado:</b> {{ props.row.assigned_equipment || 'No especificado' }}</div>
                    <div class="text-caption text-grey-7"><b>Serie del Equipo:</b> {{ props.row.equipment_serial_number || 'No especificada' }}</div>
                    <div class="text-caption text-grey-7 q-mt-xs"><b>Notas:</b> {{ props.row.notes || 'Sin notas adicionales.' }}</div>
                  </q-card>
                </div>
              </div>
            </q-td>
          </q-tr>
        </template>

        <!-- Slot de Carga Personalizado -->
        <template #loading>
          <q-inner-loading showing color="primary">
            <q-spinner-dots size="48px" />
          </q-inner-loading>
        </template>

        <!-- Slot Sin Datos -->
        <template #no-data="{ message }">
          <div class="full-width column flex-center q-pa-xl text-grey-6">
            <q-icon name="search_off" size="48px" class="q-mb-sm text-grey-5" />
            <div class="text-subtitle1 text-weight-medium">{{ message }}</div>
            <div class="text-caption">Pruebe ajustando los filtros de búsqueda</div>
          </div>
        </template>
      </q-table>
    </q-card>

    <!-- Componente Modal para Crear/Editar Licencia -->
    <LicenseFormDialog
      v-model="dialogVisible"
      :license="selectedLicense"
      @saved="onLicenseSaved"
    />
  </q-page>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { api } from '@/boot/axios'
import LicenseFormDialog from '@/components/licenses/LicenseFormDialog.vue'

const $q = useQuasar()

const loading = ref(false)
const licenses = ref([])
const totalLicenses = ref(0)

const dialogVisible = ref(false)
const selectedLicense = ref(null)

const filters = reactive({
  search: '',
  status: '',
})

const statusFilterOptions = [
  { label: 'Todos los estados', value: '' },
  { label: 'Pendientes', value: 'pending' },
  { label: 'Activas', value: 'active' },
  { label: 'Vencidas', value: 'expired' },
  { label: 'Suspendidas', value: 'suspended' },
  { label: 'Canceladas', value: 'cancelled' },
]

const pagination = ref({
  sortBy: 'product_name',
  descending: false,
  page: 1,
  rowsPerPage: 10,
  rowsNumber: 0,
})

const columns = [
  { name: 'expand', label: '', align: 'center', field: 'expand', sortable: false },
  { name: 'product_name', label: 'Licencia / Cliente', align: 'left', field: 'product_name', sortable: true },
  { name: 'assignment', label: 'Equipo / Suscripción', align: 'left', field: 'assigned_equipment', sortable: true },
  { name: 'lifecycle', label: 'Vigencia / Renovación', align: 'left', field: 'expiration_date', sortable: true },
  { name: 'credentials_summary', label: 'Clave / Correo', align: 'left', field: 'license_key_last_five' },
  { name: 'status', label: 'Estado', align: 'left', field: 'status', sortable: true },
  { name: 'actions', label: 'Acciones', align: 'right' },
]

function statusLabel(status) {
  const map = {
    pending: 'Pendiente',
    active: 'Activa',
    expired: 'Vencida',
    suspended: 'Suspendida',
    cancelled: 'Cancelada',
  }
  return map[status] || status || 'Pendiente'
}

// Cargar licencias con filtros y paginación desde el backend
async function loadLicenses() {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      perPage: pagination.value.rowsPerPage,
      sortBy: pagination.value.sortBy,
      descending: pagination.value.descending,
    }

    if (filters.search) params.search = filters.search
    if (filters.status) params.status = filters.status

    const response = await api.get('/licenses', { params })

    if (response.data?.success) {
      licenses.value = response.data.data
      const meta = response.data.meta
      pagination.value.rowsNumber = meta.total
      totalLicenses.value = meta.total
    }
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.response?.data?.message || 'Error al cargar el listado de licencias.',
      position: 'top-right',
      icon: 'error',
    })
  } finally {
    loading.value = false
  }
}

function onRequest(props) {
  const { page, rowsPerPage, sortBy, descending } = props.pagination
  pagination.value.page = page
  pagination.value.rowsPerPage = rowsPerPage
  pagination.value.sortBy = sortBy
  pagination.value.descending = descending
  loadLicenses()
}

function openCreateDialog() {
  selectedLicense.value = null
  dialogVisible.value = true
}

function openEditDialog(license) {
  selectedLicense.value = { ...license }
  dialogVisible.value = true
}

function onLicenseSaved() {
  loadLicenses()
}

function confirmDeleteLicense(license) {
  $q.dialog({
    title: 'Eliminar Licencia',
    message: `¿Estás completamente seguro de eliminar permanentemente la licencia "${license.product_name}"? Esta acción no se puede deshacer.`,
    cancel: { flat: true, label: 'Cancelar', color: 'grey-7' },
    ok: { label: 'Sí, Eliminar', color: 'negative' },
    persistent: true,
  }).onOk(async () => {
    try {
      const response = await api.delete(`/licenses/${license.id}`)
      $q.notify({
        type: 'positive',
        message: response.data.message || 'Licencia eliminada correctamente.',
        position: 'top-right',
        icon: 'check_circle',
      })
      loadLicenses()
    } catch (error) {
      $q.notify({
        type: 'negative',
        message: error.response?.data?.message || 'No se pudo eliminar la licencia.',
        position: 'top-right',
        icon: 'error',
      })
    }
  })
}

onMounted(() => {
  loadLicenses()
})
</script>

<style scoped lang="scss">
.border-radius-8 {
  border-radius: 8px;
}
.border-radius-12 {
  border-radius: 12px;
}
.card-border {
  border: 1px solid #cbd5e1;
}
.border-primary {
  border: 1px solid rgba(18, 84, 224, 0.3);
}

.status-chip-active {
  background: #f0fdf4 !important;
  color: #15803d !important;
  border: 1px solid rgba(22, 163, 74, 0.3);
}

.status-chip-pending {
  background: #fffbeb !important;
  color: #b45309 !important;
  border: 1px solid rgba(245, 158, 11, 0.35);
}

.status-chip-inactive {
  background: #fef2f2 !important;
  color: #b91c1c !important;
  border: 1px solid rgba(220, 38, 38, 0.3);
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  display: inline-block;
}

.dot-active {
  background-color: #22c55e;
  box-shadow: 0 0 6px rgba(34, 197, 94, 0.7);
}

.dot-pending {
  background-color: #f59e0b;
}

.dot-inactive {
  background-color: #ef4444;
}

.action-btn {
  transition: transform 0.15s ease;
  &:hover {
    transform: scale(1.1);
  }
}

.licenses-table {
  :deep(.q-table__top) {
    padding: 12px 16px;
  }
  :deep(thead tr th) {
    font-weight: 700;
    color: #475569;
    background-color: #f8fafc;
    border-bottom: 2px solid #e2e8f0;
    font-size: 12px;
    letter-spacing: 0.5px;
  }
  :deep(tbody tr:hover) {
    background-color: #f1f5f9;
  }
}
</style>