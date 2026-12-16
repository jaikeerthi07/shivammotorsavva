from flask import Blueprint, request, jsonify
from sqlalchemy import or_, text
from app import db
from app.models.worksheet import Worksheet, WorksheetItem, WorksheetExpense

worksheet_bp = Blueprint('worksheet_bp', __name__)
_schema_checked = False


def _ensure_worksheet_expenses_schema():
    """Ensure worksheets.expenses_total column and worksheet_expenses table exist."""
    global _schema_checked
    if _schema_checked:
        return
    WorksheetExpense.__table__.create(db.engine, checkfirst=True)
    cols = [
        row[1]
        for row in db.session.execute(text("PRAGMA table_info(worksheets)")).fetchall()
    ]
    if 'expenses_total' not in cols:
        db.session.execute(
            text("ALTER TABLE worksheets ADD COLUMN expenses_total FLOAT DEFAULT 0.0")
        )
        db.session.commit()
    _schema_checked = True


@worksheet_bp.before_app_request
def _init_worksheet_schema():
    _ensure_worksheet_expenses_schema()


def _save_worksheet_expenses(worksheet_id, expenses_data):
    """Persist expense rows for a worksheet and return the total expenses amount."""
    expenses_total = 0.0
    for idx, exp in enumerate(expenses_data):
        if not isinstance(exp, dict):
            continue
        desc = _safe_str(exp.get('description'), 200)
        amount = _safe_float(exp.get('amount'), 0.0)
        remarks = _safe_str(exp.get('remarks'), 200)
        if not desc and amount == 0.0 and not remarks:
            continue
        if not desc:
            desc = 'Expense'
        expenses_total += amount
        db.session.add(WorksheetExpense(
            worksheet_id=worksheet_id,
            description=desc,
            amount=amount,
            remarks=remarks,
            sort_order=idx,
        ))
    return round(expenses_total, 2)


def _safe_float(val, default=0.0):
    if val is None or val == '':
        return default
    try:
        parsed = float(val)
        return parsed if parsed >= 0 else default
    except (TypeError, ValueError):
        return default


def _safe_str(val, max_len=200):
    if val is None:
        return ''
    return str(val).strip()[:max_len]


def _next_sl_no():
    last = Worksheet.query.order_by(Worksheet.id.desc()).first()
    next_num = (last.id + 1) if last else 1
    return f"WS-{next_num:03d}"


@worksheet_bp.route('/worksheets/next-sl', methods=['GET'])
def get_next_sl_no():
    return jsonify({'sl_no': _next_sl_no()}), 200


@worksheet_bp.route('/worksheets', methods=['GET'])
def list_worksheets():
    try:
        search = _safe_str(request.args.get('search', ''), 100)
        query = Worksheet.query
        if search:
            like = f"%{search}%"
            query = query.filter(
                or_(
                    Worksheet.sl_no.ilike(like),
                    Worksheet.vehicle_no.ilike(like),
                    Worksheet.model.ilike(like),
                    Worksheet.dealer.ilike(like),
                    Worksheet.phone_no.ilike(like),
                    Worksheet.mechanic_name.ilike(like),
                )
            )
        worksheets = query.order_by(Worksheet.id.desc()).all()
        return jsonify({'worksheets': [w.to_dict() for w in worksheets]}), 200
    except Exception:
        return jsonify({'error': 'Failed to fetch worksheets'}), 500


@worksheet_bp.route('/worksheets/<int:worksheet_id>', methods=['GET'])
def get_worksheet(worksheet_id):
    ws = Worksheet.query.get(worksheet_id)
    if not ws:
        return jsonify({'error': 'Worksheet not found'}), 404
    return jsonify({'worksheet': ws.to_dict()}), 200


