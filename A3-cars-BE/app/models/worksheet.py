from datetime import datetime
from app import db


class Worksheet(db.Model):
    __tablename__ = 'worksheets'

    id = db.Column(db.Integer, primary_key=True)
    sl_no = db.Column(db.String(50), unique=True, nullable=False)
    vehicle_no = db.Column(db.String(100), nullable=False)
    model = db.Column(db.String(120), default='')
    rc = db.Column(db.Boolean, default=False)
    noc = db.Column(db.Boolean, default=False)
    intl = db.Column(db.Boolean, default=False)
    dealer = db.Column(db.String(150), default='')
    phone_no = db.Column(db.String(50), default='')
    date = db.Column(db.String(50), default='')
    mechanic_name = db.Column(db.String(120), default='')
    intl_checker = db.Column(db.String(120), default='')
    total_amount = db.Column(db.Float, default=0.0)
    expenses_total = db.Column(db.Float, default=0.0)
    notes = db.Column(db.Text, default='')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    items = db.relationship(
        'WorksheetItem',
        backref='worksheet',
        lazy=True,
        cascade='all, delete-orphan',
        order_by='WorksheetItem.sort_order'
    )
    expenses = db.relationship(
        'WorksheetExpense',
        backref='worksheet',
        lazy=True,
        cascade='all, delete-orphan',
        order_by='WorksheetExpense.sort_order'
    )

    def to_dict(self):
        return {
            'id': self.id,
            'sl_no': self.sl_no,
            'vehicle_no': self.vehicle_no,
            'model': self.model,
            'rc': bool(self.rc),
            'noc': bool(self.noc),
            'intl': bool(self.intl),
            'dealer': self.dealer,
            'phone_no': self.phone_no,
            'date': self.date,
            'mechanic_name': self.mechanic_name,
            'intl_checker': self.intl_checker,
            'total_amount': float(self.total_amount or 0.0),
            'expenses_total': float(self.expenses_total or 0.0),
            'grand_total': round(float(self.total_amount or 0.0) + float(self.expenses_total or 0.0), 2),
            'notes': self.notes or '',
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'items': [item.to_dict() for item in self.items],
            'expenses': [exp.to_dict() for exp in self.expenses],
        }


class WorksheetItem(db.Model):
    __tablename__ = 'worksheet_items'

    id = db.Column(db.Integer, primary_key=True)
    worksheet_id = db.Column(db.Integer, db.ForeignKey('worksheets.id'), nullable=False)
    spares_and_work = db.Column(db.String(200), nullable=False)
    price = db.Column(db.Float, default=0.0)
    lathe_and_labour_works = db.Column(db.String(200), default='')
    pop_status = db.Column(db.String(50), default='')
    extra_note = db.Column(db.String(150), default='')
    is_predefined = db.Column(db.Boolean, default=False)
    sort_order = db.Column(db.Integer, default=0)

    def to_dict(self):
        return {
            'id': self.id,
            'worksheet_id': self.worksheet_id,
            'spares_and_work': self.spares_and_work,
            'price': float(self.price or 0.0),
            'lathe_and_labour_works': self.lathe_and_labour_works or '',
            'pop_status': self.pop_status or '',
            'extra_note': self.extra_note or '',
            'is_predefined': bool(self.is_predefined),
            'sort_order': self.sort_order,
        }


class WorksheetExpense(db.Model):
    __tablename__ = 'worksheet_expenses'

    id = db.Column(db.Integer, primary_key=True)
    worksheet_id = db.Column(db.Integer, db.ForeignKey('worksheets.id'), nullable=False)
    description = db.Column(db.String(200), nullable=False)
    amount = db.Column(db.Float, default=0.0)
    remarks = db.Column(db.String(200), default='')
    sort_order = db.Column(db.Integer, default=0)

    def to_dict(self):
        return {
            'id': self.id,
            'worksheet_id': self.worksheet_id,
            'description': self.description,
            'amount': float(self.amount or 0.0),
            'remarks': self.remarks or '',
            'sort_order': self.sort_order,
        }

