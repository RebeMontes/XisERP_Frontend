<template>
  <q-dialog v-model="isOpen" persistent transition-show="scale" transition-hide="scale">
    <q-card style="width: 950px; max-width: 98vw;" class="border-radius-12 bg-white">
      <!-- Encabezado -->
      <q-card-section class="row items-center justify-between q-pb-sm border-bottom">
        <div class="text-h6 text-weight-bold text-dark row items-center">
          <q-icon name="assignment" color="primary" class="q-mr-xs" size="24px" />
          {{ isEditing ? 'Editar Orden de Servicio' : 'Nueva Orden de Servicio' }}
        </div>
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>

      <q-form @submit="onSubmit">
        <q-card-section class="q-pa-md">
          <q-tabs
            v-model="tab"
            dense
            class="text-grey-8"
            active-color="primary"
            indicator-color="primary"
            align="justify"
            narrow-indicator
          >
            <q-tab name="general" icon="info" label="General y Asignación" />
            <q-tab name="service" icon="build" label="Servicio y Fechas" />
            <q-tab name="assets" icon="devices" label="Equipos / Activos *" :disable="isEditing" />
            <q-tab name="financial" icon="payments" label="Costos y Pagos" />
          </q-tabs>

          <q-separator />

          <!-- keep-alive: mantiene montadas todas las pestañas para que q-form valide los campos de todas -->
          <q-tab-panels v-model="tab" animated keep-alive class="q-pt-md">

            <!-- PESTAÑA 1: GENERAL Y ASIGNACIÓN -->
            <q-tab-panel name="general" class="q-pa-none">
              <div class="row q-col-gutter-md">
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.order_number"
                    label="Folio de la Orden"
                    outlined
                    dense
                    readonly
                    class="bg-grey-2"
                    hint="Generado automáticamente"
                  />
                </div>

                <div class="col-12 col-sm-6">
                  <q-select
                    v-model="form.customer_id"
                    :options="customerOptions"
                    emit-value
                    map-options
                    outlined
                    dense
                    label="Cliente *"
                    :rules="[val => !!val || 'Selecciona un cliente']"
                    @update:model-value="onCustomerChange"
                  >
                    <template #append>
                      <q-btn round dense flat icon="add" @click.stop="showCustomerModal = true" />
                    </template>
                  </q-select>
                  <customer-form-dialog v-model="showCustomerModal" @saved="onCustomerCreated" />
                </div>

                <div class="col-12 col-sm-6">
                  <q-select
                    v-model="form.technician_id"
                    :options="technicianOptions"
                    emit-value
                    map-options
                    outlined
                    dense
                    clearable
                    label="Técnico Asignado"
                  >
                    <template #append>
                      <q-btn round dense flat icon="add" @click.stop="showUserModal = true" />
                    </template>
                  </q-select>
                  <user-form-dialog v-model="showUserModal" @saved="loadCatalogs" />
                </div>

                <div class="col-12 col-sm-6">
                  <q-input
                    v-model.number="form.warranty_days"
                    type="number"
                    label="Días de Garantía"
                    outlined
                    dense
                    min="0"
                  />
                </div>
              </div>
            </q-tab-panel>

            <!-- PESTAÑA 2: SERVICIO Y FECHAS -->
            <q-tab-panel name="service" class="q-pa-none">
              <div class="row q-col-gutter-md">
                <div class="col-12 col-sm-4">
                  <q-input
                    v-model="form.service_type"
                    label="Tipo de Servicio *"
                    outlined
                    dense
                    maxlength="30"
                    placeholder="Ej. Reparación, Mantenimiento"
                    :rules="[val => !!val || 'El tipo de servicio es obligatorio']"
                  />
                </div>
                <div class="col-12 col-sm-4">
                  <q-select v-model="form.priority" :options="priorityOptions" label="Prioridad" outlined dense emit-value map-options />
                </div>
                <div class="col-12 col-sm-4">
                  <q-select v-model="form.status" :options="statusOptions" label="Estatus" outlined dense emit-value map-options />
                </div>
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.received_at"
                    label="Fecha de Recibido *"
                    outlined
                    dense
                    type="datetime-local"
                    :rules="[val => !!val || 'La fecha de recibido es obligatoria']"
                  />
                </div>
                <div class="col-12 col-sm-6">
                  <q-input v-model="form.promised_at" label="Fecha Promesa de Entrega" outlined dense type="datetime-local" />
                </div>
              </div>
            </q-tab-panel>

            <!-- PESTAÑA 3: EQUIPOS / ACTIVOS (customer_assets) -->
            <q-tab-panel name="assets" class="q-pa-none">
              <div class="text-subtitle2 text-weight-bold q-mb-sm">Equipos asociados a la orden</div>
              <div class="text-caption text-grey-7 q-mb-md">
                Selecciona un equipo registrado del cliente o activa la opción para registrar uno nuevo en este momento.
              </div>

              <q-card v-for="(item, index) in form.assets" :key="index" bordered flat class="q-pa-md q-mb-md bg-grey-1">
                <div class="row items-center justify-between q-mb-sm">
                  <div class="text-weight-bold text-primary">Equipo #{{ index + 1 }}</div>
                  <q-btn v-if="form.assets.length > 1" flat round dense color="negative" icon="delete" @click="removeAssetRow(index)" />
                </div>

                <div class="row q-col-gutter-sm">
                  <!-- Equipo existente del cliente -->
                  <div v-if="!item.is_new" class="col-12">
                    <div class="row q-col-gutter-sm items-center">
                      <div class="col-grow">
                        <q-select
                          v-model="item.customer_asset_id"
                          :options="clientAssetOptions"
                          emit-value
                          map-options
                          outlined
                          dense
                          label="Seleccionar Equipo Existente *"
                          :disable="!form.customer_id"
                          :hint="!form.customer_id ? 'Primero selecciona un cliente en la pestaña General' : ''"
                          :rules="[val => !!val || 'Selecciona un equipo o registra uno nuevo']"
                        />
                      </div>
                      <div class="col-auto">
                        <q-btn outline color="primary" label="Registrar Nuevo Equipo" icon="add" dense class="q-px-sm" @click="item.is_new = true" />
                      </div>
                    </div>
                  </div>

                  <!-- Nuevo equipo: todos los campos de customer_assets -->
                  <template v-else>
                    <div class="col-12 row items-center justify-between bg-blue-1 q-pa-xs rounded-borders q-mb-xs">
                      <span class="text-caption text-weight-bold text-blue-9 q-ml-xs">Registrando nuevo activo para este cliente</span>
                      <q-btn flat dense color="primary" label="Elegir existente" size="sm" @click="item.is_new = false" />
                    </div>

                    <div class="col-12 col-sm-4">
                      <q-input
                        v-model="item.new_asset.name"
                        label="Nombre / Tipo de Equipo *"
                        outlined
                        dense
                        maxlength="150"
                        placeholder="Ej. Laptop Dell Latitude"
                        :rules="[val => !!val || 'El nombre es obligatorio']"
                      />
                    </div>
                    <div class="col-12 col-sm-4">
                      <q-input
                        v-model="item.new_asset.asset_type"
                        label="Tipo de Activo *"
                        outlined
                        dense
                        maxlength="30"
                        placeholder="Ej. Laptop, Desktop, Tablet"
                        :rules="[val => !!val || 'El tipo de activo es obligatorio']"
                      />
                    </div>
                    <div class="col-12 col-sm-4">
                      <q-select v-model="item.new_asset.brand_id" :options="brandOptions" emit-value map-options clearable label="Marca" outlined dense />
                    </div>

                    <div class="col-12 col-sm-4">
                      <q-select
                        v-model="item.new_asset.product_id"
                        :options="filteredProducts"
                        emit-value
                        map-options
                        clearable
                        use-input
                        input-debounce="0"
                        label="Producto (inventario)"
                        outlined
                        dense
                        @filter="filterProducts"
                      />
                    </div>
                    <div class="col-12 col-sm-4">
                      <q-select
                        v-model="item.new_asset.category_id"
                        :options="categoryOptions"
                        emit-value
                        map-options
                        clearable
                        label="Categoría"
                        outlined
                        dense
                        @update:model-value="item.new_asset.subcategory_id = null"
                      />
                    </div>
                    <div class="col-12 col-sm-4">
                      <q-select
                        v-model="item.new_asset.subcategory_id"
                        :options="subcategoriesFor(item.new_asset.category_id)"
                        emit-value
                        map-options
                        clearable
                        label="Subcategoría"
                        outlined
                        dense
                      />
                    </div>

                    <div class="col-12 col-sm-4">
                      <q-input v-model="item.new_asset.model" label="Modelo" outlined dense maxlength="100" />
                    </div>
                    <div class="col-12 col-sm-4">
                      <q-input v-model="item.new_asset.serial_number" label="Número de Serie" outlined dense maxlength="100" />
                    </div>
                    <div class="col-12 col-sm-4">
                      <q-input v-model="item.new_asset.imei" label="IMEI" outlined dense maxlength="20" />
                    </div>

                    <div class="col-12 col-sm-4">
                      <q-input v-model="item.new_asset.internal_code" label="Código Interno" outlined dense maxlength="50" />
                    </div>
                    <div class="col-12 col-sm-4">
                      <q-input v-model="item.new_asset.location" label="Ubicación / Área" outlined dense maxlength="150" />
                    </div>
                    <div class="col-12 col-sm-4">
                      <q-select v-model="item.new_asset.status" :options="assetStatusOptions" emit-value map-options label="Estatus del Activo" outlined dense />
                    </div>

                    <div class="col-12 col-sm-3">
                      <q-input v-model="item.new_asset.purchase_date" type="date" label="Fecha de Compra" outlined dense stack-label />
                    </div>
                    <div class="col-12 col-sm-3">
                      <q-input v-model="item.new_asset.installation_date" type="date" label="Fecha de Instalación" outlined dense stack-label />
                    </div>
                    <div class="col-12 col-sm-3">
                      <q-input v-model="item.new_asset.service_start_date" type="date" label="Inicio de Servicio" outlined dense stack-label />
                    </div>
                    <div class="col-12 col-sm-3">
                      <q-input v-model="item.new_asset.service_end_date" type="date" label="Fin de Servicio" outlined dense stack-label />
                    </div>

                    <div class="col-12">
                      <q-input v-model="item.new_asset.notes" type="textarea" label="Notas del Activo" outlined dense rows="2" />
                    </div>
                  </template>
                </div>
              </q-card>

              <q-btn outline color="primary" icon="add" label="Agregar otro equipo a la orden" class="full-width q-mt-sm" @click="addAssetRow" />
            </q-tab-panel>

            <!-- PESTAÑA 4: COSTOS Y PAGOS -->
            <q-tab-panel name="financial" class="q-pa-none">
              <div class="row q-col-gutter-md">
                <div class="col-12 col-sm-4">
                  <q-input v-model.number="form.subtotal" type="number" step="0.01" min="0" label="Subtotal ($)" outlined dense />
                </div>
                <div class="col-12 col-sm-4">
                  <q-input v-model.number="form.tax_amount" type="number" step="0.01" min="0" label="Impuestos ($)" outlined dense />
                </div>
                <div class="col-12 col-sm-4">
                  <q-input :model-value="total" type="number" label="Total ($)" outlined dense readonly class="bg-grey-2" />
                </div>
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model.number="form.amount_paid"
                    type="number"
                    step="0.01"
                    min="0"
                    label="Monto Pagado ($)"
                    outlined
                    dense
                    :rules="[val => (Number(val) || 0) <= total || 'El pago no puede exceder el total']"
                  />
                </div>
                <div class="col-12 col-sm-6">
                  <q-input :model-value="balanceDue" type="number" label="Saldo Pendiente ($)" outlined dense readonly class="bg-grey-2" />
                </div>
              </div>
            </q-tab-panel>

          </q-tab-panels>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md bg-grey-1 border-top">
          <q-btn flat label="Cancelar" color="grey-7" v-close-popup no-caps />
          <q-btn
            type="submit"
            color="primary"
            :label="isEditing ? 'Guardar Cambios' : 'Registrar Orden'"
            no-caps
            unelevated
            :loading="saving"
            class="q-px-md border-radius-8"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, reactive, watch, computed } from 'vue'
