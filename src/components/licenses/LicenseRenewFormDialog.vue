<template>
  <q-dialog v-model="isOpen" persistent transition-show="scale" transition-hide="scale">
    <q-card style="width: 560px; max-width: 95vw;" class="bg-white">
      <q-card-section class="row items-center justify-between q-pb-sm">
        <div class="text-h6 text-weight-bold row items-center">
          <q-icon name="autorenew" color="primary" class="q-mr-xs" size="24px" />
          Renovar licencia
        </div>
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>
      <q-separator />

      <q-form @submit="onSubmit">
        <q-card-section>
          <div class="text-caption text-grey-7 q-mb-md">
            Orden {{ serviceOrder.order_number }}: la renovación quedará registrada en el historial de la licencia.
          </div>

          <div class="row q-col-gutter-sm">
            <div class="col-12">
              <q-select
                v-model="form.license_id"
                :options="licenseOptions"
                emit-value
                map-options
                outlined
                dense
                label="Licencia *"
                :loading="loadingLicenses"
                :disable="!licenseOptions.length"
                :hint="!loadingLicenses && !licenseOptions.length ? 'Este cliente no tiene licencias registradas' : ''"
                :rules="[required]"
              />
            </div>

            <div v-if="selectedLicense" class="col-12 text-caption text-grey-8">
              Vigencia actual: {{ formatDate(selectedLicense.expiration_date) }}
            </div>

            <div class="col-12 col-sm-6">
              <q-input
                v-model="form.new_expiration_date"
                type="date"
                label="Nueva vigencia *"
                outlined
                dense
                stack-label
                :rules="expirationRules"
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-input
                v-model="form.new_activation_date"
                type="date"
                label="Nueva fecha de activación"
                outlined
                dense
                stack-label
              />
            </div>

            <div class="col-12 col-sm-6">
              <q-input
                v-model.number="form.renewal_cost"
                type="number"
                step="0.01"
                min="0"
                label="Costo de renovación ($) *"
                outlined
                dense
                :rules="[required]"
              />
            </div>
            <div class="col-12 col-sm-6">
              <q-input
                v-model="form.new_license_key"
                type="password"
                autocomplete="new-password"
                label="Nueva clave"
                outlined
                dense
                hint="Opcional: solo si el proveedor entregó una clave nueva"
              />
            </div>

            <div class="col-12">
              <q-input v-model="form.notes" type="textarea" label="Notas" outlined dense rows="2" />
            </div>
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md bg-grey-1">
          <q-btn flat label="Cancelar" color="grey-7" v-close-popup no-caps />
          <q-btn
            type="submit"
            color="primary"
            label="Renovar"
            no-caps
            unelevated
            :loading="saving"
            :disable="!licenseOptions.length"
            class="q-px-md"
          />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useQuasar } from 'quasar'
import { api } from '@/boot/axios'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  serviceOrder: { type: Object, required: true },
})
const emit = defineEmits(['update:modelValue', 'saved'])

const $q = useQuasar()

const isOpen = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const saving = ref(false)
const loadingLicenses = ref(false)
const licenses = ref([])

const emptyForm = () => ({
  license_id: null,
  new_expiration_date: '',
  new_activation_date: '',
  renewal_cost: 0,
  new_license_key: '',
  notes: '',
})
const form = reactive(emptyForm())

// ---- Helpers ----
const required = (val) => (val !== null && val !== undefined && String(val).trim() !== '') || 'Campo requerido'
const dateOnly = (v) => (v ? String(v).slice(0, 10) : '')
const formatDate = (v) => (v ? dateOnly(v).split('-').reverse().join('/') : 'Sin vigencia')

const licenseOptions = computed(() =>
  licenses.value.map(l => ({
    label: `${l.product_name}${l.version ? ' ' + l.version : ''} · vence ${formatDate(l.expiration_date)}`,
    value: l.id,
  }))
)
const selectedLicense = computed(() => licenses.value.find(l => l.id === form.license_id) ?? null)

const expirationRules = [
  required,
  (val) =>
    !selectedLicense.value?.expiration_date
    || val > dateOnly(selectedLicense.value.expiration_date)
    || 'Debe ser posterior a la vigencia actual',
]

// ---- Carga: solo las licencias del cliente de la orden ----
async function loadLicenses() {
  licenses.value = []
  const customerId = props.serviceOrder?.customer_id
  if (!customerId) return
  loadingLicenses.value = true
  try {
    const { data } = await api.get('/licenses', { params: { customer_id: customerId, perPage: -1 } })
    licenses.value = Array.isArray(data) ? data : (data?.data ?? [])
  } catch (e) {
    console.error('Error al cargar licencias del cliente', e.response?.status, e.response?.data)
    $q.notify({ type: 'negative', message: 'No se pudieron cargar las licencias del cliente.', position: 'top-right' })
  } finally {
    loadingLicenses.value = false
  }
}

watch(isOpen, (open) => {
  if (!open) return
  Object.assign(form, emptyForm())
  loadLicenses()
}, { immediate: true })

// ---- Envío ----
async function onSubmit() {
  saving.value = true
  try {
    await api.post(`/licenses/${form.license_id}/renew`, {
      service_order_id: props.serviceOrder.id,
      new_expiration_date: form.new_expiration_date,
      new_activation_date: form.new_activation_date || null,
      renewal_cost: Number(form.renewal_cost) || 0,
      new_license_key: form.new_license_key || null,
      notes: form.notes || null,
    })
    $q.notify({ type: 'positive', message: 'Licencia renovada correctamente.', position: 'top-right' })
    emit('saved')
    isOpen.value = false
  } catch (error) {
    const errors = error.response?.data?.errors
    $q.notify({
      type: 'negative',
      message: (errors && Object.values(errors)[0][0])
        || error.response?.data?.message
        || 'Error al renovar la licencia.',
      position: 'top-right',
    })
  } finally {
    saving.value = false
  }
}
</script>