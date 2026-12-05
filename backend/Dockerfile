FROM python:3.14-slim

WORKDIR /code

# Dependencies first: this layer is cached and only rebuilds when requirements.txt changes.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app

EXPOSE 8000
# 0.0.0.0 = listen on all interfaces, so traffic from outside the container reaches it.
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