import { useQuasar, date } from 'quasar'
import { api } from '@/boot/axios'
import { customerAssetStatusOptions, serviceOrderPriorityOptions, serviceOrderStatusOptions } from '@/constants/options'
import CustomerFormDialog from '@/components/customers/CustomerFormDialog.vue'
import UserFormDialog from '@/components/users/UserFormDialog.vue'

const props = defineProps({
  modelValue: { type: Boolean, required: true },
  order: { type: Object, default: null },
})
const emit = defineEmits(['update:modelValue', 'saved'])

const $q = useQuasar()
const saving = ref(false)
const tab = ref('general')
const showCustomerModal = ref(false)
const showUserModal = ref(false)

const customerOptions = ref([])
const technicianOptions = ref([])
const brandOptions = ref([])
const productOptions = ref([])
const filteredProducts = ref([])
const categoryOptions = ref([])
const subcategoryOptions = ref([])
const clientAssetOptions = ref([])

const priorityOptions = serviceOrderPriorityOptions
const statusOptions = serviceOrderStatusOptions
const assetStatusOptions = customerAssetStatusOptions

const isOpen = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
})
const isEditing = computed(() => Boolean(props.order?.id))

// Funciones fábrica: cada reset genera objetos nuevos (sin referencias compartidas)
const newAssetRow = () => ({
  is_new: false,
  customer_asset_id: null,
  new_asset: {
    name: '',
    asset_type: '',
    brand_id: null,
    product_id: null,
    category_id: null,
    subcategory_id: null,
    model: '',
    serial_number: '',
    imei: '',
    internal_code: '',
    location: '',
    status: 'active',
    purchase_date: '',
    installation_date: '',
    service_start_date: '',
    service_end_date: '',
    notes: '',
  },
})

