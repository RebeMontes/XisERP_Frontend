<template>
  <q-page class="q-pa-lg">
    <!-- Header del Módulo -->
    <div class="row items-center justify-between q-mb-md">
      <div>
        <div class="text-h5 text-weight-bolder text-dark row items-center">
          <q-avatar size="38px" color="primary" text-color="white" class="q-mr-sm shadow-2">
            <q-icon name="assignment" size="24px" />
          </q-avatar>
          Órdenes de Servicio
          <q-badge
            color="blue-1"
            text-color="primary"
            class="q-ml-sm text-weight-bold q-px-sm q-py-xs border-primary"
          >
            {{ totalOrders }} {{ totalOrders === 1 ? 'orden' : 'ordenes' }}
          </q-badge>
        </div>
        <div class="text-caption text-grey-8 q-mt-xs">
          Gestión y seguimiento de órdenes de servicio y equipos
        </div>
      </div>

      <div>
        <q-btn
          color="secondary"
          icon="post_add"
          label="Nueva Orden"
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
            placeholder="Buscar por número de orden, cliente o tipo de servicio..."
            outlined
            dense
            clearable
            debounce="350"
            @update:model-value="loadOrders"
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
            label="Filtrar por Estatus"
            @update:model-value="loadOrders"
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
            @click="loadOrders"
          >
            <q-tooltip>Actualizar listado</q-tooltip>
          </q-btn>
        </div>
      </div>
    </q-card>

    <!-- Tabla Principal de Órdenes con columnas solicitadas -->
    <q-card flat class="border-radius-12 bg-white card-border shadow-1 overflow-hidden">
      <q-table
        :rows="orders"
        :columns="columns"
        row-key="id"
        :loading="loading"
        v-model:pagination="pagination"
        @request="onRequest"
        flat
        binary-state-sort
        rows-per-page-label="Registros por página:"
        no-data-label="No se encontraron órdenes registradas"
        class="orders-table"
      >
        <template #body="props">
          <q-tr :props="props">
            
            <!-- 1. Folio -->
            <q-td key="order_number" :props="props">
              <div class="column">
                <span class="text-weight-bold text-primary text-body2">
                  {{ props.row.order_number || 'N/D' }}
                </span>
                <span class="text-caption text-grey-7" v-if="props.row.service_type">
                  {{ props.row.service_type }}
                </span>
              </div>
            </q-td>

            <!-- 2. Cliente -->
            <q-td key="customer" :props="props">
              <div class="column">
                <span class="text-weight-medium text-dark">
                  {{ props.row.customer?.legal_name || props.row.customer?.trade_name || 'Cliente sin nombre' }}
                </span>
                <span class="text-caption text-grey-7" v-if="props.row.customer?.taxid">
                  RFC/ID: {{ props.row.customer.taxid }}
                </span>
              </div>
            </q-td>

            <!-- 3. Equipo o activo -->
            <q-td key="asset" :props="props">
              <div class="column" v-if="props.row.assets && props.row.assets.length > 0">
                <span class="text-weight-medium text-dark">
                  {{ props.row.assets[0].customer_asset?.name || 'Equipo sin nombre' }}
                </span>
                <span class="text-caption text-grey-7">
                  Serie: {{ props.row.assets[0].customer_asset?.serial_number || 'S/N' }}
                </span>
              </div>
              <span class="text-caption text-grey-5" v-else>
                Sin equipos vinculados
              </span>
            </q-td>

            <!-- 4. Estatus -->
            <q-td key="status" :props="props" class="text-center">
              <q-chip
                dense
                class="text-weight-bold text-uppercase q-px-sm"
                :color="getStatusColor(props.row.status)"
                text-color="white"
              >
                {{ formatStatus(props.row.status) }}
              </q-chip>
            </q-td>

            <!-- 5. Fecha de creación -->
            <q-td key="created_at" :props="props" class="text-center">
              <span class="text-grey-8">
                {{ props.row.created_at ? props.row.created_at.slice(0, 10) : 'N/D' }}
              </span>
            </q-td>

            <!-- 6. Acciones (Incluye Ver Orden, Editar y Eliminar) -->
            <q-td key="actions" :props="props" class="text-right">
              <div class="row items-center justify-end q-gutter-x-xs no-wrap">
                <q-btn
                  flat
                  no-caps
                  label="PDF"
                  icon="picture_as_pdf"
                  :loading="pdfLoadingOrderId === props.row.id"
                  :disable="pdfLoadingOrderId !== null"
                  @click="downloadOrderPdf(props.row)"
                />

                <!-- Botón Ver Orden / Diagnóstico -->
                <q-btn
                  v-if="props.row.status !== 'delivered'"
                  flat
                  round
                  dense
                  color="info"
                  icon="visibility"
                  class="action-btn"
                  @click="openViewOrderModal(props.row)"
                >
                  <q-tooltip>Ver orden y diagnóstico</q-tooltip>
                </q-btn>

                <!-- Botón Editar -->
                <q-btn
                  v-if="props.row.status !== 'delivered'"
                  flat
                  round
                  dense
                  color="primary"
                  icon="edit"
                  class="action-btn"
                  @click="openUpdateOrderModal(props.row)"
                >
                  <q-tooltip>Editar orden</q-tooltip>
                </q-btn>

                <!-- Botón Eliminar -->
                <q-btn
                  flat
                  round
                  dense
                  color="negative"
                  icon="delete"
                  class="action-btn"
                  @click="confirmDeleteOrder(props.row)"
                >
                  <q-tooltip>Eliminar orden</q-tooltip>
                </q-btn>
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
    
    <!-- Modal de Formulario de Creación / Edición -->
    <OrderFormDialog 
      v-model="dialogVisible" 
      :order="selectedOrder" 
      @saved="onOrderSaved" 
    />

    <ShowServiceOrder
      v-if="selectedViewOrder"
      v-model="viewOrderVisible"
      :order="selectedViewOrder"
      @saved="onOrderSaved"
    />

    <UpdateServiceOrderForm
      v-if="selectedUpdateOrder"
      v-model="updateOrderVisible"
      :order="selectedUpdateOrder"
      @saved="onOrderSaved"
    />
  </q-page>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { api } from '@/boot/axios'
