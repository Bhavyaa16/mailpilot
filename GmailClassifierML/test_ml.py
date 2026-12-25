import pytest

from app import app
from features import sender_domain, to_text


@pytest.fixture
def client():
    return app.test_client()


def test_features_hide_codes_and_keep_the_domain():
    text = to_text({"from": "LinkedIn <jobs@mail.linkedin.com>", "subject": "Code 482913",
                    "snippet": "see https://x.y/z"})
    assert "dom_linkedin_com" in text
    assert "482913" not in text and "x.y" not in text


def test_features_accept_missing_fields():
    assert to_text({"from": None, "subject": None}).strip() == ""
    assert sender_domain("no address") == ""


def test_batch_returns_one_category_per_email(client):
    emails = [{"from": "a@b.com", "subject": "Flat 60% off this weekend", "snippet": ""}] * 3
    data = client.post("/predict-batch", json={"emails": emails}).get_json()
    assert len(data["categories"]) == 3
    assert data["version"] == client.get("/health").get_json()["version"]
    assert client.post("/predict-batch", json={"emails": []}).get_json()["categories"] == []


@pytest.mark.parametrize("body", [{}, {"emails": "text"}, {"emails": ["text"]},
                                  {"emails": [{"subject": 1}]}])
def test_bad_input_is_refused(client, body):
    assert client.post("/predict-batch", json=body).status_code == 400
