import assert from 'node:assert/strict';
export async function selectOption(trigger, value) {
  if (await trigger.evaluate(el=>el.tagName==='SELECT')) return trigger.selectOption(value);
  const handle=await trigger.elementHandle();
  await trigger.click();
  const page=trigger.page();
  const labels={'fr-FR':'Français (FR)','en-US':'English (US)','2':'Heading 2'};
  // Match the underlying option value first, then the visible label of older Radix controls.
  const byValue=page.locator(`[role="option"][data-value="${value}"]`);
  if(await byValue.count())await byValue.click();
  else {await page.getByRole('option',{name:labels[value]??value,exact:true}).click();}
  assert.equal(await handle.getAttribute('aria-expanded'),'false');
}
export async function propertyMenu(page, label) {
  await page.getByRole('button',{name:`Property settings for ${label}`,exact:true}).click();
  return page.getByRole('menu');
}
export async function renameProperty(page, from, to) {
  await (await propertyMenu(page,from)).getByRole('menuitem',{name:'Rename',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'Rename property',exact:true});
  await dialog.getByLabel('Field name',{exact:true}).fill(to);
  await dialog.getByRole('button',{name:'Save',exact:true}).click();
  await dialog.waitFor({state:'hidden'});
}
export async function editProperty(page, label) {
  await (await propertyMenu(page,label)).getByRole('menuitem',{name:'Edit property',exact:true}).click();
  return page.getByRole('dialog',{name:'Edit property',exact:true});
}
export async function layout(page, label, finish=false) {
  const trigger=page.getByRole('button',{name:`Property settings for ${label}`,exact:true});
  if(await trigger.count())await trigger.click();else await page.locator('.trade-property-trigger').first().click();
  const item=page.getByRole('menuitem',{name:finish?'Finish customizing layout':'Customize layout',exact:true});
  if(await item.count())await item.click();else await page.keyboard.press('Escape');
}
export async function selectTradeOption(page,label,value) {
  const trigger=page.getByRole(/TF/.test(label)?'button':'combobox',{name:label,exact:true});
  await trigger.click();
  const panel=page.getByRole('dialog',{name:label+' options',exact:true});
  const option=panel.getByRole('option',{name:value,exact:true});
  if(await option.count())await option.click();else await panel.getByRole('button',{name:'Select '+value,exact:true}).click();
}
export async function openTradePicker(page,label) {
  const picker=page.locator(`[data-option-picker="${label}"]`);
  const trigger=picker.getByRole(/TF/.test(label)?'button':'combobox',{name:label,exact:true,includeHidden:true});
  if(await trigger.isVisible())await trigger.click();
  else await picker.locator('[data-selected-tags] button[aria-label^="Edit "]').first().click();
  return page.getByRole('dialog',{name:label+' options',exact:true});
}
