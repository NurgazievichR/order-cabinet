"""HTTP API кабинета покупателя.

Запуск: uv run uvicorn app.main:app --reload   → Swagger на http://localhost:8000/docs
"""

import os

from fastapi import APIRouter, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from . import repository, status
from .models import OrderView, ScenarioInfo

app = FastAPI(
    title="Кабинет покупателя — API",
    description="Учебный прототип: данные моковые, реквизиты вымышленные.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()],
    allow_methods=["GET"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)

api = APIRouter(prefix="/api")


@api.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@api.get("/scenarios", response_model=list[ScenarioInfo], response_model_by_alias=True)
def scenarios() -> list[ScenarioInfo]:
    """Демо-состояния заявки для переключателя на фронте."""
    return status.list_scenarios()


def _get_order_or_404(number: str):
    order = repository.get_order(number)
    if order is None:
        raise HTTPException(status_code=404, detail="Заявка не найдена")
    return order


@api.get("/orders/{number}", response_model=OrderView, response_model_by_alias=True)
def get_order(
    number: str,
    request: Request,
    scenario: str = Query(status.DEFAULT_SCENARIO, description="Демо-состояние заявки"),
) -> OrderView:
    order = _get_order_or_404(number)
    sc = status.get_scenario(scenario)
    if sc is None:
        raise HTTPException(status_code=400, detail=f"Неизвестный сценарий: {scenario}")
    invoice_url = str(request.url_for("download_invoice", number=number).path)
    return status.build_order_view(order, sc, invoice_url)


@api.get("/orders/{number}/invoice", name="download_invoice", response_class=FileResponse)
def download_invoice(number: str) -> FileResponse:
    order = _get_order_or_404(number)
    path = repository.invoice_path(order)
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Счёт не найден")
    return FileResponse(path, media_type="application/pdf", filename=f"invoice-{order.invoice.number}.pdf")


app.include_router(api)

# Проверяем данные при импорте: если суммы не сходятся, сервис не стартует.
repository.load_orders()