@worksheet_bp.route('/worksheets', methods=['POST'])
def create_worksheet():
    try:
        data = request.get_json(silent=True) or {}
        vehicle_no = _safe_str(data.get('vehicle_no'), 100)
        if not vehicle_no:
            return jsonify({'error': 'Vehicle number is required'}), 400

        sl_no = _safe_str(data.get('sl_no'), 50) or _next_sl_no()
        if Worksheet.query.filter_by(sl_no=sl_no).first():
            return jsonify({'error': 'Worksheet serial number already exists'}), 409

        items_data = data.get('items', [])
        if not isinstance(items_data, list):
            return jsonify({'error': 'Invalid items format'}), 400

        expenses_data = data.get('expenses', [])
        if not isinstance(expenses_data, list):
            return jsonify({'error': 'Invalid expenses format'}), 400

        total_amount = 0.0
        ws = Worksheet(
            sl_no=sl_no,
            vehicle_no=vehicle_no,
            model=_safe_str(data.get('model'), 120),
            rc=bool(data.get('rc', False)),
            noc=bool(data.get('noc', False)),
            intl=bool(data.get('intl', False)),
            dealer=_safe_str(data.get('dealer'), 150),
            phone_no=_safe_str(data.get('phone_no'), 50),
            date=_safe_str(data.get('date'), 50),
            mechanic_name=_safe_str(data.get('mechanic_name'), 120),
            intl_checker=_safe_str(data.get('intl_checker'), 120),
            notes=_safe_str(data.get('notes'), 1000),
        )
        db.session.add(ws)
        db.session.flush()

        for idx, item in enumerate(items_data):
            if not isinstance(item, dict):
                continue
            spares = _safe_str(item.get('spares_and_work'), 200)
            if not spares:
                continue
            price = _safe_float(item.get('price'), 0.0)
            total_amount += price
            ws_item = WorksheetItem(
                worksheet_id=ws.id,
                spares_and_work=spares,
                price=price,
                lathe_and_labour_works=_safe_str(item.get('lathe_and_labour_works'), 200),
                pop_status=_safe_str(item.get('pop_status'), 50),
                extra_note=_safe_str(item.get('extra_note'), 150),
                is_predefined=bool(item.get('is_predefined', False)),
                sort_order=idx,
            )
            db.session.add(ws_item)

        ws.total_amount = round(total_amount, 2)
        ws.expenses_total = _save_worksheet_expenses(ws.id, expenses_data)
        db.session.commit()
        return jsonify({'message': 'Worksheet created successfully', 'worksheet': ws.to_dict()}), 201
    except Exception:
        db.session.rollback()
        return jsonify({'error': 'Failed to create worksheet'}), 500


@worksheet_bp.route('/worksheets/<int:worksheet_id>', methods=['PUT'])
def update_worksheet(worksheet_id):
    try:
        ws = Worksheet.query.get(worksheet_id)
        if not ws:
            return jsonify({'error': 'Worksheet not found'}), 404

        data = request.get_json(silent=True) or {}
        vehicle_no = _safe_str(data.get('vehicle_no'), 100)
        if not vehicle_no:
            return jsonify({'error': 'Vehicle number is required'}), 400

        new_sl = _safe_str(data.get('sl_no'), 50) or ws.sl_no
        if new_sl != ws.sl_no and Worksheet.query.filter_by(sl_no=new_sl).first():
            return jsonify({'error': 'Worksheet serial number already exists'}), 409

        items_data = data.get('items', [])
        if not isinstance(items_data, list):
            return jsonify({'error': 'Invalid items format'}), 400

        expenses_data = data.get('expenses', [])
        if not isinstance(expenses_data, list):
            return jsonify({'error': 'Invalid expenses format'}), 400

        ws.sl_no = new_sl
        ws.vehicle_no = vehicle_no
        ws.model = _safe_str(data.get('model'), 120)
        ws.rc = bool(data.get('rc', False))
        ws.noc = bool(data.get('noc', False))
        ws.intl = bool(data.get('intl', False))
        ws.dealer = _safe_str(data.get('dealer'), 150)
        ws.phone_no = _safe_str(data.get('phone_no'), 50)
        ws.date = _safe_str(data.get('date'), 50)
        ws.mechanic_name = _safe_str(data.get('mechanic_name'), 120)
        ws.intl_checker = _safe_str(data.get('intl_checker'), 120)
        ws.notes = _safe_str(data.get('notes'), 1000)

        WorksheetItem.query.filter_by(worksheet_id=ws.id).delete()
        WorksheetExpense.query.filter_by(worksheet_id=ws.id).delete()
        total_amount = 0.0
        for idx, item in enumerate(items_data):
            if not isinstance(item, dict):
                continue
            spares = _safe_str(item.get('spares_and_work'), 200)
            if not spares:
                continue
            price = _safe_float(item.get('price'), 0.0)
            total_amount += price
            db.session.add(WorksheetItem(
                worksheet_id=ws.id,
                spares_and_work=spares,
                price=price,
                lathe_and_labour_works=_safe_str(item.get('lathe_and_labour_works'), 200),
                pop_status=_safe_str(item.get('pop_status'), 50),
                extra_note=_safe_str(item.get('extra_note'), 150),
                is_predefined=bool(item.get('is_predefined', False)),
                sort_order=idx,
            ))

        ws.total_amount = round(total_amount, 2)
        ws.expenses_total = _save_worksheet_expenses(ws.id, expenses_data)
        db.session.commit()
        return jsonify({'message': 'Worksheet updated successfully', 'worksheet': ws.to_dict()}), 200
    except Exception:
        db.session.rollback()
        return jsonify({'error': 'Failed to update worksheet'}), 500


@worksheet_bp.route('/worksheets/<int:worksheet_id>', methods=['DELETE'])
def delete_worksheet(worksheet_id):
    try:
        ws = Worksheet.query.get(worksheet_id)
        if not ws:
            return jsonify({'error': 'Worksheet not found'}), 404
        db.session.delete(ws)
        db.session.commit()
        return jsonify({'message': 'Worksheet deleted successfully'}), 200
    except Exception:
        db.session.rollback()
        return jsonify({'error': 'Failed to delete worksheet'}), 500

