<template>
  <q-dialog v-model="isOpen" persistent maximized transition-show="slide-up" transition-hide="slide-down">
    <q-card class="bg-white">
      <q-card-section class="row items-center justify-between q-py-sm">
        <div class="text-h6 text-weight-bold text-dark">
          Recepción y diagnóstico
        </div>
        <q-btn icon="close" flat round dense @click="isOpen = false" />
      </q-card-section>
      <q-separator />

      <q-card-section class="scroll">
    <div v-if="loading" class="row justify-center q-pa-xl">
      <q-spinner color="primary" size="40px" />
    </div>

    <div v-else-if="currentOrder">
      <!-- Encabezado -->
      <div class="text-h6 text-weight-bold text-dark row items-center q-mb-md">
        <q-icon name="assignment" color="primary" class="q-mr-xs" size="24px" />
        Orden de Servicio {{ currentOrder.order_number }}
        <q-space />
        <q-btn
          flat
          no-caps
          label="PDF"
          icon="picture_as_pdf"
          :loading="pdfLoading"
          @click="downloadOrderPdf(currentOrder)"
        />
      </div>

      <!-- Solo lectura -->
      <service-order-summary :order="currentOrder" class="q-mb-lg" />

      <!-- Recepción y diagnóstico por equipo -->
      <q-form @submit="onSubmit">
        <div class="text-subtitle1 text-weight-bold q-mb-sm">Recepción y Diagnóstico de Equipos</div>

        <q-card
          v-for="(row, index) in rows"
          :key="row.id ?? `new-${row.customer_asset_id}`"
          bordered
          flat
          class="q-pa-md q-mb-md bg-grey-1"
        >
          <div class="row items-center justify-between q-mb-sm">
            <div class="text-weight-bold text-primary">Equipo #{{ index + 1 }} · {{ row.label }}</div>
            <q-btn v-if="!row.id" flat round dense color="negative" icon="delete" @click="removeRow(index)" />
          </div>

          <!-- Recepción (service_order_assets) -->
          <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">Recepción:</div>
          <div class="row q-col-gutter-sm q-mb-md">
            <div class="col-12 col-sm-6">
              <q-input
                v-model="row.received_at"
                type="datetime-local"
                label="Fecha de Recepción *"
                outlined
                dense
                stack-label
                :rules="[val => !!val || 'La fecha de recepción es obligatoria']"
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-select
                v-model="row.status"
                :options="assetStatusOptions"
                emit-value
                map-options
                outlined
                dense
                label="Estatus del Equipo *"
                :rules="[val => !!val || 'Selecciona el estatus']"
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-input
                v-model="row.reported_problem"
                type="textarea"
                label="Problema Reportado *"
                outlined
                dense
                rows="2"
                :rules="[val => !!val || 'Describe el problema reportado']"
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-input v-model="row.requested_service" type="textarea" label="Servicio Solicitado" outlined dense rows="2" />
            </div>
            <div class="col-12 col-sm-6">
              <q-input v-model="row.physical_condition" type="textarea" label="Condición Física (Rayones, golpes, etc.)" outlined dense rows="2" />
            </div>
            <div class="col-12 col-sm-6">
              <q-input v-model="row.reception_notes" type="textarea" label="Notas de Recepción" outlined dense rows="2" />
            </div>
            <div class="col-12">
              <q-select
                v-model="row.accessories"
                multiple
                use-chips
                use-input
                new-value-mode="add-unique"
                hide-dropdown-icon
                outlined
                dense
                label="Accesorios"
                hint="Escribe y presiona Enter para agregar (Ej. Cargador, Funda)"
              />
            </div>
          </div>

          <!-- Diagnóstico (service_order_diagnostics): opcional, un diagnóstico por equipo -->
          <q-expansion-item
            icon="biotech"
            label="Diagnóstico Técnico"
            header-class="text-weight-bold text-primary"
            class="bg-white rounded-borders"
            style="border: 1px solid #e2e8f0;"
            :default-opened="hasDiagnostic(row.diagnostic)"
          >
            <div class="row q-col-gutter-sm q-pa-md">
              <div class="col-12 col-sm-6">
                <q-select
                  v-model="row.diagnostic.technician_id"
                  :options="technicianOptions"
                  emit-value
                  map-options
                  outlined
                  dense
                  label="Técnico que diagnostica"
                />
              </div>
              <div class="col-12 col-sm-6">
                <q-input v-model="row.diagnostic.diagnosed_at" type="datetime-local" label="Fecha del Diagnóstico" outlined dense stack-label />
              </div>

              <div class="col-12 col-sm-4">
                <q-select
                  v-model="row.diagnostic.result_code"
                  :options="diagnosticResultOptions"
                  emit-value
                  map-options
                  clearable
                  outlined
                  dense
                  label="Resultado *"
                  :rules="[val => !hasDiagnostic(row.diagnostic) || !!val || 'Indica el resultado']"
                />
              </div>
              <div class="col-12 col-sm-4">
                <q-select v-model="row.diagnostic.severity" :options="severityOptions" emit-value map-options clearable outlined dense label="Severidad" />
              </div>
              <div class="col-12 col-sm-4">
                <q-select v-model="row.diagnostic.cause_type" :options="diagnosticCauseTypeOptions" emit-value map-options clearable outlined dense label="Tipo de Causa" />
              </div>

              <div class="col-12">
                <q-input
                  v-model="row.diagnostic.diagnosis_text"
                  type="textarea"
                  label="Diagnóstico *"
                  outlined
                  dense
                  rows="3"
                  :rules="[val => !hasDiagnostic(row.diagnostic) || !!val || 'Describe el diagnóstico']"
                />
              </div>
              <div class="col-12 col-sm-6">
                <q-input v-model="row.diagnostic.cause_text" type="textarea" label="Causa" outlined dense rows="2" />
              </div>
              <div class="col-12 col-sm-6">
                <q-select
                  v-model="row.diagnostic.affected_components"
                  multiple
                  use-chips
                  use-input
                  new-value-mode="add-unique"
                  hide-dropdown-icon
                  outlined
                  dense
                  label="Componentes Afectados"
                  hint="Escribe y presiona Enter para agregar"
                />
              </div>
              <div class="col-12 col-sm-6">
                <q-input v-model="row.diagnostic.recommended_solution" type="textarea" label="Solución Recomendada" outlined dense rows="2" />
              </div>
              <div class="col-12 col-sm-6">
                <q-input v-model="row.diagnostic.risks_notes" type="textarea" label="Riesgos / Observaciones" outlined dense rows="2" />
              </div>
            </div>
          </q-expansion-item>
        </q-card>

        <!-- Agregar otro equipo del cliente a la orden -->
        <q-select
          v-model="assetToAdd"
          :options="availableAssetOptions"
          emit-value
          map-options
          outlined
          dense
          label="Agregar otro equipo del cliente a la orden"
          :disable="!availableAssetOptions.length"
          :hint="!availableAssetOptions.length ? 'No hay más equipos registrados para este cliente' : ''"
          class="q-mb-md"
          @update:model-value="addRow"
        />

        <div class="row items-center justify-between q-mb-sm">
          <div class="text-subtitle1 text-weight-bold">Licencias</div>
          <q-btn outline dense no-caps color="primary" icon="autorenew" label="Renovar licencia" class="q-px-sm" @click="showRenew = true" />
        </div>

        <q-card v-if="currentOrder.licenses?.length || currentOrder.license_renewals?.length" bordered flat class="q-pa-md q-mb-lg bg-grey-1">
          <div v-if="currentOrder.licenses?.length" class="q-mb-md">
            <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">Licencias de la orden:</div>
            <div v-for="l in currentOrder.licenses" :key="l.id">
              {{ l.product_name }} · {{ licenseStatusLabel(l.status) }} · vence {{ fmtDate(l.expiration_date) }}
              <span v-if="l.license_key_last_five"> · Clave: ••••• {{ l.license_key_last_five }}</span>
            </div>
          </div>
          
          <div v-if="currentOrder.license_renewals?.length">
            <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">Renovaciones de esta orden:</div>
            <div v-for="r in currentOrder.license_renewals" :key="r.id">
              {{ r.license?.product_name }}: {{ fmtDate(r.previous_expiration_date) }} → {{ fmtDate(r.new_expiration_date) }}
              · ${{ Number(r.renewal_cost).toFixed(2) }}
            </div>
          </div>
        </q-card>

        <license-renew-form-dialog v-model="showRenew" :service-order="currentOrder" @saved="loadOrder" />

        <div class="row justify-end">
          <q-btn
            type="submit"
            color="primary"
            label="Guardar Recepción y Diagnóstico"
            no-caps
            unelevated
            :loading="saving"
            class="q-px-md border-radius-8"
          />
        </div>
      </q-form>
    </div>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useQuasar } from 'quasar'
