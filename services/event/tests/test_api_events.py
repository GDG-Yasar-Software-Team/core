"""Tests for events API endpoints."""

from datetime import datetime, timezone
from copy import deepcopy
from types import SimpleNamespace
from typing import Any
from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient

from app.models.event import EventResponse, Speaker
from app.repositories.event_repository import EventNotFoundError


@pytest.fixture
def persisted_event(
    mock_mongodb: dict[str, Any], sample_event_doc: dict[str, Any]
) -> dict[str, Any]:
    """Keep mock storage state across real API/service/repository calls."""
    stored = deepcopy(sample_event_doc)

    async def apply_update(
        query: dict[str, Any], update: dict[str, Any]
    ) -> SimpleNamespace:
        assert query["_id"] == stored["_id"]
        stored.update(deepcopy(update["$set"]))
        return SimpleNamespace(matched_count=1)

    mock_mongodb["events"].find_one.return_value = stored
    mock_mongodb["events"].update_one.side_effect = apply_update
    return stored


class TestEventUpdateNullValidation:
    @pytest.mark.parametrize(
        "field",
        ["title", "description", "date", "place", "speakers", "tags", "event_type"],
    )
    def test_rejects_null_without_writing(
        self,
        sync_client: TestClient,
        valid_api_token: str,
        mock_mongodb: dict[str, Any],
        persisted_event: dict[str, Any],
        field: str,
    ) -> None:
        original = deepcopy(persisted_event)
        response = sync_client.put(
            f"/events/{persisted_event['_id']}",
            headers={"X-API-Token": valid_api_token},
            json={field: None},
        )
        assert response.status_code == 422
        assert any(field in error["loc"] for error in response.json()["detail"])
        mock_mongodb["events"].update_one.assert_not_awaited()
        mock_mongodb["events"].find_one.assert_not_awaited()
        assert persisted_event == original

    def test_mixed_invalid_update_does_not_partially_write(
        self,
        sync_client: TestClient,
        valid_api_token: str,
        mock_mongodb: dict[str, Any],
        persisted_event: dict[str, Any],
    ) -> None:
        original = deepcopy(persisted_event)
        response = sync_client.put(
            f"/events/{persisted_event['_id']}",
            headers={"X-API-Token": valid_api_token},
            json={"title": "New title", "date": None, "image_url": None},
        )
        assert response.status_code == 422
        mock_mongodb["events"].update_one.assert_not_awaited()
        assert persisted_event == original

    @pytest.mark.parametrize(
        "fields",
        [
            ("image_url",),
            ("registration_form_url",),
            ("image_url", "registration_form_url"),
        ],
    )
    def test_clears_nullable_urls(
        self,
        sync_client: TestClient,
        valid_api_token: str,
        mock_mongodb: dict[str, Any],
        persisted_event: dict[str, Any],
        fields: tuple[str, ...],
    ) -> None:
        original = deepcopy(persisted_event)
        payload = dict.fromkeys(fields)
        endpoint = f"/events/{persisted_event['_id']}"
        response = sync_client.put(
            endpoint, headers={"X-API-Token": valid_api_token}, json=payload
        )
        assert response.status_code == 200
        written = mock_mongodb["events"].update_one.call_args.args[1]["$set"]
        assert set(written) == set(fields) | {"updated_at"}
        for field in fields:
            assert written[field] is None
            assert persisted_event[field] is None
            assert response.json()[field] is None
        for field in original.keys() - set(fields) - {"updated_at"}:
            assert persisted_event[field] == original[field]
        assert sync_client.get(endpoint).status_code == 200

    @pytest.mark.parametrize(
        "payload", [{}, {"title": "New title"}, {"speakers": [], "tags": []}]
    )
    def test_omitted_fields_remain_unchanged(
        self,
        sync_client: TestClient,
        valid_api_token: str,
        mock_mongodb: dict[str, Any],
        persisted_event: dict[str, Any],
        payload: dict[str, Any],
    ) -> None:
        original = deepcopy(persisted_event)
        endpoint = f"/events/{persisted_event['_id']}"
        response = sync_client.put(
            endpoint, headers={"X-API-Token": valid_api_token}, json=payload
        )
        assert response.status_code == 200
        if payload:
            written = mock_mongodb["events"].update_one.call_args.args[1]["$set"]
            assert set(written) == set(payload) | {"updated_at"}
        else:
            mock_mongodb["events"].update_one.assert_not_awaited()
        for field, value in payload.items():
            assert persisted_event[field] == value
        for field in original.keys() - payload.keys() - {"updated_at"}:
            assert persisted_event[field] == original[field]
        assert sync_client.get(endpoint).status_code == 200


