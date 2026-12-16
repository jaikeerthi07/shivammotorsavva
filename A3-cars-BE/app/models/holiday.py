from app import db
from datetime import datetime

class Holiday(db.Model):
    __tablename__ = 'holidays'

    id = db.Column(db.Integer, primary_key=True)
    holiday_date = db.Column(db.Date, nullable=False)
    holiday_name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text) 
    company_id = db.Column(db.Integer, db.ForeignKey('companies.id'), nullable=True) 

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "holiday_date": self.holiday_date.isoformat() if self.holiday_date else None,
            "holiday_name": self.holiday_name,
            "description": self.description,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None
        }