import { api } from '@/boot/axios'
import { diagnosticCauseTypeOptions, diagnosticResultOptions, diagnosticSeverityOptions, serviceOrderAssetStatusOptions } from '@/constants/options'
import ServiceOrderSummary from '@/layouts/ServiceOrderSummary.vue'
import LicenseRenewFormDialog from '@/components/licenses/LicenseRenewFormDialog.vue'

const $q = useQuasar()

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  order: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const showRenew = ref(false)

const licenseStatusLabel = (s) =>
  ({ pending: 'Pendiente', active: 'Activa', expired: 'Vencida', suspended: 'Suspendida', cancelled: 'Cancelada' }[s] ?? s)
const fmtDate = (v) => (v ? String(v).slice(0, 10).split('-').reverse().join('/') : '—')

const isOpen = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const loading = ref(true)
const saving = ref(false)
const pdfLoading = ref(false)
const currentOrder = ref(null)
const rows = ref([])
const technicianOptions = ref([])
const clientAssetOptions = ref([])
const assetToAdd = ref(null)

// Catálogos fijos: ajusta los valores a los códigos que use tu sistema
const severityOptions = diagnosticSeverityOptions

// Estatus del equipo dentro de la orden: ajusta los valores a los que use tu sistema
const assetStatusOptions = serviceOrderAssetStatusOptions

