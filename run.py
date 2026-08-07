"""Entry point: python run.py

Serves the API and the built Consta React SPA from frontend/dist.
Build the frontend first: cd frontend && npm install && npm run build
"""

import uvicorn

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
