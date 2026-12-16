# models/company_settings.py

from app import db
from datetime import datetime


class CompanySettings(db.Model):
    __tablename__ = "company_settings"

    id = db.Column(db.Integer, primary_key=True)

    # YES / NO
    working_saturday = db.Column(
        db.String(10),
        nullable=False,
        default="NO"
    )

    working_sunday = db.Column(
        db.String(10),
        nullable=False,
        default="NO"
    )

    # Example: Mon-Fri / Mon-Sat
    working_days = db.Column(
        db.String(50),
        nullable=False,
        default="Mon-Fri"
    )

    created_at = db.Column(
        db.DateTime,
        default=datetime.utcnow
    )

    updated_at = db.Column(
        db.DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )

    def to_dict(self):
        return {
            "id": self.id,
            "working_saturday": self.working_saturday,
            "working_sunday": self.working_sunday,
            "working_days": self.working_days,
        }