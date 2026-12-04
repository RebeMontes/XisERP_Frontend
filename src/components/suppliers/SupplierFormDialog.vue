<template>
  <q-dialog v-model="isOpen" persistent transition-show="scale" transition-hide="scale">
    <q-card style="width: 850px; max-width: 95vw;" class="border-radius-12 bg-white">
      <!-- Encabezado del Modal -->
      <q-card-section class="row items-center justify-between q-pb-sm border-bottom">
        <div class="text-h6 text-weight-bold text-dark row items-center">
          <q-icon name="local_shipping" color="primary" class="q-mr-xs" size="24px" />
          {{ isEditing ? 'Editar Proveedor' : 'Nuevo Proveedor' }}
        </div>
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>

      <!-- Formulario con Pestañas -->
      <q-form ref="formRef" @submit.prevent="onSubmit">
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
            <q-tab name="general" icon="badge" label="Datos Fiscales y Comerciales" />
            <q-tab name="contact" icon="contacts" label="Contacto" />
            <q-tab name="conditions" icon="payments" label="Condiciones y Notas" />
          </q-tabs>

          <q-separator />

          <q-tab-panels v-model="tab" animated class="q-pt-md">
            <!-- PESTAÑA 1: DATOS FISCALES Y COMERCIALES -->
            <q-tab-panel name="general" class="q-pa-none">
              <div class="row q-col-gutter-md">
                <div class="col-12">
                  <q-input
                    v-model="form.legal_name"
                    label="Razón Social *"
                    outlined
                    dense
                    maxlength="200"
                    placeholder="Ej. Distribuidora del Norte S.A. de C.V."
                    :rules="[val => !!(val && val.trim()) || 'La razón social es obligatoria']"
                  />
                </div>
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.trade_name"
                    label="Nombre Comercial"
                    outlined
                    dense
                    maxlength="150"
                    placeholder="Ej. Refaccionaria Norte"
                  />
                </div>
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.tax_id"
                    :label="form.requires_tax_invoice ? 'RFC / Identificación fiscal *' : 'RFC / Identificación fiscal'"
                    outlined
                    dense
                    maxlength="13"
                    placeholder="Ej. XAXX010101000"
                    @update:model-value="val => (form.taxid = val ? val.toUpperCase() : '')"
                    :rules="taxIdRules"
                  />
                </div>
                <div class="col-12">
                  <q-checkbox
                    v-model="form.requires_tax_invoice"
                    label="Aplica compra fiscal (requiere RFC / identificación fiscal)"
                    color="primary"
                  />
                </div>
              </div>
            </q-tab-panel>

            <!-- PESTAÑA 2: CONTACTO -->
            <q-tab-panel name="contact" class="q-pa-none">
              <div class="row q-col-gutter-md">
                <div class="col-12">
                  <q-input
                    v-model="form.contact_name"
                    label="Nombre del Contacto"
                    outlined
                    dense
                    maxlength="150"
                    placeholder="Ej. Juan Pérez"
                  />
                </div>
                <div class="col-12 col-sm-4">
                  <q-input
                    v-model="form.phone"
                    label="Teléfono"
                    outlined
                    dense
                    maxlength="20"
                    placeholder="Ej. 8681234567"
                  >
                    <template #prepend>
                      <q-icon name="phone" size="18px" color="grey-7" />
                    </template>
                  </q-input>
                </div>
                <div class="col-12 col-sm-4">
                  <q-input
                    v-model="form.whatsapp"
                    label="WhatsApp"
                    outlined
                    dense
                    maxlength="20"
                    placeholder="Ej. 8681234567"
                  >
                    <template #prepend>
                      <q-icon name="chat" size="18px" color="grey-7" />
                    </template>
                  </q-input>
                </div>
                <div class="col-12 col-sm-4">
                  <q-input
                    v-model="form.email"
                    label="Correo Electrónico"
                    type="email"
                    outlined
                    dense
                    maxlength="254"
                    placeholder="Ej. ventas@proveedor.com"
                    :rules="emailRules"
                  >
                    <template #prepend>
                      <q-icon name="email" size="18px" color="grey-7" />
                    </template>
                  </q-input>
                </div>
                <div class="col-12">
                  <div class="text-caption text-grey-7">
                    Se requiere capturar al menos un medio de contacto (teléfono, WhatsApp o correo electrónico).
                  </div>
                </div>
              </div>
            </q-tab-panel>

            <!-- PESTAÑA 3: CONDICIONES Y NOTAS -->
            <q-tab-panel name="conditions" class="q-pa-none">
              <div class="row q-col-gutter-md">
                <div class="col-12">
                  <q-input
                    v-model="form.payment_terms"
                    label="Condiciones de Pago"
                    outlined
                    dense
                    maxlength="100"
                    placeholder="Ej. Contado, 15 días, 30 días crédito"
                  />
                </div>
                <div class="col-12">
                  <q-input
                    v-model="form.address"
                    label="Dirección"
                    outlined
                    dense
                    type="textarea"
                    rows="2"
                  />
                </div>
                <div class="col-12">
                  <q-input
                    v-model="form.notes"
                    label="Notas"
                    outlined
                    dense
                    type="textarea"
                    rows="2"
                  />
                </div>
                <div class="col-12 flex items-center">
                  <q-toggle
                    v-model="form.is_active"
                    :true-value="1"
                    :false-value="0"
                    label="Proveedor activo"
                    color="primary"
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
            :label="isEditing ? 'Guardar Cambios' : 'Registrar Proveedor'"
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
import { useQuasar } from 'quasar'
import { api } from '@/boot/axios'

