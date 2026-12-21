"""Pydantic-модели.

Два слоя:
- *Source*-модели повторяют формат исходного order.json (как он пришёл бы из учётной системы);
- *View*-модели — то, что API отдаёт фронтенду: уже с понятными покупателю статусами,
  подсказкой о следующем действии и посчитанным итогом.

Все денежные суммы — целые копейки, чтобы не ловить ошибки округления float.
"""

from typing import Literal

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    """JSON в camelCase (как в order.json и привычно фронту), в Python — snake_case."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


# ---------- Исходные данные (order.json) ----------


class Payer(CamelModel):
    name: str
    inn: str
    kpp: str
    address: str
    email: str
    is_fictional: bool
    note: str


class SourceInvoice(CamelModel):
    number: str
    filename: str
    url: str
    is_training: bool
    note: str


class SourceItem(CamelModel):
    id: int
    client_name: str
    supplier_name: str | None
    supplier_sku: str | None
    quantity: int
    unit: str
    unit_price_kopecks: int | None
    line_total_kopecks: int | None
    shipping_eta: str | None
    status: Literal["matched", "pending"]


class SourceOrder(CamelModel):
    number: str
    payment_status: Literal["unpaid", "paid"]
    processed_count: int
    total_count: int
    currency: str
    total_kopecks: int
    payer: Payer
    invoice: SourceInvoice
    items: list[SourceItem]
    processing_note: str


# ---------- Ответ API ----------

ProcessingStage = Literal["received", "sourcing", "offer_ready", "assembling", "shipped"]
PaymentStatus = Literal["not_invoiced", "awaiting_payment", "paid"]
ItemStatus = Literal["matched", "pending", "unavailable"]
StepState = Literal["done", "current", "upcoming"]


class Step(CamelModel):
    code: ProcessingStage
    label: str
    description: str
    state: StepState


class Processing(CamelModel):
    stage: ProcessingStage
    label: str
    description: str
    steps: list[Step]


class Payment(CamelModel):
    status: PaymentStatus
    label: str
    description: str


class NextAction(CamelModel):
    required: bool
    """True — без действия покупателя заказ дальше не двинется."""
    title: str
    description: str


class InvoiceView(CamelModel):
    number: str
    filename: str
    download_url: str
    is_training: bool
    note: str
    items_count: int


class ItemView(CamelModel):
    id: int
    status: ItemStatus
    client_name: str
    supplier_name: str | None
    supplier_sku: str | None
    quantity: int
    unit: str
    unit_price_kopecks: int | None
    line_total_kopecks: int | None
    shipping_eta: str | None
    note: str | None


class Summary(CamelModel):
    total_count: int
    matched_count: int
    pending_count: int
    unavailable_count: int
    total_kopecks: int
    """Сумма только по подобранным позициям."""
    is_final: bool
    """False — итог ещё может измениться (есть позиции в подборе)."""
    note: str


class OrderView(CamelModel):
    number: str
    currency: str
    scenario: str
    processing: Processing
    payment: Payment
    next_action: NextAction
    payer: Payer
    invoice: InvoiceView | None
    items: list[ItemView]
    summary: Summary


class ScenarioInfo(CamelModel):
    code: str
    title: str
    description: str
    is_default: bool