// ---- Helpers de datos ----
const toInputDate = (v) => (v ? String(v).replace(' ', 'T').slice(0, 16) : '')
const assetLabel = (a) => (a ? `${a.name} (Serie: ${a.serial_number || 'No disponible'})` : 'Equipo')

const blankDiagnostic = () => ({
  technician_id: currentOrder.value?.technician_id ?? null,
  diagnosis_text: '',
  result_code: null,
  severity: null,
  cause_type: null,
  cause_text: '',
  affected_components: [],
  recommended_solution: '',
  risks_notes: '',
  diagnosed_at: '',
})

const hasDiagnostic = (d) =>
  Boolean(
    d.diagnosis_text || d.result_code || d.severity || d.cause_type || d.cause_text
    || d.recommended_solution || d.risks_notes || d.affected_components?.length
  )

// Fila existente (service_order_assets + su diagnóstico)
function toRow(a) {
  const d = a.diagnostic
  return {
    id: a.id,
    customer_asset_id: a.customer_asset_id,
    label: assetLabel(a.customer_asset),
    received_at: toInputDate(a.received_at),
    status: a.status ?? 'received',
    reported_problem: a.reported_problem ?? '',
    requested_service: a.requested_service ?? '',
    physical_condition: a.physical_condition ?? '',
    reception_notes: a.reception_notes ?? '',
    accessories: a.accessories ?? [],
    diagnostic: d
      ? {
          technician_id: d.technician_id,
          diagnosis_text: d.diagnosis_text ?? '',
          result_code: d.result_code ?? null,
          severity: d.severity ?? null,
          cause_type: d.cause_type ?? null,
          cause_text: d.cause_text ?? '',
          affected_components: d.affected_components ?? [],
          recommended_solution: d.recommended_solution ?? '',
          risks_notes: d.risks_notes ?? '',
          diagnosed_at: toInputDate(d.diagnosed_at),
        }
      : blankDiagnostic(),
  }
}

