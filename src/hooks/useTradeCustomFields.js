import { useCallback } from "react";
import { fetchTradeCustomFields, createTradeCustomField, deleteTradeCustomField, updateTradeCustomFieldOptions, renameTradeCustomField, updateTradeCustomField, updateTradeCustomFieldConfig, convertBuiltInField } from "@/api/tradeCustomFields.api";
import { useAsyncQuery } from "./useAsyncQuery";
import { optionPayload } from "@/lib/tradeCustomFields";
export function useTradeCustomFields(journalId,{enabled=true,version=0}={}) {
  const fetchFields=useCallback(()=>fetchTradeCustomFields(journalId),[journalId]);
  const query=useAsyncQuery(fetchFields,[journalId,version],{enabled:!!journalId&&enabled, retainOnDisable:true});
  const create=async definition=>{const field=await createTradeCustomField(journalId,definition);query.refetch();return field;};
  const remove=async id=>{await deleteTradeCustomField(journalId,id);query.refetch();};
  // Callers pass the new list of labels, optionally with the field as they last saw it;
  // matching it against that field keeps each choice's ID through renames and reorders.
  const updateOptions=async (id,options,current)=>{
    const field=current??(query.data??[]).find(item=>String(item.id)===String(id));
    const updated=await updateTradeCustomFieldOptions(journalId,id,field?optionPayload(field,options):options);query.refetch();return updated;
  };
  const rename=async(id,label)=>{const field=await renameTradeCustomField(journalId,id,label);query.refetch();return field;};
  const updateConfig=async(id,config)=>{const field=await updateTradeCustomFieldConfig(journalId,id,config);query.refetch();return field;};
  const update=async(id,changes)=>{const result=await updateTradeCustomField(journalId,id,changes);query.refetch();return result;};
  const convert=async payload=>{const result=await convertBuiltInField(journalId,payload);query.refetch();return result;};
  return {...query,fields:query.data??[],create,remove,updateOptions,rename,updateConfig,update,convert};
}
