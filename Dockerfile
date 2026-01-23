# SM Automation Dockerfile
FROM python:3.11-slim

# Set working directory
WORKDIR /app

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    cron \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY src/ ./src/
COPY app/ ./app/
COPY cron/ ./cron/

# Create logs directory
RUN mkdir -p /app/logs

# Copy and set up cron jobs
COPY cron/crontab /etc/cron.d/sm-automation
RUN chmod 0644 /etc/cron.d/sm-automation && \
    crontab /etc/cron.d/sm-automation

# Expose Streamlit port
EXPOSE 8501

# Default command: run Streamlit
CMD ["streamlit", "run", "app/streamlit_app.py", "--server.port=8501", "--server.address=0.0.0.0"]