import OrderFormDialog from '@/components/orders/OrderFormDialog.vue'
import ShowServiceOrder from '@/components/orders/ShowServiceOrder.vue'
import UpdateServiceOrderForm from '@/components/orders/UpdateServiceOrderForm.vue'
import { serviceOrderStatusFilterOptions, serviceOrderStatusOptions } from '@/constants/options'

const $q = useQuasar()

const updateOrderVisible = ref(false)
const selectedUpdateOrder = ref(null)

const loading = ref(false)
const pdfLoadingOrderId = ref(null)
const orders = ref([])
const totalOrders = ref(0)

const dialogVisible = ref(false)
const selectedOrder = ref(null)
const viewOrderVisible = ref(false)
const selectedViewOrder = ref(null)

const filters = reactive({
  search: '',
  status: '',
})

const statusFilterOptions = serviceOrderStatusFilterOptions

async function downloadOrderPdf(order) {
  pdfLoadingOrderId.value = order.id
  let objectUrl
  let link
  try {
    const { data } = await api.get(`/service-orders/${order.id}/pdf`, { responseType: 'blob' })
    objectUrl = URL.createObjectURL(data)
    link = document.createElement('a')
    link.href = objectUrl
    link.download = `Orden-${order.order_number}.pdf`
    document.body.appendChild(link)
    link.click()
  } catch {
    $q.notify({ type: 'negative', message: 'No se pudo generar el PDF.', position: 'top-right' })
  } finally {
    link?.remove()
    if (objectUrl) setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    pdfLoadingOrderId.value = null
  }
}

const pagination = ref({
  sortBy: 'order_number',
  descending: true,
  page: 1,
  rowsPerPage: 10,
  rowsNumber: 0,
})

const columns = [
  {
    name: 'order_number',
    label: 'Folio',
    align: 'left',
    field: 'order_number',
    sortable: true,
  },
  {
    name: 'customer',
    label: 'Cliente',
    align: 'left',
    field: row => row.customer?.legal_name || row.customer?.trade_name || '',
    sortable: true,
  },
  {
    name: 'asset',
    label: 'Equipo o activo',
    align: 'left',
    field: row => row.assets?.[0]?.customer_asset?.name || '',
  },
  {
    name: 'status',
    label: 'Estatus',
    align: 'center',
    field: 'status',
    sortable: true,
  },
  {
    name: 'created_at',
    label: 'Fecha de creación',
    align: 'center',
    field: 'created_at',
    sortable: true,
  },
  {
    name: 'actions',
    label: 'Acciones',
    align: 'right',
  },
]

// Funciones auxiliares para estatus
function getStatusColor(status) {
  const colors = {
    received: 'blue-7',
    in_progress: 'orange-7',
    completed: 'positive',
    delivered: 'purple-7'
  }
  return colors[status] || 'grey-7'
}

function formatStatus(status) {
  return serviceOrderStatusOptions.find(option => option.value === status)?.label || status || 'N/D'
}

// Cargar órdenes asegurando traer las relaciones de cliente y activos
async function loadOrders() {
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

    const response = await api.get('/service-orders', { params })

    if (response.data?.success) {
      orders.value = response.data.data
      const meta = response.data.meta
      pagination.value.rowsNumber = meta.total
      totalOrders.value = meta.total
    }
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.response?.data?.message || 'Error al cargar el listado de órdenes de servicio.',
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
  loadOrders()
}

function openCreateDialog() {
  selectedOrder.value = null
  dialogVisible.value = true
}

function openUpdateOrderModal(order) {
  selectedUpdateOrder.value = order
  updateOrderVisible.value = true
}

function openViewOrderModal(order) {
  selectedViewOrder.value = order
  viewOrderVisible.value = true
}

function onOrderSaved() {
  loadOrders()
}

function confirmDeleteOrder(order) {
  $q.dialog({
    title: 'Eliminar Orden',
    message: `¿Estás completamente seguro de eliminar permanentemente la orden folio "${order.order_number}"? Esta acción no se puede deshacer.`,
    cancel: { flat: true, label: 'Cancelar', color: 'grey-7' },
    ok: { label: 'Sí, Eliminar', color: 'negative' },
    persistent: true,
  }).onOk(async () => {
    try {
      const response = await api.delete(`/service-orders/${order.id}`)
      $q.notify({
        type: 'positive',
        message: response.data.message || 'Orden eliminada correctamente.',
        position: 'top-right',
        icon: 'check_circle',
      })
      loadOrders()
    } catch (error) {
      $q.notify({
        type: 'negative',
        message: error.response?.data?.message || 'No se pudo eliminar la orden.',
        position: 'top-right',
        icon: 'error',
      })
    }
  })
}

onMounted(() => {
  loadOrders()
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

.action-btn {
  transition: transform 0.15s ease;
  &:hover {
    transform: scale(1.1);
  }
}

.orders-table {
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