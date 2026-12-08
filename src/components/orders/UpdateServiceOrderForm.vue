<template>
  <q-dialog v-model="isOpen" persistent maximized transition-show="slide-up" transition-hide="slide-down">
    <q-card class="bg-white">
      <q-card-section class="row items-center justify-between q-py-sm">
        <div class="text-h6 text-weight-bold text-dark">
          Actualizar recepción y diagnóstico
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
          </div>

          <!-- Solo lectura -->
          <ServiceOrderSummary :order="currentOrder" class="q-mb-lg" />

          <q-form @submit="onSubmit" @validation-error="onValidationError">
            <!-- UPDATE: service_orders -->
            <div class="text-subtitle1 text-weight-bold q-mb-sm">Modificar Orden</div>
            <q-card bordered flat class="q-pa-md q-mb-lg bg-grey-1">
              <div class="row q-col-gutter-sm">
                <div class="col-12 col-sm-4">
                  <q-select
                    v-model="orderForm.technician_id"
                    :options="technicianFiltered"
                    emit-value
                    map-options
                    use-input
                    input-debounce="0"
                    outlined
                    dense
                    label="Técnico Asignado *"
                    :rules="[required]"
                    @filter="filterTechnicians"
                    @popup-hide="technicianFiltered = technicianOptions"
                  >
                    <template #no-option>
                      <q-item>
                        <q-item-section class="text-grey">Sin resultados</q-item-section>
                      </q-item>
                    </template>
                  </q-select>
                </div>
                <div class="col-12 col-sm-4">
                  <q-input
                    v-model="orderForm.service_type"
                    label="Tipo de Servicio *"
                    outlined
                    dense
                    maxlength="30"
                    :rules="[required]"
                  />
                </div>
                <div class="col-12 col-sm-4">
                  <q-input
                    v-model.number="orderForm.warranty_days"
                    type="number"
                    min="0"
                    label="Días de Garantía *"
                    outlined
                    dense
                    :rules="[required]"
                  />
                </div>

                <div class="col-12 col-sm-4">
                  <q-select
                    v-model="orderForm.priority"
                    :options="priorityOptions"
                    emit-value
                    map-options
                    outlined
                    dense
                    label="Prioridad *"
                    :rules="[required]"
                  />
                </div>
                <div class="col-12 col-sm-4">
                  <q-select
                    v-model="orderForm.status"
                    :options="statusOptions"
                    emit-value
                    map-options
                    outlined
                    dense
                    label="Estatus *"
                    :rules="[required]"
                  />
                </div>
                <div class="col-12 col-sm-4">
                  <q-input v-model="orderForm.promised_at" type="datetime-local" label="Fecha Promesa de Entrega" outlined dense stack-label />
                </div>

                <div class="col-12 col-sm-4">
                  <q-input
                    v-model.number="orderForm.subtotal"
                    type="number"
                    step="0.01"
                    min="0"
                    label="Subtotal ($) *"
                    outlined
                    dense
                    :rules="[required]"
                  />
                </div>
                <div class="col-12 col-sm-4">
                  <q-input
                    v-model.number="orderForm.tax_amount"
                    type="number"
                    step="0.01"
                    min="0"
                    label="Impuestos ($) *"
                    outlined
                    dense
                    :rules="[required]"
                  />
                </div>
                <div class="col-12 col-sm-4">
                  <q-input :model-value="total" type="number" step="0.01" label="Total ($) *" outlined dense readonly class="bg-grey-2" />
                </div>
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model.number="orderForm.amount_paid"
                    type="number"
                    step="0.01"
                    min="0"
                    label="Monto Pagado ($) *"
                    outlined
                    dense
                    :rules="[
                      required,
                      val => !Number.isNaN(Number(val)) || 'Ingresa un monto válido',
                      val => Number(val) <= total || 'El pago no puede exceder el total'
                    ]"
                  />
                </div>
                <div class="col-12 col-sm-6">
                  <q-input :model-value="balanceDue" type="number" step="0.01" label="Saldo Pendiente ($) *" outlined dense readonly class="bg-grey-2" />
                </div>
              </div>
            </q-card>

            <!-- Recepción y diagnóstico por equipo -->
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

              <!-- UPDATE: service_order_assets -->
              <div class="text-caption text-weight-bold text-grey-8 q-mb-xs">Recepción:</div>
              <div class="row q-col-gutter-sm q-mb-md">
                <div class="col-12 col-sm-6">
                  <q-input v-model="row.reported_problem" type="textarea" label="Problema Reportado" outlined dense rows="2" />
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
                <div class="col-12 col-sm-8">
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
                <div class="col-12 col-sm-4">
                  <q-input v-model="row.status" label="Estatus del Equipo *" outlined dense maxlength="30" :rules="[required]" />
                </div>
              </div>

              <!-- UPDATE: service_order_diagnostics -->
              <q-expansion-item
                v-model="row.diagnosticExpanded"
                icon="biotech"
                label="Diagnóstico Técnico"
                header-class="text-weight-bold text-primary"
                class="bg-white rounded-borders"
                style="border: 1px solid #e2e8f0;"
              >
                <div class="row q-col-gutter-sm q-pa-md">
                  <div class="col-12">
                    <q-input
                      v-model="row.diagnostic.diagnosis_text"
                      type="textarea"
                      label="Diagnóstico *"
                      outlined
                      dense
                      rows="3"
                      :rules="[requiredIfDiagnostic(row)]"
                    />
                  </div>

                  <div class="col-12 col-sm-4">
                    <q-select
                      v-model="row.diagnostic.result_code"
                      :options="diagnosticResultOptions"
                      emit-value
                      map-options
                      label="Resultado *"
                      outlined
                      dense
                      :rules="[requiredIfDiagnostic(row)]"
                    />
                  </div>
                  <div class="col-12 col-sm-4">
                    <q-select
                      v-model="row.diagnostic.severity"
                      :options="severityOptions"
                      emit-value
                      map-options
                      clearable
                      outlined
                      dense
                      label="Severidad"
                    />
                  </div>
                  <div class="col-12 col-sm-4">
                    <q-select
                      v-model="row.diagnostic.cause_type"
                      :options="diagnosticCauseTypeOptions"
                      emit-value
                      map-options
                      clearable
                      label="Tipo de Causa"
                      outlined
                      dense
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
                  <div class="col-12 col-sm-6">
                    <q-input v-model="row.diagnostic.diagnosed_at" type="datetime-local" label="Fecha del Diagnóstico" outlined dense stack-label />
                  </div>

                  <!-- INSERT: diagnostic_tests -->
                  <div class="col-12">
                    <q-separator class="q-mb-sm" />
                    <div class="row items-center justify-between q-mb-xs">
                      <div class="text-caption text-weight-bold text-grey-8">Pruebas Realizadas:</div>
                      <q-btn flat dense color="primary" icon="add" label="Agregar prueba" size="sm" @click="addTest(row)" />
                    </div>

                    <q-card v-for="(test, tIndex) in row.new_tests" :key="test.uid" flat bordered class="q-pa-sm q-mb-sm">
                      <div class="row q-col-gutter-sm items-start">
                        <div class="col-12 col-sm-6">
                          <q-input v-model="test.test_name" label="Prueba *" outlined dense maxlength="120" :rules="[required]" />
                        </div>
                        <div class="col-12 col-sm-6">
                          <q-input v-model="test.tool_used" label="Herramienta Utilizada" outlined dense maxlength="120" />
                        </div>
                        <div class="col-12 col-sm-6">
                          <q-input v-model="test.result" type="textarea" label="Resultado *" outlined dense rows="2" :rules="[required]" />
                        </div>
                        <div class="col-12 col-sm-6">
                          <q-input v-model="test.notes" type="textarea" label="Notas" outlined dense rows="2" />
                        </div>
                        <div class="col-12 col-sm-5">
                          <q-input v-model="test.status" label="Estatus" outlined dense maxlength="20" />
                        </div>
                        <div class="col-12 col-sm-6">
                          <q-input v-model="test.performed_at" type="datetime-local" label="Fecha de la Prueba" outlined dense stack-label />
                        </div>
                        <div class="col-12 col-sm-1 flex flex-center">
                          <q-btn flat round dense color="negative" icon="delete" @click="removeTest(row, tIndex)" />
                        </div>
                      </div>
                    </q-card>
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
              class="q-mb-lg"
              @update:model-value="addRow"
            />

            <div class="row justify-end">
              <q-btn
                v-if="!isLocked"
                type="submit"
                color="primary"
                label="Actualizar Recepción y Diagnóstico"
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
import { ref, reactive, computed, watch } from 'vue'
import { useQuasar } from 'quasar'
import { api } from '@/boot/axios'
import {
  diagnosticCauseTypeOptions,
  diagnosticResultOptions,
  diagnosticSeverityOptions,
  serviceOrderPriorityOptions,
  serviceOrderStatusOptions,
} from '@/constants/options'
import ServiceOrderSummary from '@/layouts/ServiceOrderSummary.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  order: { type: Object, required: true },
})
const emit = defineEmits(['update:modelValue', 'saved'])

