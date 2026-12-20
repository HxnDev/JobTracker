// Thin web wrapper around the shared Sheets client, wired to GIS auth.

import { createSheetsClient } from '@jobtracker/shared';
import { SPREADSHEET_ID, SHEET_NAME } from '@/config/sheet';
import { getAccessToken, requestToken } from '@/services/googleAuth';

export const getSheetsClient = (sheetName = SHEET_NAME) => createSheetsClient({
  spreadsheetId: SPREADSHEET_ID,
  sheetName,
  getAccessToken,
  onUnauthorized: () => requestToken({ prompt: '' }),
});
