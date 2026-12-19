"""Public intake service interface imported by the backend."""

from __future__ import annotations

from ai.schemas.intake_schemas import AIIntakeResponse, AIIntakeStatusResponse
from ai.src.orchestration.orchestrator import AIOrchestrator


class AIIntakeService:
    """Clean facade for plain-English workload extraction."""

    def __init__(self, orchestrator: AIOrchestrator | None = None) -> None:
        self.orchestrator = orchestrator or AIOrchestrator()

    def get_status(self) -> AIIntakeStatusResponse:
        return self.orchestrator.get_status()

    def parse_raw_llm_json(self, raw_text: str) -> AIIntakeResponse:
        return self.orchestrator.parse_raw_json(raw_text)

    def parse_description(self, description: str, client_ip: str = "127.0.0.1") -> AIIntakeResponse:
        return self.orchestrator.run_intake(description, client_ip=client_ip)
