import test from 'node:test';
import assert from 'node:assert/strict';
import {showFormField,simpleFormValues,requiredFormField} from '../packages/business-rules/src/form-simplicity';
import {nativeRequest} from '../packages/business-rules/src/native-workspaces';

test('FORM03-POLICY: optional extras disappear, saved values survive and old removed draft values never replace canonical data',()=>{
  const fields=[{name:'label'},{name:'estimatedLitresPer100km',optional:true,value:7},{name:'physicalCapacityKg',optional:true,value:40},{name:'notes',required:false},{name:'landmark',required:false,value:'Saved landmark'}];
  const v={label:'Updated',estimatedLitresPer100km:99,physicalCapacityKg:1,notes:'Old draft',landmark:'Old draft',unknown:'Not in this form'};
  assert.deepEqual(fields.filter(f=>showFormField('fleet.vehicle.update',f,v)).map(f=>f.name),['label']);
  assert.deepEqual(simpleFormValues('fleet.vehicle.update',fields,v),{label:'Updated',estimatedLitresPer100km:7,physicalCapacityKg:40,landmark:'Saved landmark'});
  assert.deepEqual(simpleFormValues('fleet.vehicle.create',[{name:'estimatedLitresPer100km',optional:true}],{estimatedLitresPer100km:0}),{});
  assert.deepEqual(simpleFormValues('address.save',[{name:'landmark',required:false,value:'Uncommitted',preservedValue:'Canonical'}],{landmark:'Draft'}),{landmark:'Canonical'});
});
test('FORM03-SAFETY: required conditional explanations, consent, operational quantities, financial choices and hidden revisions are retained',()=>{
  for(const name of ['lpgSuitable','consent','receivingPassed','active'])assert.equal(showFormField('fleet.vehicle.update',{name,type:'checkbox',required:false},{}),true);
  const reason={name:'reason'};
  assert.equal(showFormField('order.transition',reason,{status:'preparing'}),false);
  assert.equal(showFormField('order.transition',reason,{status:'cancelled'}),true);
  assert.equal(showFormField('booking.acknowledge',{name:'notes'},{accepted:true}),false);
  assert.equal(showFormField('booking.acknowledge',{name:'notes'},{accepted:false}),true);
  assert.equal(showFormField('inventory.receipt',{name:'productId',required:false},{gas:false}),true);
  assert.equal(showFormField('inventory.receipt',{name:'unitCostKobo',required:false},{}),true);
  assert.equal(showFormField('inventory.receipt',{name:'productId',required:false},{gas:true}),false);
  assert.equal(showFormField('invoice.request.create',{name:'channel',optional:true},{}),true);
  assert.equal(showFormField('bulk.load.recover',{name:'recovery',type:'object',required:false},{}),true);
  assert.equal(showFormField('unknown',{name:'revision',type:'hidden',required:false},{}),true);
  assert.equal(showFormField('unknown',{name:'requiredEvidence'},{}),true);
  assert.equal(showFormField('fleet.vehicle.create',{name:'physicalCapacityKg',optional:true},{productTransport:false}),false);
  assert.equal(showFormField('fleet.vehicle.update',{name:'physicalCapacityKg',optional:true},{productTransport:true}),true);
  const flags=[{name:'consent',type:'checkbox',required:false,value:false}];
  assert.deepEqual(simpleFormValues('privacy.preferences',flags,{consent:false}),{consent:false});
  const request=nativeRequest('dispatch.assign',{orderId:'11111111-1111-4111-8111-111111111111',driverId:'22222222-2222-4222-8222-222222222222',version:1});
  assert(!('reason'in request));
  assert.throws(()=>nativeRequest('booking.acknowledge',{bookingId:'11111111-1111-4111-8111-111111111111',accepted:false}),/Notes|notes/i);
  assert.equal(nativeRequest('booking.acknowledge',{bookingId:'11111111-1111-4111-8111-111111111111',accepted:true}).accepted,true);
});

test('FORM03-IDENTIFIERS: custody, serialized stock, invoice recovery and delegated bounds remain essential decisions',()=>{
 for (const [action,name] of [['support.update','assigneeId'],['cylinder.custody','customerId'],['manifest.issue','serialIds'],['doorstep.products.prepare','serials0'],['doorstep.cancel','creditNoteId'],['booking.quote','validUntil'],['rewards.retry','orderId'],['crm.followup.create','ownerId']]) assert(showFormField(action,{name,optional:true},{}));
 assert(showFormField('testimonial.transition',{name:'reason',required:false},{status:'REJECTED'}));
 assert(requiredFormField('testimonial.transition',{name:'reason',required:false},{status:'REJECTED'},false));
 assert(!showFormField('testimonial.transition',{name:'reason',required:false},{status:'WITHDRAWN'}));
 const maximum={name:'maximumValue',required:false};
 assert(showFormField('delegation.request',maximum,{key:'delivery.capacity'}));
 assert(requiredFormField('delegation.request',maximum,{key:'delivery.capacity'},false));
 assert(!showFormField('delegation.request',maximum,{key:'publish.product-identifier'}));
 const serial={name:'serialIds',optional:true,visibleWhen:(v:any)=>v.serialized===true,requiredWhen:(v:any)=>v.serialized===true&&v.quantity>0};
 assert(!showFormField('manifest.issue',serial,{serialized:false}));
 assert(requiredFormField('manifest.issue',serial,{serialized:true,quantity:1},false));
 assert(!requiredFormField('manifest.return.declare',serial,{serialized:true,quantity:0},false));
});
