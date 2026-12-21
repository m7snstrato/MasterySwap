
from pathlib import Path

import uvicorn
from fastapi import FastAPI, Request
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles

import backend


BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR / "frontend"

app = FastAPI(title="MasterySwap")


@app.middleware("http")
async def clean_urls(request: Request, call_next):
    if "utm_source" in request.query_params:
        remaining_params = [
            param for param in request.url.query.split("&")
            if not param.startswith("utm_source=")
        ]

        clean_url = request.url.path

        if remaining_params:
            clean_url += "?" + "&".join(remaining_params)

        return RedirectResponse(url=clean_url, status_code=302)

    return await call_next(request)


# Backend API
app.mount("/api", backend.app)

# Frontend
app.mount(
    "/",
    StaticFiles(directory=FRONTEND_DIR, html=True),
    name="frontend"
)


if __name__ == "__main__":
    uvicorn.run(
        app,
        host="127.0.0.1",
        port=8000,
        access_log=False
    )