class TestAuth:
    """Tests for API authentication."""

    @pytest.mark.parametrize("method", ["POST", "PUT", "DELETE"])
    def test_401_without_token(self, sync_client: TestClient, method: str) -> None:
        """Protected write endpoints require a token; GET endpoints are public."""
        path = "/events/" if method == "POST" else "/events/507f1f77bcf86cd799439011"
        response = sync_client.request(method, path, json={})

        assert response.status_code == 401
        assert "Missing API token" in response.json()["detail"]

    @pytest.mark.parametrize("method", ["POST", "PUT", "DELETE"])
    def test_401_with_invalid_token(self, sync_client: TestClient, method: str) -> None:
        """Invalid tokens cannot access protected write endpoints."""
        path = "/events/" if method == "POST" else "/events/507f1f77bcf86cd799439011"
        response = sync_client.request(
            method,
            path,
            headers={"X-API-Token": "invalid-token"},
            json={},
        )

        assert response.status_code == 401
        assert "Invalid API token" in response.json()["detail"]

    def test_public_get_without_token(self, sync_client: TestClient) -> None:
        """Public event listings remain readable without authentication."""
        with patch(
            "app.services.event_service.EventService.list_events",
            new_callable=AsyncMock,
            return_value=[],
        ):
            response = sync_client.get(
                "/events/",
            )

            assert response.status_code == 200


class TestPostEvents:
    """Tests for POST /events/."""

    def test_creates_event_201(self, sync_client, valid_api_token):
        """POST creates event and returns 201."""
        with patch(
            "app.services.event_service.EventService.create_event",
            new_callable=AsyncMock,
            return_value="507f1f77bcf86cd799439011",
        ):
            response = sync_client.post(
                "/events/",
                headers={"X-API-Token": valid_api_token},
                json={
                    "title": "GDG DevFest 2025",
                    "description": "Annual developer festival.",
                    "date": "2099-11-15T10:00:00Z",
                    "place": "Yaşar University",
                    "event_type": "conference",
                    "speakers": [
                        {"name": "Jane Doe", "title": "Engineer", "company": "Google"}
                    ],
                },
            )

            assert response.status_code == 201
            data = response.json()
            assert data["id"] == "507f1f77bcf86cd799439011"

    def test_validates_missing_title_422(self, sync_client, valid_api_token):
        """POST with missing required field returns 422."""
        response = sync_client.post(
            "/events/",
            headers={"X-API-Token": valid_api_token},
            json={
                "description": "Some event",
                "date": "2099-11-15T10:00:00Z",
                "place": "Somewhere",
                "event_type": "meetup",
            },
        )

        assert response.status_code == 422

    def test_validates_missing_event_type_422(self, sync_client, valid_api_token):
        """POST with missing event_type returns 422."""
        response = sync_client.post(
            "/events/",
            headers={"X-API-Token": valid_api_token},
            json={
                "title": "Test Event",
                "description": "Some event",
                "date": "2099-11-15T10:00:00Z",
                "place": "Somewhere",
            },
        )

        assert response.status_code == 422

    def test_handles_past_date_400(self, sync_client, valid_api_token):
        """POST with past date returns 400."""
        with patch(
            "app.services.event_service.EventService.create_event",
            new_callable=AsyncMock,
            side_effect=ValueError("Event date must be in the future"),
        ):
            response = sync_client.post(
                "/events/",
                headers={"X-API-Token": valid_api_token},
                json={
                    "title": "Past Event",
                    "description": "This event is in the past.",
                    "date": "2020-01-01T00:00:00Z",
                    "place": "Nowhere",
                    "event_type": "meetup",
                },
            )

            assert response.status_code == 400
            assert "future" in response.json()["detail"]


class TestGetEventById:
    """Tests for GET /events/{event_id}."""

    def test_returns_event_200(self, sync_client, valid_api_token):
        """GET returns event when found."""
        mock_response = EventResponse(
            id="507f1f77bcf86cd799439011",
            title="GDG DevFest 2025",
            description="Annual developer festival.",
            date=datetime(2099, 11, 15, 10, 0, 0, tzinfo=timezone.utc),
            place="Yaşar University",
            speakers=[Speaker(name="Jane Doe", title="Engineer", company="Google")],
            image_url="https://example.com/image.jpg",
            tags=["devfest", "gdg"],
            registration_form_url="https://forms.example.com/register",
            event_type="conference",
            created_at=datetime(2025, 1, 1, 0, 0, 0, tzinfo=timezone.utc),
            updated_at=None,
        )

        with patch(
            "app.services.event_service.EventService.get_event_by_id",
            new_callable=AsyncMock,
            return_value=mock_response,
        ):
            response = sync_client.get(
                "/events/507f1f77bcf86cd799439011",
                headers={"X-API-Token": valid_api_token},
            )

            assert response.status_code == 200
            data = response.json()
            assert data["title"] == "GDG DevFest 2025"
            assert data["id"] == "507f1f77bcf86cd799439011"

    def test_returns_404_when_not_found(self, sync_client, valid_api_token):
        """GET returns 404 when event not found."""
        with patch(
            "app.services.event_service.EventService.get_event_by_id",
            new_callable=AsyncMock,
            return_value=None,
        ):
            response = sync_client.get(
                "/events/507f1f77bcf86cd799439099",
                headers={"X-API-Token": valid_api_token},
            )

            assert response.status_code == 404
            assert "not found" in response.json()["detail"]


