<template>
  <q-page class="q-pa-lg">
    <!-- Header del Módulo -->
    <div class="row items-center justify-between q-mb-md">
      <div>
        <div class="text-h5 text-weight-bolder text-dark row items-center">
          <q-avatar size="38px" color="primary" text-color="white" class="q-mr-sm shadow-2">
            <q-icon name="devices" size="24px" />
          </q-avatar>
          Activos de Clientes
          <q-badge
            color="blue-1"
            text-color="primary"
            class="q-ml-sm text-weight-bold q-px-sm q-py-xs border-primary"
          >
            {{ totalAssets }} {{ totalAssets === 1 ? 'activo' : 'activos' }}
          </q-badge>
        </div>
        <div class="text-caption text-grey-8 q-mt-xs">
          Gestión de equipos, dispositivos, números de serie y asignaciones por cliente
        </div>
      </div>

      <div>
        <q-btn
          color="secondary"
          icon="add_box"
          label="Nuevo Activo"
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
            placeholder="Buscar por nombre, marca, modelo, serie o IMEI..."
            outlined
            dense
            clearable
            debounce="350"
            @update:model-value="loadAssets"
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
            @update:model-value="loadAssets"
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
            @click="loadAssets"
          >
            <q-tooltip>Actualizar listado</q-tooltip>
          </q-btn>
        </div>
      </div>
    </q-card>

    <!-- Tabla Principal de Activos -->
    <q-card flat class="border-radius-12 bg-white card-border shadow-1 overflow-hidden">
      <q-table
        :rows="assets"
        :columns="columns"
        row-key="id"
        :loading="loading"
        v-model:pagination="pagination"
        @request="onRequest"
        flat
        binary-state-sort
        rows-per-page-label="Registros por página:"
        no-data-label="No se encontraron equipos o activos registrados"
        class="assets-table"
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
                <q-tooltip>Ver toda la información del equipo</q-tooltip>
              </q-btn>
            </q-td>

            <!-- Columna Nombre y Propietario -->
            <q-td key="name" :props="props">
              <div class="column">
                <span class="text-weight-bold text-dark text-body2">
                  {{ props.row.name }}
                </span>
                <span class="text-caption text-primary text-weight-medium" v-if="props.row.customer">
                  Cliente: {{ props.row.customer.legal_name || props.row.customer.trade_name }}
                </span>
                <span class="text-caption text-grey-6">
                  Tipo: {{ props.row.asset_type }}
                </span>
              </div>
            </q-td>

            <!-- Columna Identificación (Marca, Modelo, Serie) -->
            <q-td key="identification" :props="props">
              <div class="column">
                <span class="text-weight-bold text-dark">
                  {{ props.row.brand_id ? props.row.brand_id : 'Sin marca' }} - {{ props.row.model || 'N/D' }}
                </span>
                <span class="text-caption text-grey-7">
                  <b>S/N:</b> {{ props.row.serial_number || 'No especificado' }}
                </span>
                <span class="text-caption text-grey-6" v-if="props.row.imei">
                  <b>IMEI:</b> {{ props.row.imei }}
                </span>
              </div>
            </q-td>

            <!-- Columna Ubicación -->
            <q-td key="location" :props="props">
              <div class="column">
                <span class="text-weight-medium text-dark">
                  {{ props.row.location || 'Sin ubicación' }}
                </span>
                <span class="text-caption text-grey-6" v-if="props.row.internal_code">
                  Cód. Interno: {{ props.row.internal_code }}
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
                Activo
              </q-chip>
              <q-chip v-else dense class="q-px-sm status-chip-inactive text-weight-bold">
                <span class="status-dot dot-inactive q-mr-xs"></span>
                {{ assetStatusLabel(props.row.status) }}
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
                  <q-tooltip>Editar activo</q-tooltip>
                </q-btn>

                <q-btn
                  flat
                  round
                  dense
                  color="negative"
                  icon="delete"
                  class="action-btn"
                  @click="confirmDeleteAsset(props.row)"
                >
                  <q-tooltip>Eliminar definitivamente</q-tooltip>
                </q-btn>
              </div>
            </q-td>
          </q-tr>

          <!-- FILA EXPANDIBLE: DETALLES COMPLETOS DEL ACTIVO -->
          <q-tr v-show="props.expand" :props="props">
            <q-td colspan="100%" class="bg-grey-1 q-pa-md">
              <div class="row q-col-gutter-md">
                <!-- Sección 1: Relaciones e IDs -->
                <div class="col-12 col-md-4">
                  <q-card flat class="q-pa-sm border-radius-8 bg-white card-border h-100">
                    <div class="text-weight-bold text-primary q-mb-xs row items-center">
                      <q-icon name="link" size="18px" class="q-mr-xs" /> Relaciones del Sistema
                    </div>
                    <div class="text-caption text-grey-8"><b>ID Producto Catálogo:</b> {{ props.row.product_id || 'Ninguno (Libre)' }}</div>
                    <div class="text-caption text-grey-8"><b>Categoría ID:</b> {{ props.row.category_id || 'No asignada' }}</div>
                    <div class="text-caption text-grey-8"><b>Subcategoría ID:</b> {{ props.row.subcategory_id || 'No asignada' }}</div>
                    <div class="text-caption text-grey-8"><b>Código Interno:</b> {{ props.row.internal_code || 'N/D' }}</div>
                  </q-card>
                </div>

                <!-- Sección 2: Fechas importantes -->
                <div class="col-12 col-md-4">
                  <q-card flat class="q-pa-sm border-radius-8 bg-white card-border h-100">
                    <div class="text-weight-bold text-primary q-mb-xs row items-center">
                      <q-icon name="event" size="18px" class="q-mr-xs" /> Fechas y Vigencia
                    </div>
                    <div class="text-caption text-grey-8"><b>Fecha de Compra:</b> {{ props.row.purchase_date || 'No registrada' }}</div>
                    <div class="text-caption text-grey-8"><b>Fecha de Instalación:</b> {{ props.row.installation_date || 'No registrada' }}</div>
                    <div class="text-caption text-grey-8"><b>Inicio de Servicio:</b> {{ props.row.service_start_date || 'N/D' }}</div>
                    <div class="text-caption text-grey-8"><b>Fin de Servicio:</b> {{ props.row.service_end_date || 'N/D' }}</div>
                  </q-card>
                </div>

                <!-- Sección 3: Notas y Observaciones -->
                <div class="col-12 col-md-4">
                  <q-card flat class="q-pa-sm border-radius-8 bg-white card-border h-100">
                    <div class="text-weight-bold text-primary q-mb-xs row items-center">
                      <q-icon name="notes" size="18px" class="q-mr-xs" /> Observaciones y Notas
                    </div>
                    <div class="text-caption text-grey-7"><b>Ubicación Física:</b> {{ props.row.location || 'No especificada' }}</div>
                    <div class="text-caption text-grey-7 q-mt-xs"><b>Notas del equipo:</b> {{ props.row.notes || 'Sin notas adicionales registradas.' }}</div>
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

      <CustomerAssetFormDialog 
        v-model="dialogVisible"
        :asset="selectedAsset"
        @saved="onAssetSaved" 
    />
  </q-page>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { api } from '@/boot/axios'
