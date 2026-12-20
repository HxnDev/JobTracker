import { createSheetsClient } from '@jobtracker/shared';
import { SPREADSHEET_ID } from './config';
import { getAccessToken, refreshAccessToken } from './googleAuth';

export const makeClient = (sheetName: string) => createSheetsClient({
  spreadsheetId: SPREADSHEET_ID,
  sheetName,
  getAccessToken,
  onUnauthorized: refreshAccessToken,
});
