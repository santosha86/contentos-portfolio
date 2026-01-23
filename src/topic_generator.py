"""
Workflow A: Topic Generator

Generates topic ideas for the next 7 days based on:
- Content calendar (existing topics)
- Schedule config (which pillar/angle for each day)
- Pillars config (topic themes)
- Voice config (writing style)

Run: python -m src.topic_generator
"""

from datetime import datetime, timedelta
from loguru import logger
import sys

from .config import Config
from .sheets_client import SheetsClient
from .claude_client import ClaudeClient
from .telegram_notifier import TelegramNotifier


def get_weekday_name(date: datetime) -> str:
    """Get 3-letter weekday name."""
    return date.strftime("%a").upper()[:3]


def run_topic_generator(days_ahead: int = 7) -> dict:
    """
    Main workflow: Generate topics for upcoming days.

    Args:
        days_ahead: Number of days to generate topics for (default 7)

    Returns:
        dict with success_count, error_count, and dates_covered
    """
    logger.info("=" * 50)
    logger.info("WORKFLOW A: Topic Generator Started")
    logger.info("=" * 50)

    result = {
        "success_count": 0,
        "error_count": 0,
        "dates_covered": [],
        "errors": []
    }

    # Initialize clients
    sheets = SheetsClient()
    claude = ClaudeClient()
    telegram = TelegramNotifier()

    # Connect to services
    if not sheets.connect():
        error = "Failed to connect to Google Sheets"
        logger.error(error)
        telegram.notify_error("Topic Generator", error)
        result["errors"].append(error)
        return result

    if not claude.connect():
        error = "Failed to initialize Claude client"
        logger.error(error)
        telegram.notify_error("Topic Generator", error)
        result["errors"].append(error)
        return result

    # Load configurations
    logger.info("Loading configurations...")
    pillars = sheets.read_config_pillars()
    schedule = sheets.read_config_schedule()
    angles = sheets.read_config_angles()
    voice = sheets.read_config_voice()

    logger.info(f"Loaded {len(pillars)} pillars, {len(schedule)} schedule entries")

    # Find start date (day after last content)
    last_date_str = sheets.get_last_content_date()
    if last_date_str:
        last_date = datetime.strptime(last_date_str, "%Y-%m-%d")
        start_date = last_date + timedelta(days=1)
        logger.info(f"Last content date: {last_date_str}, starting from: {start_date.strftime('%Y-%m-%d')}")
    else:
        start_date = datetime.now() + timedelta(days=1)
        logger.info(f"No existing content, starting from tomorrow: {start_date.strftime('%Y-%m-%d')}")

    # Generate topics for each day
    all_topics = []

    for i in range(days_ahead):
        current_date = start_date + timedelta(days=i)
        date_str = current_date.strftime("%Y-%m-%d")
        weekday = get_weekday_name(current_date)

        logger.info(f"Processing {date_str} ({weekday})...")

        # Get schedule for this day
        day_schedule = schedule.get(weekday, {})
        pillar_id = day_schedule.get("pillar_id", "OFF")
        angle_id = day_schedule.get("angle_id", "OFF")

        # Skip days marked as OFF
        if pillar_id == "OFF":
            logger.info(f"  Skipping {weekday} (day off)")
            continue

        # Get pillar and angle details
        pillar = pillars.get(pillar_id, Config.DEFAULT_PILLARS.get(pillar_id, {}))
        angle = angles.get(angle_id, Config.DEFAULT_ANGLES.get(angle_id, {}))

        if not pillar:
            logger.warning(f"  Unknown pillar: {pillar_id}")
            continue

        # Generate topics via Claude
        topics = claude.generate_topics(
            pillar_name=pillar.get("name", ""),
            pillar_description=pillar.get("description", ""),
            pillar_examples=pillar.get("example_topics", ""),
            angle_name=angle.get("name", ""),
            angle_guidelines=angle.get("guidelines", ""),
            voice_profile=voice.get("profile", Config.DEFAULT_VOICE["profile"]),
            voice_audience=voice.get("audience", Config.DEFAULT_VOICE["audience"]),
            voice_style=voice.get("style", Config.DEFAULT_VOICE["style"]),
            date=date_str,
            weekday=weekday
        )

        if not topics:
            error = f"Failed to generate topics for {date_str}"
            logger.error(f"  {error}")
            result["errors"].append(error)
            result["error_count"] += 1
            continue

        # Format topics for storage
        timestamp = datetime.now().isoformat()

        for idx, topic in enumerate(topics, 1):
            topic_row = {
                "ID": f"{date_str}-{pillar_id}-{idx}",
                "Date": date_str,
                "Weekday": weekday,
                "Pillar_ID": pillar_id,
                "Angle_ID": angle_id,
                "Topic": topic.get("topic", ""),
                "Hook": topic.get("hook", ""),
                "Why_This_Works": topic.get("why_this_works", ""),
                "LI_Draft": "",
                "X_Draft": "",
                "X_Content_Type": "thread",
                "Status": "idea",
                "Image_Prompt": "",
                "CTA": "",
                "Typefully_LI_ID": "",
                "Typefully_X_ID": "",
                "LI_URL": "",
                "X_URL": "",
                "LI_Impressions": "",
                "LI_Engagement": "",
                "Created_At": timestamp,
                "Updated_At": timestamp
            }
            all_topics.append(topic_row)

        logger.info(f"  Generated {len(topics)} topics")
        result["success_count"] += len(topics)
        result["dates_covered"].append(date_str)

    # Save all topics to Google Sheets
    if all_topics:
        logger.info(f"Saving {len(all_topics)} topics to Google Sheets...")
        if sheets.append_rows(Config.SHEET_CONTENT_CALENDAR, all_topics):
            logger.info("Topics saved successfully!")
        else:
            error = "Failed to save topics to Google Sheets"
            logger.error(error)
            result["errors"].append(error)

    # Send Telegram notification
    date_range = "No dates generated"
    if result["dates_covered"]:
        date_range = f"{result['dates_covered'][0]} to {result['dates_covered'][-1]}"

    telegram.notify_topics_generated(
        success_count=result["success_count"],
        days_covered=len(result["dates_covered"]),
        date_range=date_range,
        errors=result["errors"]
    )

    logger.info("=" * 50)
    logger.info(f"WORKFLOW A Complete: {result['success_count']} topics generated")
    logger.info("=" * 50)

    return result


def main():
    """CLI entry point."""
    # Configure logging
    logger.remove()
    logger.add(
        sys.stderr,
        level=Config.LOG_LEVEL,
        format="<green>{time:HH:mm:ss}</green> | <level>{level: <8}</level> | {message}"
    )
    logger.add(
        Config.LOGS_DIR / "topic_generator.log",
        rotation="1 day",
        retention="7 days",
        level="DEBUG"
    )

    # Validate config
    missing = Config.validate()
    if missing:
        logger.error(f"Missing configuration: {', '.join(missing)}")
        sys.exit(1)

    # Run workflow
    result = run_topic_generator()

    # Exit with error code if there were failures
    if result["error_count"] > 0:
        sys.exit(1)


if __name__ == "__main__":
    main()
