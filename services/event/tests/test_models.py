"""Tests for event models."""

from datetime import datetime, timedelta, timezone

import pytest
from bson import ObjectId
from pydantic import ValidationError

from app.models.event import EventCreate, EventInDB, EventResponse, EventUpdate, Speaker


class TestSpeaker:
    """Tests for Speaker sub-model."""

    def test_valid_speaker_accepted(self):
        """Valid speaker with all fields accepted."""
        speaker = Speaker(name="Jane Doe", title="Software Engineer", company="Google")
        assert speaker.name == "Jane Doe"
        assert speaker.title == "Software Engineer"
        assert speaker.company == "Google"

    def test_empty_name_rejected(self):
        """Empty name raises ValidationError."""
        with pytest.raises(ValidationError):
            Speaker(name="", title="Engineer", company="Google")

    def test_empty_title_rejected(self):
        """Empty title raises ValidationError."""
        with pytest.raises(ValidationError):
            Speaker(name="Jane Doe", title="", company="Google")

    def test_empty_company_rejected(self):
        """Empty company raises ValidationError."""
        with pytest.raises(ValidationError):
            Speaker(name="Jane Doe", title="Engineer", company="")

    def test_name_max_length_exceeded_rejected(self):
        """Name over 100 characters raises ValidationError."""
        with pytest.raises(ValidationError):
            Speaker(name="x" * 101, title="Engineer", company="Google")

    def test_title_max_length_exceeded_rejected(self):
        """Title over 100 characters raises ValidationError."""
        with pytest.raises(ValidationError):
            Speaker(name="Jane Doe", title="x" * 101, company="Google")

    def test_company_max_length_exceeded_rejected(self):
        """Company over 100 characters raises ValidationError."""
        with pytest.raises(ValidationError):
            Speaker(name="Jane Doe", title="Engineer", company="x" * 101)

    def test_missing_field_rejected(self):
        """Missing required field raises ValidationError."""
        with pytest.raises(ValidationError):
            Speaker(name="Jane Doe", title="Engineer")


