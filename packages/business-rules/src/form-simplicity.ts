import { operationNoteMode, operationNoteRequired } from './operation-notes';

export type SimpleFormField = {
  name: string;
  type?: string;
  required?: boolean;
  optional?: boolean;
  essential?: boolean;
  visibleWhen?: (values: Record<string, any>) => boolean;
  requiredWhen?: (values: Record<string, any>) => boolean;
  value?: unknown;
  preservedValue?: unknown;
};

/** Optional commentary is omitted; identifiers and actual business decisions are not extras. */
export function showFormField(action: string, field: SimpleFormField, values: Record<string, any> = {}) {
  if (field.type?.includes('hidden')) return true;
  if (field.visibleWhen) return field.visibleWhen(values);
  const note = operationNoteMode(action, field.name, values);
  if (note) return note === 'required';
  if (field.essential) return true;
  if (['serialIds', 'foundSerialIds', 'saleableSerialIds', 'creditNoteId'].includes(field.name) || /^serials\d+$/.test(field.name)) return true;
  if (action === 'cylinder.custody' && field.name === 'customerId') return true;
  if (action === 'delegation.request' && field.name === 'maximumValue') return String(values.key ?? '').trim() === 'delivery.capacity';
  const invoiceDecisions: Record<string, string[]> = {
    'invoice.correction.propose': ['orderId', 'bookingId', 'kind', 'amountKobo', 'reason'],
    'invoice.correction.decide': ['orderId', 'bookingId', 'noteId', 'approve', 'reason'],
    'invoice.excess.request': ['orderId', 'bookingId', 'acceptWalletCredit', 'reason'],
    'invoice.request.create': ['orderId', 'bookingId', 'channel', 'reason'],
    'invoice.request.revoke': ['orderId', 'bookingId', 'reason'],
  };
  if ((field.required === false || field.optional) && invoiceDecisions[action]) return invoiceDecisions[action].includes(field.name);
  if (field.type === 'checkbox') return true; // An explicit Yes/No, consent or configuration decision.
  const name = field.name.split('.').at(-1)!;
  if (['physicalCapacityKg', 'physicalCapacityGrams'].includes(name) && 'productTransport' in values) return values.productTransport === true;
  if (action === 'testimonial.transition' && name === 'reason') return !['PENDING_REVIEW', 'WITHDRAWN'].includes(values.status);
  if (action === 'booking.report' && name === 'recommendations') return values.outcome === 'recommendations';
  if (action.startsWith('testimonial.') && name === 'displayName') return values.nameStyle === 'custom';
  if (action === 'booking.create' && ['brand', 'burners', 'notes'].includes(name)) return false;
  if (action === 'address.save' && ['building', 'landmark', 'directions'].includes(name)) return false;
  if (action === 'address.save' && name === 'recipient') return true;
  if (name === 'channel') return true; // Choosing whether and where to send is a privacy decision.
  if (name === 'branchId') return true;
  if (field.name === 'config.coverage') return true;
  if (action === 'support.update' && name === 'assigneeId') return true;
  if (action === 'booking.quote' && name === 'validUntil') return true;
  if (action === 'setting.propose' && ['effectiveAt', 'rollbackOf'].includes(name)) return true;
  if (action === 'rewards.retry' && ['orderId', 'bookingId'].includes(name)) return true;
  if (action === 'crm.followup.create' && ['ownerId', 'dueAt'].includes(name)) return true;
  if (['inventory.', 'purchase.', 'transfer.'].some(p => action.startsWith(p))) {
    if (name === 'category' && action === 'inventory.stocktake.create') return true;
    if (name === 'productId') {
      const prefix = field.name.slice(0, -name.length);
      return !(values[prefix + 'gas'] ?? values.gas);
    }
    if (['quantity', 'damaged', 'unitCostKobo'].includes(name)) return !action.endsWith('.cancel');
    if (name === 'holdId' && action === 'inventory.release') return true;
  }
  if (/^(invoice\.|approval\.|bulk\.load\.)/.test(action)) return true;
  if (action === 'staff.invite' && name === 'access') return true;
  if (action === 'bulk.meter.recalibrate' && name.startsWith('calibration')) return true;
  if (['version', 'revision', 'expectedRole'].includes(name) && field.value !== undefined) return true;
  if (['slotId', 'preferredStart'].includes(name) && action === 'booking.reschedule') return true;
  if (name === 'refundScope' && action === 'booking.refund.request') return true;
  if (name === 'price' && 'pricingModel' in values) return true;
  // Read filters select existing records; they are not optional record-entry data.
  if (/^(testimonials\.manage|credits|approvals|incidents|inventory\.(workspace|movements)|business\.(report|export)|gas\.report)$/.test(action)) return true;
  return field.optional !== true && field.required !== false;
}

export function requiredFormField(action: string, field: SimpleFormField, values: Record<string, any>, fallback = true) {
  if (field.requiredWhen) return field.requiredWhen(values);
  if (action === 'testimonial.transition' && field.name === 'reason') return !['PENDING_REVIEW', 'WITHDRAWN'].includes(values.status);
  if (action === 'crm.followup.create' && ['ownerId', 'dueAt'].includes(field.name)) return true;
  if (action === 'delegation.request' && field.name === 'maximumValue') return String(values.key ?? '').trim() === 'delivery.capacity';
  if (['physicalCapacityKg', 'physicalCapacityGrams'].includes(field.name) && values.productTransport === true) return true;
  if (action === 'booking.report' && field.name === 'recommendations' && values.outcome === 'recommendations') return true;
  return operationNoteRequired(action, field.name, values, fallback);
}

/** A removed input never consumes an old local draft or clears a canonical saved value. */
export function preservedFormValue(field: SimpleFormField) {
  const value = Object.prototype.hasOwnProperty.call(field, 'preservedValue') ? field.preservedValue : field.value;
  return value === undefined || value === '' || value === null ? undefined : value;
}

export function simpleFormValues(action: string, fields: SimpleFormField[], values: Record<string, any>) {
  const result = Object.fromEntries(fields.filter(f => f.name in values).map(f => [f.name, values[f.name]]));
  for (const field of fields) {
    if (showFormField(action, field, values)) continue;
    const saved = preservedFormValue(field);
    if (saved === undefined) delete result[field.name];
    else result[field.name] = saved;
  }
  return result;
}