import CustomerAssetFormDialog from '@/components/customer_assets/CustomerAssetFormDialog.vue'
import { activeStatusFilterOptions, customerAssetStatusOptions } from '@/constants/options'

const $q = useQuasar()

const loading = ref(false)
const assets = ref([])
const totalAssets = ref(0)

const dialogVisible = ref(false)
const selectedAsset = ref(null)

const filters = reactive({
  search: '',
  status: '',
})

const statusFilterOptions = activeStatusFilterOptions

const pagination = ref({
  sortBy: 'name',
  descending: false,
  page: 1,
  rowsPerPage: 10,
  rowsNumber: 0,
})

// Columnas basadas estrictamente en la estructura de la tabla customer_assets
const columns = [
  { name: 'expand', label: '', align: 'center', field: 'expand', sortable: false },
  { name: 'name', label: 'Nombre / Cliente', align: 'left', field: 'name', sortable: true },
  { name: 'identification', label: 'Marca / Modelo / Serie', align: 'left', field: 'model', sortable: true },
  { name: 'location', label: 'Ubicación / Código', align: 'left', field: 'location', sortable: true },
  { name: 'status', label: 'Estado', align: 'left', field: 'status', sortable: true },
  { name: 'actions', label: 'Acciones', align: 'right' },
]

const assetStatusLabel = (status) =>
  customerAssetStatusOptions.find(option => option.value === status)?.label || status

// Cargar activos con filtros y paginación desde el backend
async function loadAssets() {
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

    // Endpoint correspondiente para los activos de clientes en tu API
    const response = await api.get('/customer-assets', { params })

    if (response.data?.success) {
      assets.value = response.data.data
      const meta = response.data.meta
      pagination.value.rowsNumber = meta.total
      totalAssets.value = meta.total
    }
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.response?.data?.message || 'Error al cargar el listado de activos de clientes.',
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
  loadAssets()
}

function openCreateDialog() {
  selectedAsset.value = null
  dialogVisible.value = true
}

function openEditDialog(asset) {
  selectedAsset.value = { ...asset }
  dialogVisible.value = true
}

function onAssetSaved() {
  loadAssets()
}

function confirmDeleteAsset(asset) {
  $q.dialog({
    title: 'Eliminar Activo',
    message: `¿Estás completamente seguro de eliminar permanentemente el activo "${asset.name}"? Esta acción no se puede deshacer.`,
    cancel: { flat: true, label: 'Cancelar', color: 'grey-7' },
    ok: { label: 'Sí, Eliminar', color: 'negative' },
    persistent: true,
  }).onOk(async () => {
    try {
      const response = await api.delete(`/customer-assets/${asset.id}`)
      $q.notify({
        type: 'positive',
        message: response.data.message || 'Activo eliminado correctamente.',
        position: 'top-right',
        icon: 'check_circle',
      })
      loadAssets()
    } catch (error) {
      $q.notify({
        type: 'negative',
        message: error.response?.data?.message || 'No se pudo eliminar el activo.',
        position: 'top-right',
        icon: 'error',
      })
    }
  })
}

onMounted(() => {
  loadAssets()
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

.dot-inactive {
  background-color: #ef4444;
}

.action-btn {
  transition: transform 0.15s ease;
  &:hover {
    transform: scale(1.1);
  }
}

.assets-table {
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