class TestEventCreate:
    """Tests for EventCreate model."""

    def _valid_data(self) -> dict:
        return {
            "title": "GDG DevFest 2025",
            "description": "Annual developer festival.",
            "date": datetime(2025, 11, 15, 10, 0, 0, tzinfo=timezone.utc),
            "place": "Yaşar University",
            "event_type": "conference",
        }

    def test_valid_event_accepted(self):
        """Valid event with required fields is accepted."""
        event = EventCreate(**self._valid_data())
        assert event.title == "GDG DevFest 2025"
        assert event.description == "Annual developer festival."
        assert event.place == "Yaşar University"
        assert event.speakers == []
        assert event.image_url is None
        assert event.tags == []
        assert event.registration_form_url is None
        assert event.event_type == "conference"

    def test_valid_event_with_all_fields(self):
        """Valid event with all fields including speakers and image_url is accepted."""
        data = self._valid_data()
        data["speakers"] = [
            Speaker(name="Jane Doe", title="Engineer", company="Google")
        ]
        data["image_url"] = "https://example.com/image.jpg"
        data["tags"] = ["devfest", "gdg"]
        data["registration_form_url"] = "https://forms.example.com/register"
        event = EventCreate(**data)
        assert len(event.speakers) == 1
        assert event.image_url == "https://example.com/image.jpg"
        assert event.tags == ["devfest", "gdg"]
        assert event.registration_form_url == "https://forms.example.com/register"

    def test_empty_title_rejected(self):
        """Empty title raises ValidationError."""
        data = self._valid_data()
        data["title"] = ""
        with pytest.raises(ValidationError):
            EventCreate(**data)

    def test_title_max_length_exceeded_rejected(self):
        """Title over 200 characters raises ValidationError."""
        data = self._valid_data()
        data["title"] = "x" * 201
        with pytest.raises(ValidationError):
            EventCreate(**data)

    def test_empty_description_rejected(self):
        """Empty description raises ValidationError."""
        data = self._valid_data()
        data["description"] = ""
        with pytest.raises(ValidationError):
            EventCreate(**data)

    def test_empty_place_rejected(self):
        """Empty place raises ValidationError."""
        data = self._valid_data()
        data["place"] = ""
        with pytest.raises(ValidationError):
            EventCreate(**data)

    def test_place_max_length_exceeded_rejected(self):
        """Place over 200 characters raises ValidationError."""
        data = self._valid_data()
        data["place"] = "x" * 201
        with pytest.raises(ValidationError):
            EventCreate(**data)

    def test_speakers_defaults_to_empty_list(self):
        """speakers field defaults to empty list."""
        event = EventCreate(**self._valid_data())
        assert event.speakers == []

    def test_image_url_defaults_to_none(self):
        """image_url field defaults to None."""
        event = EventCreate(**self._valid_data())
        assert event.image_url is None

    def test_invalid_speaker_in_list_rejected(self):
        """Invalid speaker inside speakers list raises ValidationError."""
        data = self._valid_data()
        data["speakers"] = [{"name": "", "title": "Engineer", "company": "Google"}]
        with pytest.raises(ValidationError):
            EventCreate(**data)

    def test_missing_required_field_rejected(self):
        """Missing required field raises ValidationError."""
        with pytest.raises(ValidationError):
            EventCreate(title="GDG DevFest")

    def test_tags_defaults_to_empty_list(self):
        """tags field defaults to empty list."""
        event = EventCreate(**self._valid_data())
        assert event.tags == []

    def test_registration_form_url_defaults_to_none(self):
        """registration_form_url defaults to None."""
        event = EventCreate(**self._valid_data())
        assert event.registration_form_url is None

    def test_event_type_required(self):
        """Missing event_type raises ValidationError."""
        data = self._valid_data()
        del data["event_type"]
        with pytest.raises(ValidationError):
            EventCreate(**data)

    def test_empty_event_type_rejected(self):
        """Empty event_type raises ValidationError."""
        data = self._valid_data()
        data["event_type"] = ""
        with pytest.raises(ValidationError):
            EventCreate(**data)

    def test_event_type_max_length_exceeded_rejected(self):
        """event_type over 100 characters raises ValidationError."""
        data = self._valid_data()
        data["event_type"] = "x" * 101
        with pytest.raises(ValidationError):
            EventCreate(**data)

    def test_empty_string_tag_rejected(self):
        """Empty string inside tags list raises ValidationError."""
        data = self._valid_data()
        data["tags"] = ["valid", ""]
        with pytest.raises(ValidationError):
            EventCreate(**data)

    def test_tag_exceeding_max_length_rejected(self):
        """Tag over 50 characters raises ValidationError."""
        data = self._valid_data()
        data["tags"] = ["x" * 51]
        with pytest.raises(ValidationError):
            EventCreate(**data)