const props = defineProps({
  modelValue: { type: Boolean, required: true },
  supplier: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'saved'])

const $q = useQuasar()
const formRef = ref(null)
const saving = ref(false)
const tab = ref('general')

const isOpen = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
})

const isEditing = computed(() => Boolean(props.supplier && props.supplier.id))

const defaultForm = {
  legal_name: '',
  trade_name: '',
  taxid: '',
  requires_tax_invoice: false,
  contact_name: '',
  phone: '',
  whatsapp: '',
  email: '',
  payment_terms: '',
  address: '',
  notes: '',
  is_active: 1,
}

const form = reactive({ ...defaultForm })

const taxIdRules = [
  (val) => {
    const trimmed = val ? String(val).trim() : ''
    if (form.requires_tax_invoice && !trimmed) {
      return 'El RFC o la identificación fiscal es obligatorio para compras fiscales'
    }
    if (trimmed && (trimmed.length < 12 || trimmed.length > 13)) {
      return 'El RFC o la identificación fiscal debe tener entre 12 y 13 caracteres'
    }
    return true
  },
]

const emailRules = [
  (val) => {
    const trimmed = val ? String(val).trim() : ''
    if (!trimmed) return true
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) || 'Ingresa un correo electrónico válido'
  },
]

watch(
  () => props.supplier,
  (newSup) => {
    tab.value = 'general'
    if (newSup && newSup.id) {
      Object.assign(form, defaultForm, newSup, {
        requires_tax_invoice: Boolean(newSup.tax_id),
        is_active: newSup.is_active !== undefined ? Number(Boolean(newSup.is_active)) : 1,
      })
    } else {
      Object.assign(form, defaultForm)
    }
    formRef.value?.resetValidation()
  },
  { immediate: true }
)

watch(isOpen, (newVal) => {
  if (newVal) {
    tab.value = 'general'
    if (!props.supplier || !props.supplier.id) {
      Object.assign(form, defaultForm)
    }
  }
})

function cleanNullable(value) {
  if (value === null || value === undefined) return null
  const trimmed = String(value).trim()
  return trimmed === '' ? null : trimmed
}

async function onSubmit() {
  const valid = await formRef.value?.validate()
  if (!valid) return

  const hasContact = [form.phone, form.whatsapp, form.email].some(
    (field) => field && String(field).trim() !== ''
  )

  if (!hasContact) {
    $q.notify({
      type: 'warning',
      message: 'Debes capturar al menos un medio de contacto (teléfono, WhatsApp o correo).',
      position: 'top-right',
    })
    return
  }

  saving.value = true
  try {
    const payload = {
      legal_name: form.legal_name.trim(),
      trade_name: cleanNullable(form.trade_name),
      taxid: cleanNullable(form.taxid),
      contact_name: cleanNullable(form.contact_name),
      phone: cleanNullable(form.phone),
      whatsapp: cleanNullable(form.whatsapp),
      email: cleanNullable(form.email),
      payment_terms: cleanNullable(form.payment_terms),
      address: cleanNullable(form.address),
      notes: cleanNullable(form.notes),
      is_active: Number(Boolean(form.is_active)),
    }

    if (isEditing.value) {
      await api.put(`/suppliers/${props.supplier.id}`, payload)
      $q.notify({ type: 'positive', message: 'Proveedor actualizado correctamente.', position: 'top-right' })
    } else {
      await api.post('/suppliers', payload)
      $q.notify({ type: 'positive', message: 'Proveedor registrado correctamente.', position: 'top-right' })
    }
    emit('saved')
    isOpen.value = false
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: error.response?.data?.message || 'Error al guardar el proveedor.',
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