import {useJournalCatalog} from '@/journals/useJournalCatalog';
import TradePanel from '@/components/journal/TradePanel';
import {createTrade,updateTrade,deleteTrade} from '@/api/trades.api';

// Origin comes from JournalProvider's journal list. Pass it explicitly to the
// existing form; the shared global scope stays All journals throughout editing.
export default function GlobalTradeEditor({journal,trade,onClose}) {
  const catalog=useJournalCatalog(journal.id);
  return <TradePanel open mode={trade?'edit':'create'} trade={trade} journalId={journal.id} journal={journal} catalog={catalog} defaultUnit={journal.display_unit ?? 'R'} onClose={onClose}
    onSave={(payload,savedId)=>trade||savedId ? updateTrade(journal.id,savedId??trade.id,payload) : createTrade(journal.id,payload)}
    onDelete={id=>deleteTrade(journal.id,id)}/>;
}
