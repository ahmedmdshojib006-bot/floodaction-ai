from datetime import datetime, timezone
from sqlalchemy import Column, Integer, Text, DateTime
from backend.models.database import Base


class DocsState(Base):
    """Stores published and draft /docs pitch deck, visibility schedule, and revision metadata."""
    __tablename__ = "docs_states"

    id = Column(Integer, primary_key=True, index=True)
    published_json = Column(Text, nullable=False)
    draft_json = Column(Text, nullable=True)
    versions_json = Column(Text, nullable=False, default="[]")
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
