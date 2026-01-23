"""
Streamlit UI for SM Automation.

A simple dashboard to:
- View content calendar status
- Trigger workflows manually
- Monitor execution logs

Run: streamlit run app/streamlit_app.py
"""

import streamlit as st
import pandas as pd
from datetime import datetime
import sys
import os
from pathlib import Path

# Add parent directory to path for imports
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

# Set environment variable for credentials path
os.environ["PROJECT_ROOT"] = str(PROJECT_ROOT)

from src.config import Config
from src.sheets_client import SheetsClient
from src.topic_generator import run_topic_generator
from src.content_generator import run_content_generator
from src.linkedin_publisher import run_linkedin_publisher
from src.twitter_publisher import run_twitter_publisher


# Page configuration
st.set_page_config(
    page_title="SM Automation",
    page_icon="📱",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom CSS
st.markdown("""
<style>
    .stButton>button {
        width: 100%;
    }
    .status-idea { color: #6c757d; }
    .status-selected { color: #007bff; }
    .status-draft { color: #ffc107; }
    .status-ready { color: #28a745; }
    .status-scheduled { color: #17a2b8; }
    .status-published { color: #6f42c1; }
</style>
""", unsafe_allow_html=True)


def get_sheets_client():
    """Get cached Sheets client."""
    if "sheets_client" not in st.session_state:
        client = SheetsClient()
        if client.connect():
            st.session_state.sheets_client = client
        else:
            return None
    return st.session_state.sheets_client


def render_sidebar():
    """Render sidebar with workflow triggers."""
    st.sidebar.title("📱 SM Automation")
    st.sidebar.markdown("---")

    # Configuration status
    st.sidebar.subheader("⚙️ Configuration")
    missing = Config.validate()
    if missing:
        st.sidebar.error(f"Missing: {', '.join(missing)}")
    else:
        st.sidebar.success("All configured ✓")

    st.sidebar.markdown("---")

    # Workflow triggers
    st.sidebar.subheader("🚀 Run Workflows")

    if st.sidebar.button("📝 Generate Topics", help="Workflow A: Generate topic ideas for next 7 days"):
        with st.spinner("Generating topics..."):
            result = run_topic_generator()
        if result["success_count"] > 0:
            st.sidebar.success(f"✓ Generated {result['success_count']} topics")
        else:
            st.sidebar.warning("No topics generated")
        st.rerun()

    if st.sidebar.button("✍️ Generate Content", help="Workflow B: Create drafts for selected topics"):
        with st.spinner("Generating content..."):
            result = run_content_generator()
        if result["linkedin_count"] > 0 or result["twitter_count"] > 0:
            st.sidebar.success(f"✓ LI: {result['linkedin_count']}, X: {result['twitter_count']}")
        else:
            st.sidebar.warning("No content generated")
        st.rerun()

    if st.sidebar.button("📘 Publish LinkedIn", help="Workflow C: Schedule LinkedIn posts"):
        with st.spinner("Publishing to LinkedIn..."):
            result = run_linkedin_publisher()
        if result["published_count"] > 0:
            st.sidebar.success(f"✓ Published {result['published_count']} posts")
        else:
            st.sidebar.warning("No posts published")
        st.rerun()

    if st.sidebar.button("🐦 Publish Twitter", help="Workflow D: Schedule Twitter posts"):
        with st.spinner("Publishing to Twitter..."):
            result = run_twitter_publisher()
        if result["published_count"] > 0:
            st.sidebar.success(f"✓ Published {result['published_count']} posts")
        else:
            st.sidebar.warning("No posts published")
        st.rerun()

    st.sidebar.markdown("---")

    # Refresh button
    if st.sidebar.button("🔄 Refresh Data"):
        if "sheets_client" in st.session_state:
            del st.session_state.sheets_client
        st.rerun()


def render_dashboard():
    """Render main dashboard."""
    st.title("📊 Content Calendar Dashboard")

    sheets = get_sheets_client()
    if not sheets:
        st.error("Failed to connect to Google Sheets. Check your credentials.")
        return

    # Load data
    df = sheets.read_content_calendar()

    if df.empty:
        st.info("No content in calendar yet. Run 'Generate Topics' to get started.")
        return

    # Summary metrics
    col1, col2, col3, col4, col5 = st.columns(5)

    status_counts = df["Status"].value_counts().to_dict()

    with col1:
        st.metric("💡 Ideas", status_counts.get("idea", 0))
    with col2:
        st.metric("✅ Selected", status_counts.get("selected", 0))
    with col3:
        st.metric("📝 Drafts", status_counts.get("draft", 0))
    with col4:
        st.metric("🟢 Ready", status_counts.get("ready", 0))
    with col5:
        st.metric("🚀 Published", status_counts.get("published", 0) + status_counts.get("scheduled", 0))

    st.markdown("---")

    # Tabs for different views
    tab1, tab2, tab3, tab4 = st.tabs(["📅 Calendar View", "📋 All Content", "✏️ Pending Review", "📊 Analytics"])

    with tab1:
        render_calendar_view(df)

    with tab2:
        render_all_content(df)

    with tab3:
        render_pending_review(df)

    with tab4:
        render_analytics(df)


def render_calendar_view(df: pd.DataFrame):
    """Render calendar-style view."""
    st.subheader("Upcoming Content")

    # Filter for future dates
    today = datetime.now().strftime("%Y-%m-%d")
    future_df = df[df["Date"] >= today].sort_values("Date")

    if future_df.empty:
        st.info("No upcoming content scheduled.")
        return

    # Group by date
    for date in future_df["Date"].unique()[:14]:  # Next 2 weeks
        date_df = future_df[future_df["Date"] == date]

        with st.expander(f"📅 {date} ({date_df.iloc[0]['Weekday']})", expanded=True):
            for _, row in date_df.iterrows():
                status = row.get("Status", "idea")
                status_emoji = {
                    "idea": "💡",
                    "selected": "✅",
                    "draft": "📝",
                    "ready": "🟢",
                    "scheduled": "📅",
                    "published": "🚀"
                }.get(status, "❓")

                col1, col2, col3 = st.columns([3, 1, 1])

                with col1:
                    st.markdown(f"**{status_emoji} {row.get('Topic', 'No topic')[:60]}**")
                    st.caption(f"Pillar: {row.get('Pillar_ID', '')} | Angle: {row.get('Angle_ID', '')}")

                with col2:
                    st.caption(f"Status: {status}")

                with col3:
                    if row.get("LI_Draft"):
                        st.caption("📘 LI ✓")
                    if row.get("X_Draft"):
                        st.caption("🐦 X ✓")


def render_all_content(df: pd.DataFrame):
    """Render all content in a table."""
    st.subheader("All Content")

    # Column selection
    display_cols = ["ID", "Date", "Weekday", "Pillar_ID", "Topic", "Status"]
    if "Topic" in df.columns:
        df["Topic"] = df["Topic"].str[:50] + "..."

    st.dataframe(
        df[display_cols].sort_values("Date", ascending=False),
        use_container_width=True,
        height=400
    )


def render_pending_review(df: pd.DataFrame):
    """Render content pending review."""
    st.subheader("Pending Review")

    # Filter for items needing action
    pending = df[df["Status"].isin(["idea", "draft"])]

    if pending.empty:
        st.success("No content pending review!")
        return

    # Ideas needing selection
    ideas = pending[pending["Status"] == "idea"]
    if not ideas.empty:
        st.markdown("### 💡 Topics to Review")
        st.info(f"{len(ideas)} topics waiting to be selected")

        for _, row in ideas.head(5).iterrows():
            with st.container():
                st.markdown(f"**{row.get('Topic', 'No topic')}**")
                st.caption(f"Hook: {row.get('Hook', '')[:100]}...")
                st.caption(f"Date: {row.get('Date', '')} | Pillar: {row.get('Pillar_ID', '')}")
                st.markdown("---")

    # Drafts needing approval
    drafts = pending[pending["Status"] == "draft"]
    if not drafts.empty:
        st.markdown("### 📝 Drafts to Approve")
        st.info(f"{len(drafts)} drafts waiting for approval")

        for _, row in drafts.head(3).iterrows():
            with st.expander(f"📄 {row.get('Topic', 'No topic')[:50]}"):
                col1, col2 = st.columns(2)

                with col1:
                    st.markdown("**LinkedIn Draft:**")
                    st.text_area(
                        "LinkedIn",
                        row.get("LI_Draft", "No draft"),
                        height=200,
                        disabled=True,
                        key=f"li_{row.get('ID')}"
                    )

                with col2:
                    st.markdown("**Twitter Draft:**")
                    st.text_area(
                        "Twitter",
                        row.get("X_Draft", "No draft"),
                        height=200,
                        disabled=True,
                        key=f"x_{row.get('ID')}"
                    )


def render_analytics(df: pd.DataFrame):
    """Render analytics view."""
    st.subheader("Content Analytics")

    if df.empty:
        st.info("No data available for analytics.")
        return

    col1, col2 = st.columns(2)

    with col1:
        # Status distribution
        st.markdown("### Status Distribution")
        status_counts = df["Status"].value_counts()
        st.bar_chart(status_counts)

    with col2:
        # Pillar distribution
        st.markdown("### Content by Pillar")
        pillar_counts = df["Pillar_ID"].value_counts()
        st.bar_chart(pillar_counts)

    # Content over time
    st.markdown("### Content by Date")
    if "Date" in df.columns:
        date_counts = df.groupby("Date").size()
        st.line_chart(date_counts)


def main():
    """Main entry point."""
    render_sidebar()
    render_dashboard()


if __name__ == "__main__":
    main()
