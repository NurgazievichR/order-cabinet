"""Статусы заявки глазами покупателя и демо-сценарии.

Две независимые оси:
- processing — что происходит с заявкой у нас (подбор → предложение → комплектация → отгрузка);
- payment    — что с оплатой (счёта нет → ждём оплату → оплачено).

Сценарий — это снимок заявки на определённом этапе. Реальные данные order.json
соответствуют сценарию "sourcing" (9 из 10 подобраны, счёт на 9 позиций выставлен, не оплачен).
Остальные сценарии выводятся из тех же данных, чтобы показать, как меняется интерфейс.
"""

from dataclasses import dataclass

from .models import (
    InvoiceView,
    ItemView,
    NextAction,
    OrderView,
    Payment,
    PaymentStatus,
    Processing,
    ProcessingStage,
    ScenarioInfo,
    SourceItem,
    SourceOrder,
    Step,
    Summary,
)

STAGES: list[tuple[ProcessingStage, str, str]] = [
    ("received", "Заявка получена", "Мы получили список товаров и передали его менеджеру."),
    ("sourcing", "Подбираем товары", "Ищем подходящие товары у поставщиков и уточняем цены и сроки."),
    ("offer_ready", "Предложение готово", "Все позиции обработаны, счёт сформирован."),
    ("assembling", "Комплектуем заказ", "Оплата получена, собираем товары у поставщиков."),
    ("shipped", "Отгружено", "Заказ передан в доставку."),
]

PAYMENT_TEXT: dict[PaymentStatus, tuple[str, str]] = {
    "not_invoiced": ("Счёт ещё не выставлен", "Счёт появится, когда мы подберём товары и посчитаем стоимость."),
    "awaiting_payment": ("Ожидает оплаты", "Счёт выставлен и доступен для скачивания."),
    "paid": ("Оплачено", "Оплата получена. Спасибо!"),
}

UNAVAILABLE_NOTE = (
    "Поставщики не подтвердили наличие. Позиция исключена из этого заказа "
    "и не входит в счёт — менеджер предложит её отдельно, когда найдёт замену."
)
PENDING_NOTE = "Ищем у поставщиков. Цена и срок появятся после подбора — позиция пока не входит в итог и счёт."


@dataclass(frozen=True)
class Scenario:
    code: str
    title: str
    description: str
    stage: ProcessingStage
    payment: PaymentStatus
    # Что делать с неподобранными позициями: оставить в подборе или пометить как недоступные.
    pending_items_become: str  # "pending" | "unavailable"
    hide_offers: bool = False  # на этапе "получена" подбора ещё нет


SCENARIOS: list[Scenario] = [
    Scenario(
        code="received",
        title="Заявка получена",
        description="Заявка только поступила, подбор ещё не начат.",
        stage="received",
        payment="not_invoiced",
        pending_items_become="pending",
        hide_offers=True,
    ),
    Scenario(
        code="sourcing",
        title="Подбор: 9 из 10",
        description="Текущие данные заявки: 9 позиций подобраны, одна в работе, счёт на 9 позиций выставлен.",
        stage="sourcing",
        payment="awaiting_payment",
        pending_items_become="pending",
    ),
    Scenario(
        code="offer_ready",
        title="Предложение готово",
        description="Подбор завершён: позицию 10 найти не удалось, она исключена. Нужна оплата.",
        stage="offer_ready",
        payment="awaiting_payment",
        pending_items_become="unavailable",
    ),
    Scenario(
        code="assembling",
        title="Оплачено, комплектуем",
        description="Оплата получена, заказ собирается.",
        stage="assembling",
        payment="paid",
        pending_items_become="unavailable",
    ),
    Scenario(
        code="shipped",
        title="Отгружено",
        description="Заказ передан в доставку.",
        stage="shipped",
        payment="paid",
        pending_items_become="unavailable",
    ),
]

DEFAULT_SCENARIO = "sourcing"
_BY_CODE = {s.code: s for s in SCENARIOS}


def list_scenarios() -> list[ScenarioInfo]:
    return [
        ScenarioInfo(code=s.code, title=s.title, description=s.description, is_default=s.code == DEFAULT_SCENARIO)
        for s in SCENARIOS
    ]


def get_scenario(code: str) -> Scenario | None:
    return _BY_CODE.get(code)


def _build_steps(stage: ProcessingStage) -> list[Step]:
    current = [code for code, *_ in STAGES].index(stage)
    steps = []
    for idx, (code, label, description) in enumerate(STAGES):
        state = "done" if idx < current else "current" if idx == current else "upcoming"
        # Последний этап, если он достигнут, считается завершённым.
        if code == "shipped" and idx == current:
            state = "done"
        steps.append(Step(code=code, label=label, description=description, state=state))
    return steps