// ---- Carga ----
async function loadOrder(silent = false) {
  if (!silent) loading.value = true
  try {
    const res = await api.get(`/service-orders/${props.order.id}`)
    currentOrder.value = res.data.data
    rows.value = (currentOrder.value.assets ?? []).map(toRow)
    await loadClientAssets(currentOrder.value.customer_id)
  } catch {
    $q.notify({ type: 'negative', message: 'No se pudo cargar la orden de servicio.', position: 'top-right' })
  } finally {
    loading.value = false
  }
}

async function loadClientAssets(customerId) {
  clientAssetOptions.value = []
  if (!customerId) return
  try {
    const { data } = await api.get('/customer-assets', {
      params: { customer_id: customerId, perPage: -1 },
    })
    const list = Array.isArray(data) ? data : (data?.data ?? [])
    clientAssetOptions.value = list.map(a => ({ label: assetLabel(a), value: a.id }))
  } catch (e) {
    console.error('Error al cargar activos del cliente', e.response?.status, e.response?.data)
    $q.notify({ type: 'negative', message: 'No se pudieron cargar los equipos del cliente.', position: 'top-right' })
  }
}

async function loadTechnicians() {
  const res = await api.get('/users?perPage=100').catch(() => null)
  const list = res?.data?.data || res?.data || []
  technicianOptions.value = list.map(u => ({ label: u.name, value: u.id }))
}

// ---- Equipos de la orden ----
const availableAssetOptions = computed(() =>
  clientAssetOptions.value.filter(o => !rows.value.some(r => r.customer_asset_id === o.value))
)

function addRow(assetId) {
  const option = clientAssetOptions.value.find(o => o.value === assetId)
  if (!option) return
  rows.value.push({
    id: null,
    customer_asset_id: assetId,
    label: option.label,
    received_at: toInputDate(currentOrder.value.received_at),
    status: 'received',
    reported_problem: '',
    requested_service: '',
    physical_condition: '',
    reception_notes: '',
    accessories: [],
    diagnostic: blankDiagnostic(),
  })
  assetToAdd.value = null
}

const removeRow = (index) => rows.value.splice(index, 1)

async function downloadOrderPdf(order) {
  pdfLoading.value = true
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
    pdfLoading.value = false
  }
}

// ---- Envío ----
function buildPayload() {
  return {
    assets: rows.value.map(r => ({
      id: r.id,
      customer_asset_id: r.customer_asset_id,
      received_at: r.received_at,
      status: r.status,
      reported_problem: r.reported_problem,
      requested_service: r.requested_service,
      physical_condition: r.physical_condition,
      reception_notes: r.reception_notes,
      accessories: r.accessories,
      diagnostic: hasDiagnostic(r.diagnostic) ? r.diagnostic : null,
    })),
  }
}

async function onSubmit() {
  saving.value = true
  try {
    await api.post(`/service-orders/${currentOrder.value.id}/reception`, buildPayload())
    $q.notify({ type: 'positive', message: 'Recepción y diagnóstico guardados correctamente.', position: 'top-right' })
    await loadOrder(true)
    emit('saved')
  } catch (error) {
    const errors = error.response?.data?.errors
    $q.notify({
      type: 'negative',
      message: (errors && Object.values(errors)[0][0])
        || error.response?.data?.message
        || 'Error al guardar la recepción y el diagnóstico.',
      position: 'top-right',
    })
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  await loadTechnicians()
})

watch(
  () => [props.modelValue, props.order?.id],
  ([isVisible]) => {
    if (isVisible) loadOrder()
  },
  { immediate: true },
)
</script>

<style scoped>
.border-radius-8 { border-radius: 8px; }
</style>