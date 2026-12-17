export async function selectAnalyticsDate(page, id, value) {
  const [year, month, day] = value.split('-').map(Number);
  await page.locator(`#${id}`).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('combobox', { name: 'Choose the Year' }).click();
  await page.getByRole('option', { name: String(year), exact: true }).click();
  await dialog.getByRole('combobox', { name: 'Choose the Month' }).click();
  const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 1)));
  await page.getByRole('option', { name: monthLabel, exact: true }).click();
  await dialog.locator('.rdp-day:not(.rdp-outside) button').filter({ hasText: new RegExp(`^${day}$`) }).click();
}

export async function selectAnalyticsRange(scope, value) {
  const page=typeof scope.page==='function'?scope.page():scope;
  const select=scope.getByRole('combobox',{name:/^(Date range|Période)$/});
  if(await select.isVisible()){
    const labels={ALL:/^(All time|Depuis le début)$/,CUSTOM:/^(Custom range|Période personnalisée)$/,YTD:/^(This year|Cette année)$/,'3M':/^(Last 3 months|3 derniers mois)$/,'12M':/^(Last 12 months|12 derniers mois)$/};
    await select.click();await page.getByRole('option',{name:labels[value],exact:true}).click();
  }else{
    const labels={ALL:/^(All|Tous)$/,CUSTOM:/^(Custom|Personnalisé)$/,YTD:/^(YTD|Depuis janvier)$/,'3M':/^3M$/,'12M':/^12M$/};
    await scope.getByRole('group',{name:/^(Date range|Période)$/}).getByRole('button',{name:labels[value],exact:true}).click();
  }
}
