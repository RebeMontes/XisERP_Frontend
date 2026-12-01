<template>
  <q-dialog v-model="isOpen" persistent transition-show="scale" transition-hide="scale">
    <q-card style="width: 850px; max-width: 95vw;" class="border-radius-12 bg-white">
      <!-- Encabezado del Modal -->
      <q-card-section class="row items-center justify-between q-pb-sm border-bottom">
        <div class="text-h6 text-weight-bold text-dark row items-center">
          <q-icon name="devices" color="primary" class="q-mr-xs" size="24px" />
          {{ isEditing ? 'Editar Activo de Cliente' : 'Nuevo Activo de Cliente' }}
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
            <q-tab name="general" icon="assignment_ind" label="General y Propietario" />
            <q-tab name="identification" icon="qr_code" label="Clasificación y Serie" />
            <q-tab name="dates" icon="event_note" label="Fechas y Ubicación" />
          </q-tabs>

          <q-separator />

          <q-tab-panels v-model="tab" animated class="q-pt-md">
            
            <!-- PESTAÑA 1: GENERAL Y PROPIETARIO -->
            <q-tab-panel name="general" class="q-pa-none">
              <div class="row q-col-gutter-md">
                <!-- CLIENTE PROPIETARIO (OBLIGATORIO) -->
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
                    label="Cliente Propietario *"
                    :rules="[val => !!val || 'Selecciona el cliente dueño del equipo']"
                  />
                </div>

                <!-- NOMBRE DEL ACTIVO (OBLIGATORIO) -->
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.name"
                    label="Nombre del Equipo / Activo *"
                    outlined
                    dense
                    placeholder="Ej. Laptop Dell Recepción"
                    :rules="[val => !!val || 'El nombre del equipo es obligatorio']"
                  />
                </div>

                <!-- TIPO DE ACTIVO (OBLIGATORIO) -->
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.asset_type"
                    label="Tipo de Activo *"
                    outlined
                    dense
                    placeholder="Ej. Equipo de Cómputo, Impresora, Vehículo"
                    :rules="[val => !!val || 'El tipo de activo es obligatorio']"
                  />
                </div>

                <!-- ESTADO (OBLIGATORIO, DEFAULT 'active') -->
                <div class="col-12 col-sm-6">
                  <q-select
                    v-model="form.status"
                    :options="statusOptions"
                    emit-value
                    map-options
                    outlined
                    dense
                    label="Estado del Activo *"
                  />
                </div>

                <!-- PRODUCTO DEL CATÁLOGO (OPCIONAL / NULLABLE) -->
                <div class="col-12">
                  <q-select
                    v-model="form.product_id"
                    :options="productOptions"
                    option-label="label"
                    option-value="value"
                    emit-value
                    map-options
                    outlined
                    dense
                    clearable
                    label="Vincular a Producto de Inventario (Opcional)"
                    hint="Déjalo vacío si es un equipo externo no registrado en catálogo"
                  />
                </div>
              </div>
            </q-tab-panel>

            <!-- PESTAÑA 2: CLASIFICACIÓN Y SERIE -->
            <q-tab-panel name="identification" class="q-pa-none">
              <div class="row q-col-gutter-md">
                
                <!-- CATEGORÍA -->
                <div class="col-12 col-sm-6">
                  <div class="row q-gutter-x-sm items-center no-wrap">
                    <div class="col">
                      <q-select
                        v-model="form.category_id"
                        :options="categoryOptions"
                        option-label="label"
                        option-value="value"
                        emit-value
                        map-options
                        outlined
                        dense
                        clearable
                        label="Categoría"
                      />
                    </div>
                    <div class="col-auto">
                      <q-btn color="primary" icon="add" round dense unelevated @click="openQuickAdd('categories')" title="Nueva Categoría" />
                    </div>
                  </div>
                </div>

                <!-- SUBCATEGORÍA -->
                <div class="col-12 col-sm-6">
                  <div class="row q-gutter-x-sm items-center no-wrap">
                    <div class="col">
                      <q-select
                        v-model="form.subcategory_id"
                        :options="subcategoryOptions"
                        option-label="label"
                        option-value="value"
                        emit-value
                        map-options
                        outlined
                        dense
                        clearable
                        label="Subcategoría"
                      />
                    </div>
                    <div class="col-auto">
                      <q-btn color="primary" icon="add" round dense unelevated @click="openQuickAdd('subcategories')" title="Nueva Subcategoría" />
                    </div>
                  </div>
                </div>

                <!-- MARCA -->
                <div class="col-12 col-sm-6">
                  <div class="row q-gutter-x-sm items-center no-wrap">
                    <div class="col">
                      <q-select
                        v-model="form.brand_id"
                        :options="brandOptions"
                        option-label="label"
                        option-value="value"
                        emit-value
                        map-options
                        outlined
                        dense
                        clearable
                        label="Marca"
                      />
                    </div>
                    <div class="col-auto">
                      <q-btn color="primary" icon="add" round dense unelevated @click="openQuickAdd('brands')" title="Nueva Marca" />
                    </div>
                  </div>
                </div>

                <!-- MODELO -->
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.model"
                    label="Modelo"
                    outlined
                    dense
                    placeholder="Ej. Latitude 5420"
                  />
                </div>

                <!-- NÚMERO DE SERIE -->
                <div class="col-12 col-sm-4">
                  <q-input
                    v-model="form.serial_number"
                    label="Número de Serie (S/N)"
                    outlined
                    dense
                    placeholder="Ej. SN-987654321"
                  />
                </div>

                <!-- IMEI -->
                <div class="col-12 col-sm-4">
                  <q-input
                    v-model="form.imei"
                    label="IMEI"
                    outlined
                    dense
                    placeholder="Para celulares / tablets"
                  />
                </div>

                <!-- CÓDIGO INTERNO -->
                <div class="col-12 col-sm-4">
                  <q-input
                    v-model="form.internal_code"
                    label="Código Interno / Etiqueta"
                    outlined
                    dense
                    placeholder="Ej. ACT-0045"
                  />
                </div>

              </div>
            </q-tab-panel>

            <!-- PESTAÑA 3: FECHAS Y UBICACIÓN -->
            <q-tab-panel name="dates" class="q-pa-none">
              <div class="row q-col-gutter-md">
                <div class="col-12">
                  <q-input
                    v-model="form.location"
                    label="Ubicación Física del Equipo"
                    outlined
                    dense
                    placeholder="Ej. Sucursal Norte - Oficina de Contabilidad"
                  />
                </div>

                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.purchase_date"
                    label="Fecha de Compra"
                    type="date"
                    stack-label
                    outlined
                    dense
                  />
                </div>

                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.installation_date"
                    label="Fecha de Instalación"
                    type="date"
                    stack-label
                    outlined
                    dense
                  />
                </div>

                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.service_start_date"
                    label="Inicio de Póliza / Servicio"
                    type="date"
                    stack-label
                    outlined
                    dense
                  />
                </div>

                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.service_end_date"
                    label="Fin de Póliza / Garantía"
                    type="date"
                    stack-label
                    outlined
                    dense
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
                    placeholder="Detalles físicos, contraseñas de acceso, accesorios incluidos..."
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
            :label="isEditing ? 'Guardar Cambios' : 'Registrar Activo'"
            no-caps
            unelevated
            :loading="saving"
            class="q-px-md border-radius-8"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>

  <!-- Diálogo rápido para crear catálogos al vuelo -->
  <QuickAddDialog
    v-model="showQuickModal"
    :type="quickType"
    :categories-options="categoryOptions"
    @saved="handleQuickSaved"
  />
