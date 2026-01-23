"""
SM Automation - Main Entry Point

Run all workflows or specific ones from command line.

Usage:
    python -m src.main                    # Run all workflows
    python -m src.main topics             # Run topic generator only
    python -m src.main content            # Run content generator only
    python -m src.main publish-linkedin   # Run LinkedIn publisher only
    python -m src.main publish-twitter    # Run Twitter publisher only
    python -m src.main publish            # Run both publishers
"""

import sys
from loguru import logger

from .config import Config
from .topic_generator import run_topic_generator
from .content_generator import run_content_generator
from .linkedin_publisher import run_linkedin_publisher
from .twitter_publisher import run_twitter_publisher


def setup_logging():
    """Configure logging."""
    logger.remove()
    logger.add(
        sys.stderr,
        level=Config.LOG_LEVEL,
        format="<green>{time:HH:mm:ss}</green> | <level>{level: <8}</level> | {message}"
    )
    logger.add(
        Config.LOGS_DIR / "main.log",
        rotation="1 day",
        retention="7 days",
        level="DEBUG"
    )


def run_all():
    """Run all workflows in sequence."""
    logger.info("Running all workflows...")

    # Workflow A: Generate topics
    logger.info("Step 1/4: Topic Generator")
    topic_result = run_topic_generator()

    # Workflow B: Generate content
    logger.info("Step 2/4: Content Generator")
    content_result = run_content_generator()

    # Workflow C: Publish LinkedIn
    logger.info("Step 3/4: LinkedIn Publisher")
    li_result = run_linkedin_publisher()

    # Workflow D: Publish Twitter
    logger.info("Step 4/4: Twitter Publisher")
    x_result = run_twitter_publisher()

    # Summary
    logger.info("=" * 50)
    logger.info("ALL WORKFLOWS COMPLETE")
    logger.info(f"Topics generated: {topic_result['success_count']}")
    logger.info(f"LinkedIn drafts: {content_result['linkedin_count']}")
    logger.info(f"Twitter drafts: {content_result['twitter_count']}")
    logger.info(f"LinkedIn published: {li_result['published_count']}")
    logger.info(f"Twitter published: {x_result['published_count']}")
    logger.info("=" * 50)


def main():
    """Main entry point."""
    setup_logging()

    # Validate configuration
    missing = Config.validate()
    if missing:
        logger.error(f"Missing configuration: {', '.join(missing)}")
        logger.error("Please set up your .env file with required values.")
        sys.exit(1)

    # Parse command line arguments
    if len(sys.argv) < 2:
        run_all()
        return

    command = sys.argv[1].lower()

    if command == "topics":
        run_topic_generator()
    elif command == "content":
        run_content_generator()
    elif command == "publish-linkedin":
        run_linkedin_publisher()
    elif command == "publish-twitter":
        run_twitter_publisher()
    elif command == "publish":
        run_linkedin_publisher()
        run_twitter_publisher()
    elif command == "all":
        run_all()
    else:
        logger.error(f"Unknown command: {command}")
        logger.info("Available commands: topics, content, publish-linkedin, publish-twitter, publish, all")
        sys.exit(1)


if __name__ == "__main__":
    main()
