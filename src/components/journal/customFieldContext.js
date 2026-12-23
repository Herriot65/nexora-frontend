import { createContext } from "react";

// The trade form shares its journal and a way to read the saved trade's ID, for fields that upload files.
// `updateField(id, changes)` edits a field's name, type or settings from its Edit property dialog.
export const CustomFieldContext = createContext({ journalId: null, getTradeId: () => null, fields: [], updateField: null });
