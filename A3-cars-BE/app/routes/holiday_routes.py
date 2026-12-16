from flask import Blueprint, request, jsonify
from app import db
from app.models.holiday import Holiday
from datetime import datetime
from app.models.company_settings import CompanySettings

holiday_bp = Blueprint('holiday_bp', __name__)
company_settings_bp = Blueprint('company_settings_bp', __name__)

# ✅ GET ALL HOLIDAYS
@holiday_bp.route('/holidays', methods=['GET'])
def get_holidays():
    holidays = Holiday.query.order_by(Holiday.holiday_date.asc()).all()
    return jsonify([h.to_dict() for h in holidays])


# ✅ CREATE HOLIDAY
@holiday_bp.route('/holidays', methods=['POST'])
def create_holiday():
    data = request.get_json()

    try:
        holiday = Holiday(
            holiday_name=data.get('holiday_name'),
            holiday_date=datetime.strptime(data.get('holiday_date'), '%Y-%m-%d').date(),
            description=data.get('description'),
            company_id=data.get('company_id')
        )

        db.session.add(holiday)
        db.session.commit()

        return jsonify({"message": "Holiday created", "data": holiday.to_dict()}), 201

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ✅ UPDATE HOLIDAY
@holiday_bp.route('/holidays/<int:id>', methods=['PUT'])
def update_holiday(id):
    holiday = Holiday.query.get_or_404(id)
    data = request.get_json()

    try:
        holiday.holiday_name = data.get('holiday_name', holiday.holiday_name)

        if data.get('holiday_date'):
            holiday.holiday_date = datetime.strptime(data.get('holiday_date'), '%Y-%m-%d')

        holiday.description = data.get('description', holiday.description)

        db.session.commit()

        return jsonify({"message": "Holiday updated", "data": holiday.to_dict()})

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ✅ DELETE HOLIDAY
@holiday_bp.route('/holidays/<int:id>', methods=['DELETE'])
def delete_holiday(id):
    holiday = Holiday.query.get_or_404(id)

    try:
        db.session.delete(holiday)
        db.session.commit()

        return jsonify({"message": "Holiday deleted"})

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@company_settings_bp.route("/company-settings", methods=["GET"])
def get_settings():

    settings = CompanySettings.query.first()

    if not settings:
        settings = CompanySettings()
        db.session.add(settings)
        db.session.commit()

    return jsonify(settings.to_dict())


# SAVE / UPDATE SETTINGS
@company_settings_bp.route("/company-settings", methods=["POST"])
def save_settings():

    data = request.json

    settings = CompanySettings.query.first()

    if not settings:
        settings = CompanySettings()

    settings.working_saturday = data.get("working_saturday", "NO")
    settings.working_sunday = data.get("working_sunday", "NO")
    settings.working_days = data.get("working_days", "Mon-Fri")

    db.session.add(settings)
    db.session.commit()

    return jsonify({
        "message": "Settings saved successfully"
    })        