const $q = useQuasar()

const isOpen = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const loading = ref(true)
const saving = ref(false)
const currentOrder = ref(null)
const isLocked = computed(() => currentOrder.value?.status === 'delivered')
const rows = ref([])
const technicianOptions = ref([])
const technicianFiltered = ref([])
const clientAssetOptions = ref([])
const assetToAdd = ref(null)

const priorityOptions = serviceOrderPriorityOptions
const statusOptions = serviceOrderStatusOptions
const severityOptions = diagnosticSeverityOptions
const VALID_SEVERITIES = diagnosticSeverityOptions.map(({ value }) => value)

// ---- Helpers ----
let uidCounter = 0
const round2 = (n) => Number(n.toFixed(2))
const toInputDate = (v) => (v ? String(v).replace(' ', 'T').slice(0, 16) : '')
const assetLabel = (a) => (a ? `${a.name} (Serie: ${a.serial_number || 'No disponible'})` : 'Equipo')
const normalizeSeverity = (val) => {
  if (!val || typeof val !== 'string') return null
  const normalized = val.trim().toLowerCase()
  return VALID_SEVERITIES.includes(normalized) ? normalized : null
}

const required = (val) => (val !== null && val !== undefined && String(val).trim() !== '') || 'Campo requerido'

// ---- service_orders ----
const orderForm = reactive({
  technician_id: null,
  service_type: '',
  priority: 'normal',
  status: 'received',
  promised_at: '',
  subtotal: 0,
  tax_amount: 0,
  amount_paid: 0,
  warranty_days: 0,
})