class TestEventUpdate:
    """Tests for EventUpdate model."""

    def test_all_fields_optional(self):
        """Empty EventUpdate is valid — all fields optional."""
        update = EventUpdate()
        assert update.title is None
        assert update.description is None
        assert update.date is None
        assert update.place is None
        assert update.speakers is None
        assert update.image_url is None
        assert update.tags is None
        assert update.registration_form_url is None
        assert update.event_type is None

    def test_partial_update_single_field(self):
        """Update with only one field provided is valid."""
        update = EventUpdate(title="Updated Title")
        assert update.title == "Updated Title"
        assert update.description is None

    def test_partial_update_speakers(self):
        """Update with speakers list is valid."""
        update = EventUpdate(
            speakers=[Speaker(name="Jane Doe", title="Engineer", company="Google")]
        )
        assert update.speakers is not None
        assert len(update.speakers) == 1

    def test_empty_title_rejected_even_when_optional(self):
        """Empty string for title violates min_length even when field is optional."""
        with pytest.raises(ValidationError):
            EventUpdate(title="")

    def test_empty_place_rejected_even_when_optional(self):
        """Empty string for place violates min_length even when field is optional."""
        with pytest.raises(ValidationError):
            EventUpdate(place="")

    def test_title_max_length_exceeded_rejected(self):
        """Title over 200 characters raises ValidationError."""
        with pytest.raises(ValidationError):
            EventUpdate(title="x" * 201)

    def test_partial_update_tags(self):
        """Update with tags list is valid."""
        update = EventUpdate(tags=["new-tag"])
        assert update.tags == ["new-tag"]

    def test_partial_update_event_type(self):
        """Update with event_type is valid."""
        update = EventUpdate(event_type="workshop")
        assert update.event_type == "workshop"

    def test_partial_update_registration_form_url(self):
        """Update with registration_form_url is valid."""
        update = EventUpdate(registration_form_url="https://example.com/form")
        assert update.registration_form_url == "https://example.com/form"

    def test_empty_event_type_rejected(self):
        """Empty event_type violates min_length."""
        with pytest.raises(ValidationError):
            EventUpdate(event_type="")

    def test_empty_string_tag_in_update_rejected(self):
        """Empty string inside tags list raises ValidationError."""
        with pytest.raises(ValidationError):
            EventUpdate(tags=["valid", ""])

    def test_tag_exceeding_max_length_in_update_rejected(self):
        """Tag over 50 characters raises ValidationError."""
        with pytest.raises(ValidationError):
            EventUpdate(tags=["x" * 51])


class TestEventInDB:
    """Tests for EventInDB model."""

    def _valid_doc(self) -> dict:
        return {
            "_id": ObjectId("507f1f77bcf86cd799439011"),
            "title": "GDG DevFest 2025",
            "description": "Annual developer festival.",
            "date": datetime(2025, 11, 15, 10, 0, 0, tzinfo=timezone.utc),
            "place": "Yaşar University",
            "speakers": [],
            "image_url": None,
            "tags": ["devfest"],
            "registration_form_url": "https://forms.example.com/register",
            "event_type": "conference",
            "created_at": datetime(2025, 1, 1, 0, 0, 0, tzinfo=timezone.utc),
            "updated_at": None,
        }

    def test_valid_document_accepted(self):
        """Full valid DB document is accepted."""
        event = EventInDB(**self._valid_doc())
        assert str(event.id) == "507f1f77bcf86cd799439011"
        assert event.title == "GDG DevFest 2025"
        assert event.speakers == []
        assert event.updated_at is None
        assert event.tags == ["devfest"]
        assert event.registration_form_url == "https://forms.example.com/register"
        assert event.event_type == "conference"

    def test_string_id_converted_to_objectid(self):
        """String _id is converted to ObjectId."""
        doc = self._valid_doc()
        doc["_id"] = "507f1f77bcf86cd799439011"
        event = EventInDB(**doc)
        assert isinstance(event.id, ObjectId)
        assert str(event.id) == "507f1f77bcf86cd799439011"

    def test_created_at_auto_set(self):
        """created_at is auto-set to UTC now when not provided."""
        doc = self._valid_doc()
        del doc["created_at"]
        before = datetime.now(timezone.utc)
        event = EventInDB(**doc)
        after = datetime.now(timezone.utc)
        assert before <= event.created_at <= after

    def test_updated_at_defaults_to_none(self):
        """updated_at defaults to None."""
        event = EventInDB(**self._valid_doc())
        assert event.updated_at is None

    def test_populate_by_name_with_alias(self):
        """Model accepts _id alias directly."""
        doc = self._valid_doc()
        event = EventInDB(**doc)
        assert event.id is not None

    def test_speakers_list_stored(self):
        """Speakers list with Speaker objects stored correctly."""
        doc = self._valid_doc()
        doc["speakers"] = [
            {"name": "Jane Doe", "title": "Engineer", "company": "Google"}
        ]
        event = EventInDB(**doc)
        assert len(event.speakers) == 1
        assert event.speakers[0].name == "Jane Doe"

    def test_backward_compat_defaults_without_new_fields(self):
        """Old documents without tags/registration_form_url/event_type still validate."""
        doc = {
            "_id": ObjectId("507f1f77bcf86cd799439011"),
            "title": "Legacy Event",
            "description": "An old event.",
            "date": datetime(2025, 11, 15, 10, 0, 0, tzinfo=timezone.utc),
            "place": "Somewhere",
            "speakers": [],
            "image_url": None,
            "created_at": datetime(2025, 1, 1, 0, 0, 0, tzinfo=timezone.utc),
            "updated_at": None,
        }
        event = EventInDB(**doc)
        assert event.tags == []
        assert event.registration_form_url is None
        assert event.event_type == "general"


