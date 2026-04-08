FROM python:3.11-slim

WORKDIR /app

# Install system deps for psycopg2 and OCR
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Install Python deps
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt gunicorn

# Copy application
COPY . .

# Symlink Bearing_part.xlsx to parent dir (full_flow_search.py expects ../Bearing_part.xlsx)
RUN if [ -f Bearing_part.xlsx ]; then ln -sf /app/Bearing_part.xlsx /Bearing_part.xlsx; fi

# Expose port
EXPOSE 5566

# Run with gunicorn for production (4 workers, 120s timeout for SSE)
CMD ["gunicorn", "--bind", "0.0.0.0:5566", "--workers", "4", "--timeout", "120", "--keep-alive", "5", "app:app"]
