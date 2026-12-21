"""Хранилище заявок. В прототипе — один JSON-файл, в проде здесь была бы БД."""

import json
from functools import lru_cache
from pathlib import Path

from .models import SourceOrder

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


class DataIntegrityError(RuntimeError):
    """Суммы в исходных данных не сходятся — лучше упасть при старте, чем показать клиенту неверный счёт."""


def validate_order(order: SourceOrder) -> None:
    for item in order.items:
        if item.status == "matched":
            if item.unit_price_kopecks is None or item.line_total_kopecks is None:
                raise DataIntegrityError(f"Позиция {item.id}: подобрана, но без цены")
            expected = item.unit_price_kopecks * item.quantity
            if expected != item.line_total_kopecks:
                raise DataIntegrityError(
                    f"Позиция {item.id}: {item.quantity} × {item.unit_price_kopecks} ≠ {item.line_total_kopecks}"
                )
        elif item.line_total_kopecks is not None:
            raise DataIntegrityError(f"Позиция {item.id}: не подобрана, но имеет сумму")

    matched = [i for i in order.items if i.status == "matched"]
    total = sum(i.line_total_kopecks or 0 for i in matched)
    if total != order.total_kopecks:
        raise DataIntegrityError(f"Итог {order.total_kopecks} ≠ сумме позиций {total}")
    if len(matched) != order.processed_count or len(order.items) != order.total_count:
        raise DataIntegrityError("processedCount/totalCount не соответствуют позициям")


@lru_cache
def load_orders() -> dict[str, SourceOrder]:
    raw = json.loads((DATA_DIR / "order.json").read_text(encoding="utf-8"))
    order = SourceOrder.model_validate(raw)
    validate_order(order)
    return {order.number: order}


def get_order(number: str) -> SourceOrder | None:
    return load_orders().get(number)


def invoice_path(order: SourceOrder) -> Path:
    return DATA_DIR / order.invoice.filename