</template>

<script setup>
import { ref, reactive, watch, computed, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { api } from '@/boot/axios'
import QuickAddDialog from '@/components/concepts/QuickAddDialog.vue'

const showQuickModal = ref(false)
const quickType = ref('')

const props = defineProps({
  modelValue: { type: Boolean, required: true },
  asset: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const $q = useQuasar()
const saving = ref(false)
const tab = ref('general')

// Opciones para los selects
const customerOptions = ref([])
const productOptions = ref([])
const categoryOptions = ref([])
const subcategoryOptions = ref([])
const brandOptions = ref([])

const statusOptions = [
  { label: 'Activo', value: 'active' },
  { label: 'Inactivo / Fuera de servicio', value: 'inactive' },
  { label: 'En Mantenimiento', value: 'maintenance' },
  { label: 'Dado de Baja', value: 'retired' },
]

const isOpen = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
})

const isEditing = computed(() => Boolean(props.asset && props.asset.id))

const defaultForm = {
  customer_id: null,
  product_id: null,
  category_id: null,
  subcategory_id: null,
  asset_type: '',
  name: '',
  brand_id: null,
  model: '',
  serial_number: '',
  imei: '',
  internal_code: '',
  location: '',
  purchase_date: '',
  installation_date: '',
  service_start_date: '',
  service_end_date: '',
  status: 'active',
  notes: '',
}

const form = reactive({ ...defaultForm })

// Configuración para cargar catálogos auxiliares
const catalogConfigs = {
  customer: { title: 'Clientes', endpoint: '/customers', options: customerOptions, labelField: 'legal_name' },
  product: { title: 'Productos', endpoint: '/products', options: productOptions, labelField: 'name' },
  category: { title: 'Categorías', endpoint: '/categories', options: categoryOptions, labelField: 'name' },
  subcategory: { title: 'Subcategorías', endpoint: '/subcategories', options: subcategoryOptions, labelField: 'name' },
  brand: { title: 'Marcas', endpoint: '/brands', options: brandOptions, labelField: 'name' },
}

async function loadCatalogOptions(type) {
  const config = catalogConfigs[type]
  if (!config) return
  try {
    const res = await api.get(config.endpoint)
    if (res.data?.success) {
      config.options.value = res.data.data.map(item => ({
        label: item[config.labelField] || item.trade_name || item.name || `ID #${item.id}`,
        value: item.id
      }))
    }
  } catch (error) {
    console.error(`Error al cargar ${config.title}:`, error)
  }
}

async function loadAllCatalogs() {
  await Promise.all([
    loadCatalogOptions('customer'),
    loadCatalogOptions('product'),
    loadCatalogOptions('category'),
    loadCatalogOptions('subcategory'),
    loadCatalogOptions('brand'),
  ])
}

// Función para crear registros "al vuelo"
function openQuickAdd(type) {
  quickType.value = type
  showQuickModal.value = true
}

function handleQuickSaved({ type, item }) {
  if (type === 'category' || type === 'categories') {
    categoryOptions.value.push({ label: item.name, value: item.id })
    form.category_id = item.id
  } else if (type === 'subcategory' || type === 'subcategories') {
    subcategoryOptions.value.push({ label: item.name, value: item.id })
    form.subcategory_id = item.id
  } else if (type === 'brand' || type === 'brands') {
    brandOptions.value.push({ label: item.name, value: item.id })
    form.brand_id = item.id
  }
}

watch(
  () => props.asset,
  (newAsset) => {
    tab.value = 'general'
    if (newAsset && newAsset.id) {
      Object.assign(form, defaultForm, newAsset)
    } else {
      Object.assign(form, defaultForm)
    }
  },
  { immediate: true }
)

watch(isOpen, (newVal) => {
  if (newVal) {
    loadAllCatalogs()
    if (!props.asset || !props.asset.id) {
      Object.assign(form, defaultForm)
    }
  }
})

async function onSubmit() {
  saving.value = true
  try {
    if (isEditing.value) {
      await api.put(`/customer-assets/${props.asset.id}`, form)
      $q.notify({ type: 'positive', message: 'Activo actualizado correctamente.', position: 'top-right' })
    } else {
      await api.post('/customer-assets', form)
      $q.notify({ type: 'positive', message: 'Activo registrado correctamente.', position: 'top-right' })
    }
    emit('saved')
    isOpen.value = false
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.response?.data?.message || 'Error al guardar el activo.',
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