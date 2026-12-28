"""Malformed regex patterns must be rejected before database writes."""

from typing import Any
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient


@pytest.mark.parametrize("method", ["POST", "PUT"])
@pytest.mark.parametrize("pattern", ["[", "(", "*", "\\", "[z-a]"])
def test_invalid_regex_rejected_before_write(
    sync_client: TestClient,
    mock_mongodb: dict[str, Any],
    auth_headers: dict[str, str],
    method: str,
    pattern: str,
) -> None:
    path = "/forms/" if method == "POST" else "/forms/507f1f77bcf86cd799439011"
    response = sync_client.request(
        method,
        path,
        headers=auth_headers,
        json={
            "title": "Regex regression",
            "questions": [
                {
                    "field_id": "name",
                    "field_type": "text",
                    "label": "Name",
                    "validation": {"pattern": pattern},
                }
            ],
        },
    )

    assert response.status_code == 422
    assert any(
        error["loc"] == ["body", "questions", 0, "validation", "pattern"]
        and "Invalid regex pattern" in error["msg"]
        for error in response.json()["detail"]
    )
    forms: MagicMock = mock_mongodb["forms"]
    forms.insert_one.assert_not_awaited()
    forms.find_one_and_update.assert_not_awaited()
    forms.update_one.assert_not_awaited()
