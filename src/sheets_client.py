"""
Google Sheets client for SM Automation.
Handles all read/write operations to the content calendar and config sheets.
"""

import gspread
from google.oauth2.service_account import Credentials
from loguru import logger
from typing import Optional
import pandas as pd
from datetime import datetime

from .config import Config


class SheetsClient:
    """Google Sheets client using service account authentication."""

    SCOPES = [
        "https://www.googleapis.com/auth/spreadsheets",
        "https://www.googleapis.com/auth/drive"
    ]

    def __init__(self):
        self.client: Optional[gspread.Client] = None
        self.spreadsheet: Optional[gspread.Spreadsheet] = None

    def connect(self) -> bool:
        """Connect to Google Sheets using service account credentials."""
        try:
            creds = Credentials.from_service_account_file(
                Config.GOOGLE_CREDENTIALS_FILE,
                scopes=self.SCOPES
            )
            self.client = gspread.authorize(creds)
            self.spreadsheet = self.client.open_by_key(Config.GOOGLE_SHEET_ID)
            logger.info(f"Connected to Google Sheet: {self.spreadsheet.title}")
            return True
        except FileNotFoundError:
            logger.error(f"Credentials file not found: {Config.GOOGLE_CREDENTIALS_FILE}")
            return False
        except Exception as e:
            logger.error(f"Failed to connect to Google Sheets: {e}")
            return False

    def read_sheet(self, sheet_name: str) -> pd.DataFrame:
        """Read a sheet and return as DataFrame."""
        try:
            worksheet = self.spreadsheet.worksheet(sheet_name)
            data = worksheet.get_all_records()
            df = pd.DataFrame(data)
            logger.debug(f"Read {len(df)} rows from {sheet_name}")
            return df
        except gspread.WorksheetNotFound:
            logger.error(f"Sheet not found: {sheet_name}")
            return pd.DataFrame()
        except Exception as e:
            logger.error(f"Error reading sheet {sheet_name}: {e}")
            return pd.DataFrame()

    def read_content_calendar(self) -> pd.DataFrame:
        """Read the Content_Calendar sheet."""
        return self.read_sheet(Config.SHEET_CONTENT_CALENDAR)

    def read_config_pillars(self) -> dict:
        """Read Config_Pillars and return as dict."""
        df = self.read_sheet(Config.SHEET_CONFIG_PILLARS)
        if df.empty:
            logger.warning("Using default pillars config")
            return Config.DEFAULT_PILLARS

        pillars = {}
        for _, row in df.iterrows():
            pillar_id = row.get("Pillar_ID", "")
            if pillar_id:
                pillars[pillar_id] = {
                    "name": row.get("Name", ""),
                    "description": row.get("Description", ""),
                    "example_topics": row.get("Example_Topics", ""),
                    "hashtags": row.get("Hashtags", "")
                }
        return pillars if pillars else Config.DEFAULT_PILLARS

    def read_config_schedule(self) -> dict:
        """Read Config_Schedule and return as dict."""
        df = self.read_sheet(Config.SHEET_CONFIG_SCHEDULE)
        if df.empty:
            logger.warning("Using default schedule config")
            return Config.DEFAULT_SCHEDULE

        schedule = {}
        for _, row in df.iterrows():
            day = row.get("Day", "")
            if day:
                schedule[day] = {
                    "pillar_id": row.get("Pillar_ID", "OFF"),
                    "angle_id": row.get("Angle_ID", "OFF")
                }
        return schedule if schedule else Config.DEFAULT_SCHEDULE

    def read_config_voice(self) -> dict:
        """Read Config_Voice and return as dict."""
        df = self.read_sheet(Config.SHEET_CONFIG_VOICE)
        if df.empty:
            logger.warning("Using default voice config")
            return Config.DEFAULT_VOICE

        voice = {}
        for _, row in df.iterrows():
            key = row.get("Key", "")
            value = row.get("Value", "")
            if key:
                voice[key.lower()] = value
        return voice if voice else Config.DEFAULT_VOICE

    def read_config_angles(self) -> dict:
        """Read Config_Angles and return as dict."""
        df = self.read_sheet(Config.SHEET_CONFIG_ANGLES)
        if df.empty:
            logger.warning("Using default angles config")
            return Config.DEFAULT_ANGLES

        angles = {}
        for _, row in df.iterrows():
            angle_id = row.get("Angle_ID", "")
            if angle_id:
                angles[angle_id] = {
                    "name": row.get("Name", ""),
                    "guidelines": row.get("Guidelines", "")
                }
        return angles if angles else Config.DEFAULT_ANGLES

    def append_rows(self, sheet_name: str, rows: list[dict]) -> bool:
        """Append rows to a sheet."""
        try:
            worksheet = self.spreadsheet.worksheet(sheet_name)

            # Get headers from first row
            headers = worksheet.row_values(1)
            if not headers:
                logger.error(f"No headers found in {sheet_name}")
                return False

            # Convert rows to list format matching headers
            values = []
            for row in rows:
                row_values = [str(row.get(h, "")) for h in headers]
                values.append(row_values)

            # Append all rows at once
            worksheet.append_rows(values, value_input_option="USER_ENTERED")
            logger.info(f"Appended {len(rows)} rows to {sheet_name}")
            return True

        except Exception as e:
            logger.error(f"Error appending to {sheet_name}: {e}")
            return False

    def update_row(self, sheet_name: str, row_id: str, updates: dict) -> bool:
        """Update a specific row by ID."""
        try:
            worksheet = self.spreadsheet.worksheet(sheet_name)
            data = worksheet.get_all_records()
            headers = worksheet.row_values(1)

            # Find row index (add 2: 1 for header, 1 for 0-based index)
            for idx, row in enumerate(data):
                if row.get("ID") == row_id:
                    row_num = idx + 2
                    for key, value in updates.items():
                        if key in headers:
                            col_idx = headers.index(key) + 1
                            worksheet.update_cell(row_num, col_idx, value)
                    logger.info(f"Updated row {row_id} in {sheet_name}")
                    return True

            logger.warning(f"Row with ID {row_id} not found in {sheet_name}")
            return False

        except Exception as e:
            logger.error(f"Error updating row in {sheet_name}: {e}")
            return False

    def get_pending_topics(self) -> pd.DataFrame:
        """Get topics with status 'selected' that need content generation."""
        df = self.read_content_calendar()
        if df.empty:
            return df
        return df[df["Status"] == "selected"]

    def get_ready_to_publish(self) -> pd.DataFrame:
        """Get content with status 'ready' for publishing."""
        df = self.read_content_calendar()
        if df.empty:
            return df
        return df[df["Status"] == "ready"]

    def get_last_content_date(self) -> Optional[str]:
        """Get the most recent date in Content_Calendar."""
        df = self.read_content_calendar()
        if df.empty or "Date" not in df.columns:
            return None

        dates = pd.to_datetime(df["Date"], errors="coerce")
        valid_dates = dates.dropna()
        if valid_dates.empty:
            return None

        return valid_dates.max().strftime("%Y-%m-%d")
