import { createContext } from "react";

// The trade form shares its journal and a way to read the saved trade's ID, for fields that upload files.
export const CustomFieldContext = createContext({ journalId: null, getTradeId: () => null, fields: [] });
