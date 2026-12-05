import os

# Set in compose.yaml (step 6) or in your shell for local testing.
# Format: postgresql+psycopg://USER:PASSWORD@HOST:5432/DBNAME
DATABASE_URL = os.environ["DATABASE_URL"]
