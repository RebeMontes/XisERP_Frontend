<template>
  <q-card flat bordered class="border-radius-12 q-pa-md">
    <div class="row items-center justify-between q-mb-sm">
      <div class="text-subtitle1 text-weight-bold">Datos de la Orden</div>
      <div class="row q-gutter-x-sm">
        <q-chip dense color="blue-1" text-color="blue-9">{{ priorityLabel }}</q-chip>
        <q-chip dense color="primary" text-color="white">{{ statusLabel }}</q-chip>
      </div>
    </div>

    <q-separator class="q-mb-md" />

    <div class="row q-col-gutter-md">
      <div v-for="field in fields" :key="field.label" class="col-12 col-sm-6 col-md-4">
        <div class="text-caption text-grey-7">{{ field.label }}</div>
        <div class="text-body2 text-weight-medium">{{ field.value }}</div>
      </div>
    </div>
  </q-card>
</template>

<script setup>
import { computed } from 'vue'
import { date } from 'quasar'
import { serviceOrderPriorityOptions, serviceOrderStatusOptions } from '@/constants/options'

const props = defineProps({
  order: { type: Object, required: true },
})

const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })
const fmtDate = (v) => (v ? date.formatDate(v, 'DD/MM/YYYY HH:mm') : '—')
const fmtMoney = (v) => money.format(Number(v) || 0)

const priorityLabel = computed(() =>
  serviceOrderPriorityOptions.find(option => option.value === props.order.priority)?.label ?? props.order.priority
)
const statusLabel = computed(() =>
  serviceOrderStatusOptions.find(option => option.value === props.order.status)?.label ?? props.order.status
)

const fields = computed(() => {
  const o = props.order
  return [
    { label: 'Folio', value: o.order_number },
    { label: 'Cliente', value: o.customer?.legal_name || o.customer?.trade_name || '—' },
    { label: 'Técnico Asignado', value: o.technician?.name || 'Sin asignar' },
    { label: 'Tipo de Servicio', value: o.service_type },
    { label: 'Fecha de Recibido', value: fmtDate(o.received_at) },
    { label: 'Promesa de Entrega', value: fmtDate(o.promised_at) },
    { label: 'Días de Garantía', value: o.warranty_days },
    { label: 'Subtotal', value: fmtMoney(o.subtotal) },
    { label: 'Impuestos', value: fmtMoney(o.tax_amount) },
    { label: 'Total', value: fmtMoney(o.total) },
    { label: 'Monto Pagado', value: fmtMoney(o.amount_paid) },
    { label: 'Saldo Pendiente', value: fmtMoney(o.balance_due) },
  ]
})
</script>

<style scoped>
.border-radius-12 { border-radius: 12px; }
</style>