"""FastAPI application entrypoint for LLM Cost Optimizer."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.src.api.router import api_router
from backend.src.core.config import get_settings
from backend.src.core.exceptions import register_exception_handlers
from backend.src.core.logging import api_logging_middleware, configure_logging


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    settings = get_settings()
    configure_logging(settings.log_level)

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "REST API for LLM Cost Optimizer — smart prompt routing, "
            "deterministic cost calculation, and optimization recommendations."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.middleware("http")(api_logging_middleware)

    register_exception_handlers(app)
    app.include_router(api_router)

    @app.api_route("/", methods=["GET", "HEAD"], include_in_schema=False)
    def root() -> dict[str, str]:
        return {"status": "ok", "service": settings.app_name, "docs": "/docs"}

    return app


app = create_app()
