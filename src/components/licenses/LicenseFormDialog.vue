<template>
  <q-dialog v-model="isOpen" persistent transition-show="scale" transition-hide="scale">
    <q-card style="width: 850px; max-width: 95vw;" class="border-radius-12 bg-white">
      <!-- Encabezado del Modal -->
      <q-card-section class="row items-center justify-between q-pb-sm border-bottom">
        <div class="text-h6 text-weight-bold text-dark row items-center">
          <q-icon name="vpn_key" color="primary" class="q-mr-xs" size="24px" />
          {{ isEditing ? 'Editar Licencia' : 'Nueva Licencia' }}
        </div>
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>

      <!-- Formulario con Pestañas -->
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
            <q-tab name="general" icon="assignment" label="General y Asignación" />
            <q-tab name="credentials" icon="key" label="Credenciales y Equipo" />
            <q-tab name="lifecycle" icon="event_repeat" label="Vigencia y Renovación" />
          </q-tabs>

          <q-separator />

          <q-tab-panels v-model="tab" animated class="q-pt-md">

            <!-- PESTAÑA 1: GENERAL Y ASIGNACIÓN -->
            <q-tab-panel name="general" class="q-pa-none">
              <div class="row q-col-gutter-md">
                <!-- CLIENTE (OBLIGATORIO) -->
                <div class="col-12 col-sm-6">
                  <q-select
                    v-model="form.customer_id"
                    :options="customerOptions"
                    option-label="label"
                    option-value="value"
                    emit-value
                    map-options
                    outlined
                    dense
                    label="Cliente *"
                    :rules="[val => !!val || 'Selecciona un cliente']"
                  />
                </div>

                <!-- PRODUCTO (OBLIGATORIO) -->
                <div class="col-12 col-sm-6">
                  <q-select
                    v-model="form.product_id"
                    :options="productOptions"
                    option-label="label"
                    option-value="value"
                    emit-value
                    map-options
                    outlined
                    dense
                    label="Producto de Catálogo *"
                    :rules="[val => !!val || 'Selecciona un producto']"
                  />
                </div>

                <!-- NOMBRE DE PRODUCTO / LICENCIA (OBLIGATORIO) -->
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.product_name"
                    label="Nombre del Producto / Licencia *"
                    outlined
                    dense
                    placeholder="Ej. Microsoft 365 Business Standard"
                    :rules="[val => !!val || 'El nombre es obligatorio']"
                  />
                </div>

                <!-- ESTADO (OBLIGATORIO, DEFAULT 'pending') -->
                <div class="col-12 col-sm-6">
                  <q-select
                    v-model="form.status"
                    :options="statusOptions"
                    emit-value
                    map-options
                    outlined
                    dense
                    label="Estado *"
                    :rules="[val => !!val || 'Selecciona un estado']"
                  />
                </div>

                <!-- ACTIVO DEL CLIENTE (OPCIONAL) -->
                <div class="col-12 col-sm-6">
                  <q-select
                    v-model="form.customer_asset_id"
                    :options="filteredAssetOptions"
                    option-label="label"
                    option-value="value"
                    emit-value
                    map-options
                    outlined
                    dense
                    clearable
                    label="Activo del Cliente (Opcional)"
                    hint="Puede quedar vacío si aún no se asigna a un equipo"
                  />
                </div>

                <!-- ORDEN DE SERVICIO (OPCIONAL) -->
                <div class="col-12 col-sm-6">
                  <q-select
                    v-model="form.service_order_id"
                    :options="serviceOrderOptions"
                    option-label="label"
                    option-value="value"
                    emit-value
                    map-options
                    outlined
                    dense
                    clearable
                    label="Orden de Servicio (Opcional)"
                  />
                </div>

                <!-- TIPO DE LICENCIA -->
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.license_type"
                    label="Tipo de Licencia"
                    outlined
                    dense
                    placeholder="Ej. Anual, Perpetua, Suscripción"
                  />
                </div>

                <!-- VERSIÓN -->
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.version"
                    label="Versión"
                    outlined
                    dense
                    placeholder="Ej. 2024 / v12.5"
                  />
                </div>
              </div>
            </q-tab-panel>

            <!-- PESTAÑA 2: CREDENCIALES Y EQUIPO -->
            <q-tab-panel name="credentials" class="q-pa-none">
              <div class="row q-col-gutter-md">
                <!-- EQUIPO ASIGNADO (TEXTO) -->
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.assigned_equipment"
                    label="Equipo Asignado"
                    outlined
                    dense
                    placeholder="Ej. Servidor Contabilidad / PC-04"
                  />
                </div>

                <!-- NÚMERO DE SERIE DEL EQUIPO -->
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.equipment_serial_number"
                    label="Serie del Equipo"
                    outlined
                    dense
                    placeholder="Ej. SN-8847291"
                  />
                </div>

                <!-- CORREO DE REGISTRO -->
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.registration_email"
                    label="Correo de Registro"
                    type="email"
                    outlined
                    dense
                    placeholder="Ej. admin@empresa.com"
                  />
                </div>

                <!-- NÚMERO DE SUSCRIPCIÓN -->
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.subscription_number"
                    label="Número de Suscripción"
                    outlined
                    dense
                    placeholder="Ej. SUB-994812"
                  />
                </div>

                <!-- CLAVE DE LICENCIA CIFRADA -->
                <div class="col-12">
                  <q-input
                    v-model="form.encrypted_license_key"
                    label="Clave de Licencia (Cifrada)"
                    outlined
                    dense
                    type="textarea"
                    rows="2"
                    placeholder="Clave o token cifrado..."
                  />
                </div>

                <!-- URL PORTAL DE ADMINISTRACIÓN -->
                <div class="col-12">
                  <q-input
                    v-model="form.management_portal_url"
                    label="URL del Portal de Administración"
                    outlined
                    dense
                    placeholder="https://portal.proveedor.com"
                  />
                </div>
              </div>
            </q-tab-panel>

            <!-- PESTAÑA 3: VIGENCIA Y RENOVACIÓN -->
            <q-tab-panel name="lifecycle" class="q-pa-none">
              <div class="row q-col-gutter-md">
                <div class="col-12 col-sm-4">
                  <q-input
                    v-model="form.purchase_date"
                    label="Fecha de Compra"
                    type="date"
                    stack-label
                    outlined
                    dense
                  />
                </div>

                <div class="col-12 col-sm-4">
                  <q-input
                    v-model="form.activation_date"
                    :label="isActivationRequired ? 'Fecha de Activación *' : 'Fecha de Activación'"
                    type="date"
                    stack-label
                    outlined
                    dense
                    :rules="isActivationRequired ? [val => !!val || 'Obligatoria al activar'] : []"
                  />
                </div>

                <div class="col-12 col-sm-4">
                  <q-input
                    v-model="form.expiration_date"
                    :label="isActivationRequired ? 'Fecha de Expiración *' : 'Fecha de Expiración'"
                    type="date"
                    stack-label
                    outlined
                    dense
                    :rules="isActivationRequired ? [val => !!val || 'Obligatoria al activar'] : []"
                  />
                </div>

                <div class="col-12 col-sm-4">
                  <q-input
                    v-model.number="form.notification_days"
                    label="Días de Notificación *"
                    type="number"
                    min="0"
                    max="65535"
                    outlined
                    dense
                    :rules="[val => (val !== null && val !== '' && val >= 0) || 'Campo obligatorio']"
                  />
                </div>

                <div class="col-12 col-sm-4">
                  <q-input
                    v-model.number="form.renewal_cost"
                    label="Costo de Renovación ($) *"
                    type="number"
                    step="0.01"
                    min="0"
                    outlined
                    dense
                    :rules="[val => (val !== null && val !== '' && val >= 0) || 'Campo obligatorio']"
                  />
                </div>

                <div class="col-12 col-sm-4 flex items-center">
                  <q-toggle
                    v-model="form.auto_renewal"
                    :true-value="1"
                    :false-value="0"
                    label="Renovación automática"
                    color="primary"
                  />
                </div>

                <div class="col-12">
                  <q-input
                    v-model="form.renewal_manager"
                    label="Responsable de Renovación"
                    outlined
                    dense
                    placeholder="Nombre del encargado o área"
                  />
                </div>

                <div class="col-12">
                  <q-input
                    v-model="form.notes"
                    label="Notas y Observaciones"
                    outlined
                    dense
                    type="textarea"
                    rows="2"
                  />
                </div>
              </div>
            </q-tab-panel>

          </q-tab-panels>
        </q-card-section>

        <!-- Botones de Acción del Modal -->
        <q-card-actions align="right" class="q-pa-md bg-grey-1 border-top">
          <q-btn flat label="Cancelar" color="grey-7" v-close-popup no-caps />
          <q-btn
            type="submit"
            color="primary"
            :label="isEditing ? 'Guardar Cambios' : 'Registrar Licencia'"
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
import { ref, reactive, watch, computed, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { api } from '@/boot/axios'

const props = defineProps({
  modelValue: { type: Boolean, required: true },
  license: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const $q = useQuasar()
const saving = ref(false)
const tab = ref('general')

const customerOptions = ref([])
const assetOptions = ref([])
const productOptions = ref([])
const serviceOrderOptions = ref([])

const statusOptions = [
  { label: 'Pendiente', value: 'pending' },
  { label: 'Activa', value: 'active' },
  { label: 'Vencida', value: 'expired' },
  { label: 'Suspendida', value: 'suspended' },
  { label: 'Cancelada', value: 'cancelled' },
]

const isOpen = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
})

const isEditing = computed(() => Boolean(props.license && props.license.id))

// Al activar la licencia, activación y expiración pasan a ser obligatorias
const isActivationRequired = computed(() => form.status === 'active')

// Si hay cliente seleccionado, filtra sus activos; si no, muestra todos los disponibles
const filteredAssetOptions = computed(() => {
  if (!form.customer_id) return assetOptions.value
  return assetOptions.value.filter(opt => !opt.customerId || opt.customerId === form.customer_id)
})

const defaultForm = {
  customer_id: null,
  customer_asset_id: null,
  product_id: null,
  service_order_id: null,
  license_type: '',
  product_name: '',
  version: '',
  assigned_equipment: '',
  equipment_serial_number: '',
  registration_email: '',
  subscription_number: '',
  encrypted_license_key: '',
  license_key_last_five: '',
  management_portal_url: '',
  purchase_date: '',
  activation_date: '',
  expiration_date: '',
  notification_days: 14,
  auto_renewal: 0,
  renewal_manager: '',
  renewal_cost: 0,
  status: 'pending',
  notes: '',
}

const form = reactive({ ...defaultForm })

async function loadCustomers() {
  try {
    const res = await api.get('/customers')
    if (res.data?.success) {
      customerOptions.value = res.data.data.map(item => ({
        label: item.legal_name || item.trade_name || item.name || `Cliente #${item.id}`,
        value: item.id,
      }))
    }
  } catch (error) {
    console.error('Error al cargar clientes:', error)
  }
}

async function loadProducts() {
  try {
    const res = await api.get('/products')
    if (res.data?.success) {
      productOptions.value = res.data.data.map(item => ({
        label: item.name || item.code || `Producto #${item.id}`,
        value: item.id,
      }))
    }
  } catch (error) {
    console.error('Error al cargar productos:', error)
  }
}

async function loadCustomerAssets() {
  try {
    const res = await api.get('/customer-assets')
    if (res.data?.success) {
      assetOptions.value = res.data.data.map(item => ({
        label: item.name || item.serial_number || `Activo #${item.id}`,
        value: item.id,
        customerId: item.customer_id,
      }))
    }
  } catch (error) {
    console.error('Error al cargar activos de clientes:', error)
  }
}

async function loadServiceOrders() {
  try {
    const res = await api.get('/service-orders')
    if (res.data?.success) {
      serviceOrderOptions.value = res.data.data.map(item => ({
        label: item.folio || item.code || `Orden #${item.id}`,
        value: item.id,
      }))
    }
  } catch (error) {
    console.error('Error al cargar órdenes de servicio:', error)
  }
}

async function loadAllCatalogs() {
  await Promise.all([
    loadCustomers(),
    loadProducts(),
    loadCustomerAssets(),
    loadServiceOrders(),
  ])
}

watch(
  () => props.license,
  (newLicense) => {
    tab.value = 'general'
    if (newLicense && newLicense.id) {
      Object.assign(form, defaultForm, newLicense, {
        auto_renewal: newLicense.auto_renewal ? 1 : 0,
      })
    } else {
      Object.assign(form, defaultForm)
    }
  },
  { immediate: true }
)

watch(isOpen, (newVal) => {
  if (newVal) {
    loadAllCatalogs()
    if (!props.license || !props.license.id) {
      Object.assign(form, defaultForm)
    }
  }
})

async function onSubmit() {
  saving.value = true
  try {
    const payload = {
      ...form,
      auto_renewal: form.auto_renewal ? 1 : 0,
    }

    if (isEditing.value) {
      await api.put(`/licenses/${props.license.id}`, payload)
      $q.notify({ type: 'positive', message: 'Licencia actualizada correctamente.', position: 'top-right' })
    } else {
      await api.post('/licenses', payload)
      $q.notify({ type: 'positive', message: 'Licencia registrada correctamente.', position: 'top-right' })
    }
    emit('saved')
    isOpen.value = false
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.response?.data?.message || 'Error al guardar la licencia.',
      position: 'top-right',
    })
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadAllCatalogs()
})
</script>

<style scoped>
.border-radius-8 { border-radius: 8px; }
.border-radius-12 { border-radius: 12px; }
.border-bottom { border-bottom: 1px solid #e2e8f0; }
.border-top { border-top: 1px solid #e2e8f0; }
</style>