const emptyForm = () => ({
  order_number: '',
  customer_id: null,
  technician_id: null,
  service_type: '',
  priority: 'normal',
  status: 'received',
  received_at: '',
  promised_at: '',
  subtotal: 0,
  tax_amount: 0,
  amount_paid: 0,
  warranty_days: 30,
  assets: [newAssetRow()],
})

const form = reactive(emptyForm())

// Totales derivados (el servidor los recalcula; aquí solo se muestran)
const round2 = (n) => Number(n.toFixed(2))
const total = computed(() => round2((Number(form.subtotal) || 0) + (Number(form.tax_amount) || 0)))
const balanceDue = computed(() => round2(total.value - (Number(form.amount_paid) || 0)))
const toInputDate = (v) => (v ? String(v).replace(' ', 'T').slice(0, 16) : '')

// ---- Catálogos ----
async function fetchOptions(url, labelKey) {
  try {
    const res = await api.get(url)
    const list = res.data?.data || res.data || []
    return list.map(item => ({
      label: item[labelKey] || item.name,
      value: item.id,
      category_id: item.category_id ?? null, // solo lo usan las subcategorías
    }))
  } catch (e) {
    console.error(`Error al cargar ${url}`, e)
    return []
  }
}

async function loadCatalogs() {
  const [customers, users, brands, products, categories, subcategories] = await Promise.all([
    fetchOptions('/customers?perPage=100', 'legal_name'),
    fetchOptions('/users?perPage=100', 'name'),
    fetchOptions('/brands?perPage=100', 'name'),
    fetchOptions('/products?perPage=100', 'description'),
    fetchOptions('/categories?perPage=100', 'name'),
    fetchOptions('/subcategories?perPage=500', 'name'),
  ])
  customerOptions.value = customers
  technicianOptions.value = users
  brandOptions.value = brands
  productOptions.value = products
  filteredProducts.value = products
  categoryOptions.value = categories
  subcategoryOptions.value = subcategories
}