class TestPutEvents:
    """Tests for PUT /events/{event_id}."""

    def test_updates_event_200(self, sync_client, valid_api_token):
        """PUT updates event and returns 200."""
        mock_response = EventResponse(
            id="507f1f77bcf86cd799439011",
            title="Updated Title",
            description="Annual developer festival.",
            date=datetime(2099, 11, 15, 10, 0, 0, tzinfo=timezone.utc),
            place="Yaşar University",
            speakers=[],
            image_url=None,
            tags=[],
            registration_form_url=None,
            event_type="conference",
            created_at=datetime(2025, 1, 1, 0, 0, 0, tzinfo=timezone.utc),
            updated_at=datetime(2025, 1, 2, 12, 0, 0, tzinfo=timezone.utc),
        )

        with patch(
            "app.services.event_service.EventService.update_event",
            new_callable=AsyncMock,
            return_value=mock_response,
        ):
            response = sync_client.put(
                "/events/507f1f77bcf86cd799439011",
                headers={"X-API-Token": valid_api_token},
                json={"title": "Updated Title"},
            )

            assert response.status_code == 200
            data = response.json()
            assert data["title"] == "Updated Title"

    def test_returns_404_when_not_found(self, sync_client, valid_api_token):
        """PUT returns 404 when event not found."""
        with patch(
            "app.services.event_service.EventService.update_event",
            new_callable=AsyncMock,
            side_effect=EventNotFoundError("Event not found"),
        ):
            response = sync_client.put(
                "/events/507f1f77bcf86cd799439099",
                headers={"X-API-Token": valid_api_token},
                json={"title": "Updated Title"},
            )

            assert response.status_code == 404


class TestDeleteEvents:
    """Tests for DELETE /events/{event_id}."""

    def test_deletes_event_204(self, sync_client, valid_api_token):
        """DELETE removes event and returns 204."""
        with patch(
            "app.services.event_service.EventService.delete_event",
            new_callable=AsyncMock,
        ):
            response = sync_client.delete(
                "/events/507f1f77bcf86cd799439011",
                headers={"X-API-Token": valid_api_token},
            )

            assert response.status_code == 204

    def test_returns_404_when_not_found(self, sync_client, valid_api_token):
        """DELETE returns 404 when event not found."""
        with patch(
            "app.services.event_service.EventService.delete_event",
            new_callable=AsyncMock,
            side_effect=EventNotFoundError("Event not found"),
        ):
            response = sync_client.delete(
                "/events/507f1f77bcf86cd799439099",
                headers={"X-API-Token": valid_api_token},
            )

            assert response.status_code == 404


class TestListEvents:
    """Tests for GET /events/."""

    def test_returns_events_200(self, sync_client, valid_api_token):
        """GET returns list of events."""
        mock_events = [
            EventResponse(
                id="507f1f77bcf86cd799439011",
                title="GDG DevFest 2025",
                description="Annual developer festival.",
                date=datetime(2099, 11, 15, 10, 0, 0, tzinfo=timezone.utc),
                place="Yaşar University",
                speakers=[],
                image_url=None,
                tags=[],
                registration_form_url=None,
                event_type="conference",
                created_at=datetime(2025, 1, 1, 0, 0, 0, tzinfo=timezone.utc),
                updated_at=None,
            ),
            EventResponse(
                id="507f1f77bcf86cd799439012",
                title="Flutter Workshop",
                description="Hands-on Flutter workshop.",
                date=datetime(2099, 12, 1, 14, 0, 0, tzinfo=timezone.utc),
                place="Engineering Building",
                speakers=[],
                image_url=None,
                tags=["flutter"],
                registration_form_url=None,
                event_type="workshop",
                created_at=datetime(2025, 2, 1, 0, 0, 0, tzinfo=timezone.utc),
                updated_at=None,
            ),
        ]

        with patch(
            "app.services.event_service.EventService.list_events",
            new_callable=AsyncMock,
            return_value=mock_events,
        ):
            response = sync_client.get(
                "/events/",
                headers={"X-API-Token": valid_api_token},
            )

            assert response.status_code == 200
            data = response.json()
            assert len(data) == 2
            assert data[0]["title"] == "GDG DevFest 2025"

    def test_passes_query_params(self, sync_client, valid_api_token):
        """GET passes limit and offset to service."""
        with patch(
            "app.services.event_service.EventService.list_events",
            new_callable=AsyncMock,
            return_value=[],
        ) as mock_list:
            response = sync_client.get(
                "/events/?limit=5&offset=10",
                headers={"X-API-Token": valid_api_token},
            )

            assert response.status_code == 200
            mock_list.assert_called_once_with(limit=5, offset=10)

    def test_returns_empty_list_200(self, sync_client, valid_api_token):
        """GET returns empty list when no events exist."""
        with patch(
            "app.services.event_service.EventService.list_events",
            new_callable=AsyncMock,
            return_value=[],
        ):
            response = sync_client.get(
                "/events/",
                headers={"X-API-Token": valid_api_token},
            )

            assert response.status_code == 200
            assert response.json() == []
