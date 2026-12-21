import pytest
from fastapi.testclient import TestClient

from app import repository
from app.main import app
from app.models import SourceOrder

client = TestClient(app)
ORDER = "853933"


def get(scenario: str | None = None) -> dict:
    params = {"scenario": scenario} if scenario else {}
    r = client.get(f"/api/orders/{ORDER}", params=params)
    assert r.status_code == 200, r.text
    return r.json()


def test_default_scenario_matches_source_data():
    data = get()
    assert data["scenario"] == "sourcing"
    assert data["summary"]["totalKopecks"] == 13_178_600  # 131 786 ₽
    assert data["summary"]["matchedCount"] == 9
    assert data["summary"]["pendingCount"] == 1
    assert data["summary"]["isFinal"] is False
    assert data["payment"]["status"] == "awaiting_payment"
    assert data["invoice"]["itemsCount"] == 9


def test_pending_item_has_no_price():
    item10 = next(i for i in get()["items"] if i["id"] == 10)
    assert item10["status"] == "pending"
    assert item10["unitPriceKopecks"] is None
    assert item10["lineTotalKopecks"] is None
    assert item10["note"]


def test_line_totals_add_up():
    data = get()
    total = 0
    for item in data["items"]:
        if item["status"] == "matched":
            assert item["unitPriceKopecks"] * item["quantity"] == item["lineTotalKopecks"]
            total += item["lineTotalKopecks"]
    assert total == data["summary"]["totalKopecks"]


def test_received_scenario_hides_offers_and_invoice():
    data = get("received")
    assert data["invoice"] is None
    assert data["summary"]["totalKopecks"] == 0
    assert all(i["status"] == "pending" and i["supplierName"] is None for i in data["items"])


@pytest.mark.parametrize("scenario", ["offer_ready", "assembling", "shipped"])
def test_later_scenarios_keep_invoice_total(scenario):
    data = get(scenario)
    # Позиция 10 исключена, поэтому итог совпадает с PDF-счётом.
    assert data["summary"]["totalKopecks"] == 13_178_600
    assert data["summary"]["isFinal"] is True
    assert data["summary"]["unavailableCount"] == 1


def test_action_required_only_when_waiting_for_payment():
    required = {s["code"]: get(s["code"])["nextAction"]["required"] for s in client.get("/api/scenarios").json()}
    assert required == {
        "received": False,
        "sourcing": False,
        "offer_ready": True,
        "assembling": False,
        "shipped": False,
    }


def test_steps_progress():
    steps = get("offer_ready")["processing"]["steps"]
    assert [s["state"] for s in steps] == ["done", "done", "current", "upcoming", "upcoming"]


def test_invoice_download():
    url = get()["invoice"]["downloadUrl"]
    r = client.get(url)
    assert r.status_code == 200
    assert r.headers["content-type"] == "application/pdf"
    assert "attachment" in r.headers["content-disposition"]
    assert r.content.startswith(b"%PDF")


def test_unknown_order_and_scenario():
    assert client.get("/api/orders/000000").status_code == 404
    assert client.get(f"/api/orders/{ORDER}", params={"scenario": "nope"}).status_code == 400


def test_integrity_check_rejects_bad_totals():
    order = repository.load_orders()[ORDER]
    broken = SourceOrder.model_validate(order.model_dump(by_alias=True) | {"totalKopecks": 1})
    with pytest.raises(repository.DataIntegrityError):
        repository.validate_order(broken)
