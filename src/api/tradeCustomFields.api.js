import api from "./axios";
import { USE_MOCK } from "@/mocks/mockData";
import { OPTION_FIELD_TYPES, fitsFieldType, normalizeField } from "@/lib/tradeCustomFields";
const key = journalId => `journal_custom_fields_${journalId}`;
export async function deleteTradeCustomField(journalId,id) {
  if(USE_MOCK) {
    localStorage.setItem(key(journalId),JSON.stringify(read(journalId).filter(field=>String(field.id)!==String(id))));
    return;
  }
  await api.delete(`/journals/${journalId}/custom-fields/${id}/`);
}
function read(journalId) {
  try { return JSON.parse(localStorage.getItem(key(journalId)) || "[]"); } catch { return []; }
}
export async function fetchTradeCustomFields(journalId) {
  if(USE_MOCK) return read(journalId).map(normalizeField);
  const {data} = await api.get(`/journals/${journalId}/custom-fields/`);
  return (Array.isArray(data) ? data : data.results ?? []).map(normalizeField);
}
export async function createTradeCustomField(journalId,payload) {
  if(USE_MOCK) {
    const fields=read(journalId);
    if(fields.some(field=>field.section===payload.section && field.label.toLowerCase()===payload.label.trim().toLowerCase())) throw new Error("A field with this name already exists in this section.");
    const field={...payload,label:payload.label.trim(),id:Math.max(Date.now(),...fields.map(field=>Number(field.id)+1)),created_at:new Date().toISOString()};
    localStorage.setItem(key(journalId),JSON.stringify([...fields,field]));return normalizeField(field);
  }
  const {data}=await api.post(`/journals/${journalId}/custom-fields/`,payload);return normalizeField(data);
}

// `options` is the list of labels the trader now sees, or items that carry their IDs.
export async function updateTradeCustomFieldOptions(journalId,id,options) {
  if(USE_MOCK) {
    const fields=read(journalId), field=fields.find(field=>String(field.id)===String(id));
    if(!field) throw new Error('Field no longer exists.');
    const updated={...field,options:options.map(option=>typeof option==='string'?option:option.label)};
    localStorage.setItem(key(journalId),JSON.stringify(fields.map(field=>String(field.id)===String(id)?updated:field)));
    return normalizeField(updated);
  }
  const {data}=await api.patch(`/journals/${journalId}/custom-fields/${id}/`,{options});return normalizeField(data);
}

export async function renameTradeCustomField(journalId,id,label) {
  const name=label.trim();
  if(USE_MOCK) {
    const fields=read(journalId),field=fields.find(field=>String(field.id)===String(id));
    if(!field)throw new Error('Field no longer exists.');
    if(!name||name.length>80)throw new Error('Enter a field name of 1–80 characters.');
    if(fields.some(other=>other.id!==field.id && other.section===field.section && other.label.toLowerCase()===name.toLowerCase()))throw new Error('A field with this name already exists in this section.');
    const updated={...field,label:name};
    localStorage.setItem(key(journalId),JSON.stringify(fields.map(item=>item.id===field.id?updated:item)));return normalizeField(updated);
  }
  const {data}=await api.patch(`/journals/${journalId}/custom-fields/${id}/`,{label:name});return normalizeField(data);
}

// Type settings such as a number's format, a rating's style or whether a date includes a time.
export async function updateTradeCustomFieldConfig(journalId,id,config) {
  if(USE_MOCK) {
    const fields=read(journalId),field=fields.find(item=>String(item.id)===String(id));
    if(!field)throw new Error('Field no longer exists.');
    const updated={...field,config:{...(field.config??{}),...config}};
    localStorage.setItem(key(journalId),JSON.stringify(fields.map(item=>item.id===field.id?updated:item)));return normalizeField(updated);
  }
  const {data}=await api.patch(`/journals/${journalId}/custom-fields/${id}/`,{config});return normalizeField(data);
}

// Edits a field's name, type and settings together. For a type change, `value` is the open form's value
// and comes back converted. When saved values don't fit the new type, the server answers 409 with
// `lost` (how many trades) and changes nothing until the call is repeated with `clear_values`.
export async function updateTradeCustomField(journalId,id,changes) {
  if(USE_MOCK) {
    const {value,...rest}=changes,fields=read(journalId),field=fields.find(item=>String(item.id)===String(id));
    if(!field)throw new Error('Field no longer exists.');
    if(rest.label&&fields.some(other=>other.id!==field.id&&other.section===field.section&&other.label.toLowerCase()===rest.label.toLowerCase()))throw new Error('A field with this name already exists in this section.');
    delete rest.clear_values;
    const type=rest.field_type??field.field_type,bothChoices=OPTION_FIELD_TYPES.has(type)&&OPTION_FIELD_TYPES.has(field.field_type);
    const updated={...field,...rest,options:bothChoices||!rest.field_type?field.options:rest.options??[],config:rest.field_type?rest.config??{}:{...(field.config??{}),...rest.config}};
    localStorage.setItem(key(journalId),JSON.stringify(fields.map(item=>item.id===field.id?updated:item)));
    return {field:normalizeField(updated),value:fitsFieldType(type,value)?value??null:null};
  }
  const {data:{value=null,...field}}=await api.patch(`/journals/${journalId}/custom-fields/${id}/`,changes);
  return {field:normalizeField(field),value};
}

// Gives a built-in field another type: the server copies its values, converted, into a new custom field
// and leaves the built-in values as they are. 409 with `lost` works as for updateTradeCustomField.
export async function convertBuiltInField(journalId,payload) {
  if(USE_MOCK) throw new Error("Changing a built-in field's type needs the server.");
  const {data:{value=null,cleared=0,...field}}=await api.post(`/journals/${journalId}/custom-fields/from-built-in/`,payload);
  return {field:normalizeField(field),value,cleared};
}

// Deletes optional built-in fields of a journal with every value saved in them. With dryRun the
// server only counts the trades and screenshots that would lose something.
export async function deleteBuiltInFields(journalId,fields,{dryRun=false}={}) {
  if(USE_MOCK) return dryRun?{trades:0,screenshots:0}:{trades:0,screenshots:0,deleted_fields:fields};
  const {data}=await api.post(`/journals/${journalId}/built-in-fields/delete/`,{fields,dry_run:dryRun});
  return data;
}