class TestEventResponse:
    """Tests for EventResponse model."""

    def _make_db_event(self, **kwargs) -> EventInDB:
        defaults = {
            "_id": ObjectId("507f1f77bcf86cd799439011"),
            "title": "GDG DevFest 2025",
            "description": "Annual developer festival.",
            "date": datetime(2025, 11, 15, 10, 0, 0, tzinfo=timezone.utc),
            "place": "Yaşar University",
            "speakers": [],
            "image_url": None,
            "tags": ["devfest"],
            "registration_form_url": "https://forms.example.com/register",
            "event_type": "conference",
            "created_at": datetime(2025, 1, 1, 0, 0, 0, tzinfo=timezone.utc),
            "updated_at": None,
        }
        defaults.update(kwargs)
        return EventInDB(**defaults)

    def test_from_db_maps_all_fields(self):
        """from_db() correctly maps all fields from EventInDB."""
        db_event = self._make_db_event(
            updated_at=datetime(2025, 2, 1, 0, 0, 0, tzinfo=timezone.utc)
        )
        response = EventResponse.from_db(db_event)
        assert response.id == "507f1f77bcf86cd799439011"
        assert response.title == "GDG DevFest 2025"
        assert response.description == "Annual developer festival."
        assert response.place == "Yaşar University"
        assert response.speakers == []
        assert response.image_url is None
        assert response.tags == ["devfest"]
        assert response.registration_form_url == "https://forms.example.com/register"
        assert response.event_type == "conference"
        assert response.created_at == datetime(2025, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
        assert response.updated_at == datetime(2025, 2, 1, 0, 0, 0, tzinfo=timezone.utc)

    def test_id_is_string(self):
        """Response id is a string, not ObjectId."""
        response = EventResponse.from_db(self._make_db_event())
        assert isinstance(response.id, str)
        assert response.id == "507f1f77bcf86cd799439011"

    def test_speakers_list_preserved(self):
        """Speakers list is preserved in response."""
        db_event = self._make_db_event(
            speakers=[{"name": "Jane Doe", "title": "Engineer", "company": "Google"}]
        )
        response = EventResponse.from_db(db_event)
        assert len(response.speakers) == 1
        assert response.speakers[0].name == "Jane Doe"
        assert response.speakers[0].title == "Engineer"
        assert response.speakers[0].company == "Google"

    def test_image_url_none_handled(self):
        """image_url=None is preserved in response."""
        response = EventResponse.from_db(self._make_db_event(image_url=None))
        assert response.image_url is None

    def test_json_serialization(self):
        """Response serializes to JSON without errors."""
        db_event = self._make_db_event(
            speakers=[{"name": "Jane Doe", "title": "Engineer", "company": "Google"}]
        )
        response = EventResponse.from_db(db_event)
        json_data = response.model_dump_json(by_alias=True)
        assert "507f1f77bcf86cd799439011" in json_data
        assert "GDG DevFest 2025" in json_data
        assert "Jane Doe" in json_data

    def test_serialization_alias_type(self):
        """event_type serializes as 'type' in JSON output."""
        db_event = self._make_db_event(event_type="workshop")
        response = EventResponse.from_db(db_event)
        json_data = response.model_dump(by_alias=True)
        assert "type" in json_data
        assert json_data["type"] == "workshop"
        assert "event_type" not in json_data

    def test_from_db_with_default_event_type(self):
        """from_db maps default event_type from legacy documents."""
        db_event = self._make_db_event(event_type="general", tags=[])
        response = EventResponse.from_db(db_event)
        assert response.event_type == "general"
        assert response.tags == []


class TestDatetimeUtcNormalization:
    """Tests that event datetimes are always normalized to UTC (issue #147)."""

    _base = {
        "title": "GDG DevFest 2025",
        "description": "Annual developer festival.",
        "place": "Yaşar University",
        "event_type": "conference",
    }

    def _db_doc(self, **kwargs) -> dict:
        doc = {
            "_id": ObjectId("507f1f77bcf86cd799439011"),
            **self._base,
            "date": datetime(2099, 11, 15, 10, 0, 0),
            "created_at": datetime(2025, 1, 1, 0, 0, 0),
            "updated_at": datetime(2025, 1, 2, 0, 0, 0),
        }
        doc.update(kwargs)
        return doc

    def test_event_create_naive_date_becomes_utc(self):
        """Naive date on EventCreate is interpreted as UTC."""
        event = EventCreate(**self._base, date=datetime(2099, 11, 15, 10, 0, 0))
        assert event.date == datetime(2099, 11, 15, 10, 0, 0, tzinfo=timezone.utc)
        assert event.date.utcoffset() == timedelta(0)

    def test_event_create_offset_date_converted_to_utc(self):
        """+03:00 date on EventCreate is converted to UTC, not just kept equal."""
        event = EventCreate(**self._base, date="2099-11-15T13:00:00+03:00")
        assert event.date == datetime(2099, 11, 15, 10, 0, 0, tzinfo=timezone.utc)
        assert event.date.utcoffset() == timedelta(0)

    def test_event_update_naive_date_becomes_utc(self):
        """Naive date on EventUpdate is interpreted as UTC."""
        update = EventUpdate(date=datetime(2099, 11, 15, 10, 0, 0))
        assert update.date == datetime(2099, 11, 15, 10, 0, 0, tzinfo=timezone.utc)
        assert update.date.utcoffset() == timedelta(0)

    def test_event_update_offset_date_converted_to_utc(self):
        """+03:00 date on EventUpdate is converted to UTC."""
        update = EventUpdate(date="2099-11-15T13:00:00+03:00")
        assert update.date == datetime(2099, 11, 15, 10, 0, 0, tzinfo=timezone.utc)
        assert update.date.utcoffset() == timedelta(0)

    def test_event_update_without_date_stays_none(self):
        """EventUpdate without a date keeps date as None."""
        update = EventUpdate(title="New Title")
        assert update.date is None

    def test_event_in_db_naive_datetimes_become_utc(self):
        """Naive datetimes from MongoDB become timezone-aware UTC."""
        event = EventInDB(**self._db_doc())
        for value in (event.date, event.created_at, event.updated_at):
            assert value.tzinfo is not None
            assert value.utcoffset() == timedelta(0)
        assert event.date == datetime(2099, 11, 15, 10, 0, 0, tzinfo=timezone.utc)

    def test_event_in_db_offset_datetimes_converted_to_utc(self):
        """Offset-aware datetimes on EventInDB are converted to UTC."""
        tz = timezone(timedelta(hours=3))
        event = EventInDB(
            **self._db_doc(
                date=datetime(2099, 11, 15, 13, 0, 0, tzinfo=tz),
                created_at=datetime(2025, 1, 1, 3, 0, 0, tzinfo=tz),
                updated_at=datetime(2025, 1, 2, 3, 0, 0, tzinfo=tz),
            )
        )
        for value in (event.date, event.created_at, event.updated_at):
            assert value.utcoffset() == timedelta(0)
        assert event.created_at == datetime(2025, 1, 1, 0, 0, 0, tzinfo=timezone.utc)

    def test_event_in_db_updated_at_none_stays_none(self):
        """EventInDB keeps updated_at as None when absent."""
        event = EventInDB(**self._db_doc(updated_at=None))
        assert event.updated_at is None