def _item_view(item: SourceItem, scenario: Scenario) -> ItemView:
    if scenario.hide_offers or item.status == "pending":
        status = "unavailable" if (item.status == "pending" and scenario.pending_items_become == "unavailable") else "pending"
        return ItemView(
            id=item.id,
            status=status,
            client_name=item.client_name,
            supplier_name=None,
            supplier_sku=None,
            quantity=item.quantity,
            unit=item.unit,
            unit_price_kopecks=None,
            line_total_kopecks=None,
            shipping_eta=None,
            note=UNAVAILABLE_NOTE if status == "unavailable" else PENDING_NOTE,
        )
    return ItemView(
        id=item.id,
        status="matched",
        client_name=item.client_name,
        supplier_name=item.supplier_name,
        supplier_sku=item.supplier_sku,
        quantity=item.quantity,
        unit=item.unit,
        unit_price_kopecks=item.unit_price_kopecks,
        line_total_kopecks=item.line_total_kopecks,
        shipping_eta=item.shipping_eta,
        note=None,
    )


def _next_action(scenario: Scenario, summary: Summary) -> NextAction:
    match scenario.stage:
        case "received":
            return NextAction(
                required=False,
                title="Ничего делать не нужно",
                description="Менеджер начнёт подбор в ближайшее время. Мы сообщим, когда предложение будет готово.",
            )
        case "sourcing":
            return NextAction(
                required=False,
                title="Можно оплатить подобранное или подождать",
                description=(
                    f"Счёт на {summary.matched_count} подобранных позиций уже доступен. "
                    f"Ещё {summary.pending_count} в подборе — итог может вырасти, "
                    "по ней мы выставим отдельный счёт."
                ),
            )
        case "offer_ready":
            return NextAction(
                required=True,
                title="Оплатите счёт",
                description="Чтобы мы начали комплектовать заказ, оплатите счёт. Отгрузка — в указанные сроки после оплаты.",
            )
        case "assembling":
            return NextAction(
                required=False,
                title="Ничего делать не нужно",
                description="Собираем заказ. Сроки отгрузки указаны по каждой позиции.",
            )
        case "shipped":
            return NextAction(
                required=False,
                title="Заказ в пути",
                description="Проверьте комплектность при получении.",
            )


def build_order_view(order: SourceOrder, scenario: Scenario, invoice_url: str) -> OrderView:
    items = [_item_view(i, scenario) for i in order.items]

    matched = [i for i in items if i.status == "matched"]
    pending = [i for i in items if i.status == "pending"]
    unavailable = [i for i in items if i.status == "unavailable"]
    total = sum(i.line_total_kopecks or 0 for i in matched)
    is_final = not pending

    if scenario.hide_offers:
        note = "Стоимость появится после подбора товаров."
    elif pending:
        note = (
            f"Итог по {len(matched)} из {len(items)} позиций. "
            f"Позиции в подборе ({len(pending)}) пока не учтены — итог может измениться."
        )
    elif unavailable:
        n = len(unavailable)
        what = "1 позиция исключена из заказа и не входит" if n == 1 else f"Исключённые позиции ({n}) не входят"
        note = f"Итог окончательный. {what} в счёт."
    else:
        note = "Итог окончательный."

    summary = Summary(
        total_count=len(items),
        matched_count=len(matched),
        pending_count=len(pending),
        unavailable_count=len(unavailable),
        total_kopecks=total,
        is_final=is_final,
        note=note,
    )

    invoice = None
    if scenario.payment != "not_invoiced":
        invoice = InvoiceView(
            number=order.invoice.number,
            filename=order.invoice.filename,
            download_url=invoice_url,
            is_training=order.invoice.is_training,
            note=order.invoice.note,
            items_count=len(matched),
        )

    stage_label, stage_description = next((label, d) for code, label, d in STAGES if code == scenario.stage)
    pay_label, pay_description = PAYMENT_TEXT[scenario.payment]

    return OrderView(
        number=order.number,
        currency=order.currency,
        scenario=scenario.code,
        processing=Processing(
            stage=scenario.stage,
            label=stage_label,
            description=stage_description,
            steps=_build_steps(scenario.stage),
        ),
        payment=Payment(status=scenario.payment, label=pay_label, description=pay_description),
        next_action=_next_action(scenario, summary),
        payer=order.payer,
        invoice=invoice,
        items=items,
        summary=summary,
    )