// Si la subcategoría trae category_id se filtra por la categoría elegida; si no, se muestran todas
const subcategoriesFor = (categoryId) =>
  subcategoryOptions.value.filter(s => !categoryId || s.category_id == null || s.category_id === categoryId)

function filterProducts(val, update) {
  update(() => {
    const needle = val.toLowerCase()
    filteredProducts.value = productOptions.value.filter(p => p.label.toLowerCase().includes(needle))
  })
}

async function loadCustomerAssets(customerId) {
  clientAssetOptions.value = []
  if (!customerId) return
  try {
    const { data } = await api.get('/customer-assets', {
      params: { customer_id: customerId, perPage: -1 },
    })
    const list = Array.isArray(data) ? data : (data?.data ?? [])
    clientAssetOptions.value = list.map(a => ({
      label: `${a.name} (Serie: ${a.serial_number || 'No disponible'})`,
      value: a.id,
    }))
  } catch (e) {
    console.error('Error al cargar activos del cliente', e.response?.status, e.response?.data)
    $q.notify({ type: 'negative', message: 'No se pudieron cargar los equipos del cliente.', position: 'top-right' })
  }
}

function onCustomerChange(customerId) {
  // Los equipos elegidos pertenecían al cliente anterior
  form.assets.forEach(item => { item.customer_asset_id = null })
  loadCustomerAssets(customerId)
}