const total = computed(() => round2((Number(orderForm.subtotal) || 0) + (Number(orderForm.tax_amount) || 0)))
const balanceDue = computed(() => round2(total.value - (Number(orderForm.amount_paid) || 0)))

const fillOrderForm = (o) => Object.assign(orderForm, {
  technician_id: o.technician_id,
  service_type: o.service_type,
  priority: o.priority,
  status: o.status,
  promised_at: toInputDate(o.promised_at),
  subtotal: Number(o.subtotal) || 0,
  tax_amount: Number(o.tax_amount) || 0,
  amount_paid: Number(o.amount_paid) || 0,
  warranty_days: o.warranty_days ?? 0,
})

function filterTechnicians(val, update) {
  update(() => {
    const needle = val.toLowerCase()
    technicianFiltered.value = technicianOptions.value.filter(t => t.label.toLowerCase().includes(needle))
  })
}

// ---- service_order_diagnostics y diagnostic_tests ----
const blankDiagnostic = () => ({
  diagnosis_text: '',
  result_code: '',
  severity: null,
  cause_type: '',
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

const diagnosticActive = (row) => hasDiagnostic(row.diagnostic) || row.new_tests.length > 0
const requiredIfDiagnostic = (row) => (val) => !diagnosticActive(row) || required(val)

function onValidationError() {
  rows.value.forEach((row) => {
    if (diagnosticActive(row)) row.diagnosticExpanded = true
  })
  $q.notify({
    type: 'negative',
    message: 'Completa los campos obligatorios marcados antes de actualizar.',
    position: 'top-right',
  })
  requestAnimationFrame(() => {
    const firstError = document.querySelector('.q-field--error')
    firstError?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
}

const addTest = (row) => {
  row.diagnosticExpanded = true
  row.new_tests.push({
    uid: ++uidCounter,
    test_name: '',
    tool_used: '',
    result: '',
    status: '',
    notes: '',
    performed_at: '',
  })
}
const removeTest = (row, index) => row.new_tests.splice(index, 1)

// ---- service_order_assets ----
function toRow(a) {
  const d = a.diagnostic
  return {
    id: a.id,
    customer_asset_id: a.customer_asset_id,
    label: assetLabel(a.customer_asset),
    status: a.status ?? 'received',
    reported_problem: a.reported_problem ?? '',
    requested_service: a.requested_service ?? '',
    physical_condition: a.physical_condition ?? '',
    reception_notes: a.reception_notes ?? '',
    accessories: a.accessories ?? [],
    diagnosticExpanded: hasDiagnostic(d ?? {}) || Boolean(d?.tests?.length),
    diagnostic: d
      ? {
          diagnosis_text: d.diagnosis_text ?? '',
          result_code: d.result_code ?? '',
          severity: normalizeSeverity(d.severity),
          cause_type: d.cause_type ?? '',
          cause_text: d.cause_text ?? '',
          affected_components: d.affected_components ?? [],
          recommended_solution: d.recommended_solution ?? '',
          risks_notes: d.risks_notes ?? '',
          diagnosed_at: toInputDate(d.diagnosed_at),
        }
      : blankDiagnostic(),
    new_tests: Array.isArray(d?.tests)
      ? d.tests.map(test => ({
          uid: ++uidCounter,
          test_name: test.test_name ?? '',
          tool_used: test.tool_used ?? '',
          result: test.result ?? '',
          status: test.status ?? '',
          notes: test.notes ?? '',
          performed_at: toInputDate(test.performed_at),
        }))
      : [],
  }
}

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
    status: 'received',
    reported_problem: '',
    requested_service: '',
    physical_condition: '',
    reception_notes: '',
    accessories: [],
    diagnosticExpanded: false,
    diagnostic: blankDiagnostic(),
    new_tests: [],
  })
  assetToAdd.value = null
}

const removeRow = (index) => rows.value.splice(index, 1)

function applyOrder(order) {
  currentOrder.value = order
  fillOrderForm(order)
  rows.value = (order.assets ?? []).map(toRow)
}

async function loadOrder() {
  if (!props.order?.id) return
  loading.value = true
  try {
    const { data } = await api.get(`/service-orders/${props.order.id}/update`)
    applyOrder(data.data)
    await loadClientAssets(data.data.customer_id)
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
  if (technicianOptions.value.length) return
  const res = await api.get('/users?perPage=100').catch(() => null)
  const list = res?.data?.data || res?.data || []
  technicianOptions.value = list.map(u => ({ label: u.name, value: u.id }))
  technicianFiltered.value = technicianOptions.value
}

// ---- Envío ----
function buildPayload() {
  return {
    order: { ...orderForm, total: total.value, balance_due: balanceDue.value },
    assets: rows.value.map(r => ({
      id: r.id,
      customer_asset_id: r.customer_asset_id,
      status: r.status,
      reported_problem: r.reported_problem,
      requested_service: r.requested_service,
      physical_condition: r.physical_condition,
      reception_notes: r.reception_notes,
      accessories: r.accessories,
      diagnostic: diagnosticActive(r) ? r.diagnostic : null,
      tests: r.new_tests.map(({ test_name, tool_used, result, status, notes, performed_at }) => (
        { test_name, tool_used, result, status, notes, performed_at }
      )),
    })),
  }
}

function confirmDelivered() {
  return new Promise((resolve) => {
    $q.dialog({
      title: 'Confirmar entrega',
      message: 'Una vez entregada, la orden ya no podrá modificarse. ¿Deseas continuar?',
      persistent: true,
      cancel: { label: 'Cancelar', flat: true, noCaps: true },
      ok: { label: 'Sí, marcar como entregada', color: 'primary', noCaps: true },
    })
      .onOk(() => resolve(true))
      .onCancel(() => resolve(false))
      .onDismiss(() => resolve(false))
  })
}

async function onSubmit() {
  if (!currentOrder.value?.id) {
    $q.notify({
      type: 'negative',
      message: 'No se pudo identificar la orden que se va a actualizar.',
      position: 'top-right',
    })
    return
  }
if (orderForm.status === 'delivered' && currentOrder.value?.status !== 'delivered') {
    if (!(await confirmDelivered())) return
  }

  saving.value = true
  try {
    const { data } = await api.post(`/service-orders/${currentOrder.value.id}/update`, buildPayload())
    applyOrder(data.data)
    $q.notify({ type: 'positive', message: 'Recepción y diagnóstico guardados correctamente.', position: 'top-right' })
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

watch(
  () => [props.modelValue, props.order?.id],
  ([isVisible, orderId]) => {
    if (!isVisible || !orderId) return
    loadTechnicians()
    loadOrder()
  },
  { immediate: true },
)
</script>

<style scoped>
.border-radius-8 { border-radius: 8px; }
</style>