async function onCustomerCreated(customer) {
  customerOptions.value = await fetchOptions('/customers?perPage=100', 'legal_name')
  if (customer?.id) {
    form.customer_id = customer.id
    onCustomerChange(customer.id)
  }
}

// ---- Equipos ----
const addAssetRow = () => form.assets.push(newAssetRow())
const removeAssetRow = (index) => form.assets.splice(index, 1)

// ---- Inicialización al abrir ----
async function fetchNextFolio() {
  const res = await api.get('/service-orders/next-folio').catch(() => null)
  if (res?.data?.success) form.order_number = res.data.folio
}

watch(isOpen, (open) => {
  if (!open) return
  tab.value = 'general'
  Object.assign(form, emptyForm())
  loadCatalogs()

  if (isEditing.value) {
    // Solo se copian los campos propios de la orden (no las relaciones cargadas)
    Object.keys(form).forEach(key => {
      if (key !== 'assets' && props.order[key] !== undefined) form[key] = props.order[key]
    })
    form.received_at = toInputDate(props.order.received_at)
    form.promised_at = toInputDate(props.order.promised_at)
  } else {
    form.received_at = date.formatDate(Date.now(), 'YYYY-MM-DDTHH:mm')
    fetchNextFolio()
  }
}, { immediate: true })


// ---- Envío ----
function buildPayload() {
  const { assets, ...order } = form
  delete order.order_number // el folio lo genera el servidor

  // Al editar solo se actualiza la orden; los equipos se registran al crearla
  if (isEditing.value) return order

  return {
    ...order,
    assets: assets.map(({ is_new, new_asset, customer_asset_id }) =>
      is_new ? { new_asset } : { customer_asset_id }
    ),
  }
}

async function onSubmit() {
  saving.value = true
  try {
    if (isEditing.value) {
      await api.put(`/service-orders/${props.order.id}`, buildPayload())
    } else {
      await api.post('/service-orders', buildPayload())
    }
    $q.notify({
      type: 'positive',
      message: isEditing.value ? 'Orden actualizada correctamente.' : 'Orden creada correctamente.',
      position: 'top-right',
    })
    emit('saved')
    isOpen.value = false
  } catch (error) {
    const errors = error.response?.data?.errors
    $q.notify({
      type: 'negative',
      message: (errors && Object.values(errors)[0][0])
        || error.response?.data?.message
        || 'Error al guardar la orden de servicio.',
      position: 'top-right',
    })
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.border-radius-8 { border-radius: 8px; }
.border-radius-12 { border-radius: 12px; }
.border-bottom { border-bottom: 1px solid #e2e8f0; }
.border-top { border-top: 1px solid #e2e8f0; }
</style>