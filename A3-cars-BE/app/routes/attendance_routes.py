from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, verify_jwt_in_request
from datetime import datetime, date
from sqlalchemy import and_, func
from app import db
from app.models import Attendance, Employee, HRConfig
import logging

from flask_cors import CORS

attendance_bp = Blueprint('attendance', __name__)
logger = logging.getLogger(__name__)


@attendance_bp.route('/check-in', methods=['POST'])
def check_in():
    try:
        data = request.get_json() or {}
        current_user_id = None
        try:
            verify_jwt_in_request(optional=True)
            current_user_id = get_jwt_identity()
        except:
            pass
        
        employee = None
        if 'employee_id' in data:
            employee = Employee.query.get(data['employee_id'])
        elif 'email' in data:
            employee = Employee.query.filter_by(email=data['email']).first()
        elif current_user_id:
            employee = Employee.query.filter_by(id=current_user_id).first()
        
        if not employee:
            all_employees = Employee.query.all()
            return jsonify({
                'error': 'Employee not found. Please provide employee_id or email in request body.',
                'debug_employees_count': len(all_employees),
                'received_data': data
            }), 404
        
        today = date.today()
        existing_attendance = Attendance.query.filter(
            and_(Attendance.employee_id == employee.id, Attendance.date == today)
        ).first()
        
        if existing_attendance and existing_attendance.check_in_time:
            return jsonify({'error': 'Already checked in today'}), 400
        
        if existing_attendance:
            attendance = existing_attendance
            attendance.check_in_time = datetime.now()
            attendance.status = 'present'
        else:
            attendance = Attendance(
                employee_id=employee.id,
                date=today,
                check_in_time=datetime.now(),
                status='present'
            )
            db.session.add(attendance)
        
        db.session.commit()
        return jsonify({'message': 'Check-in successful', 'data': attendance.to_dict()}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f"Internal server error: {str(e)}"}), 500


@attendance_bp.route('/check-out', methods=['PUT'])
def check_out():
    try:
        data = request.get_json() or {}
        current_user_id = None
        try:
            verify_jwt_in_request(optional=True)
            current_user_id = get_jwt_identity()
        except:
            pass
        
        employee = None
        if 'employee_id' in data:
            employee = Employee.query.get(data['employee_id'])
        elif 'email' in data:
            employee = Employee.query.filter_by(email=data['email']).first()
        elif current_user_id:
            employee = Employee.query.filter_by(id=current_user_id).first()
        
        if not employee:
            return jsonify({'error': 'Employee not found.'}), 404
        
        today = date.today()
        attendance = Attendance.query.filter(
            and_(Attendance.employee_id == employee.id, Attendance.date == today)
        ).first()
        
        if not attendance or not attendance.check_in_time:
            return jsonify({'error': 'No check-in record found for today'}), 404
        if attendance.check_out_time:
            return jsonify({'error': 'Already checked out today'}), 400
        
        attendance.check_out_time = datetime.now()
        if attendance.check_in_time and attendance.check_out_time:
            time_diff = attendance.check_out_time - attendance.check_in_time
            attendance.total_hours = round(time_diff.total_seconds() / 3600, 2)
            if attendance.total_hours > 8:
                attendance.overtime = round(attendance.total_hours - 8, 2)
        
        attendance.status = 'present'
        db.session.commit()
        return jsonify({'message': 'Check-out successful', 'data': attendance.to_dict()}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@attendance_bp.route('/today', methods=['GET'])
def get_today_attendance():
    try:
        current_user_id = None
        try:
            verify_jwt_in_request(optional=True)
            current_user_id = get_jwt_identity()
        except:
            pass
        
        employee_id = request.args.get('employee_id')
        if employee_id:
            employee = Employee.query.get(employee_id)
        elif current_user_id:
            employee = Employee.query.filter_by(id=current_user_id).first()
        else:
            return jsonify({'error': 'Please provide employee_id'}), 400
        
        if not employee:
            return jsonify({'error': 'Employee not found'}), 404
        
        today = date.today()
        attendance = Attendance.query.filter(
            and_(Attendance.employee_id == employee.id, Attendance.date == today)
        ).first()
        
        if attendance:
            return jsonify(attendance.to_dict()), 200
        else:
            return jsonify({
                'employee_id': employee.id,
                'employee_name': employee.full_name,
                'date': today.isoformat(),
                'check_in_time': None,
                'check_out_time': None,
                'status': 'not_started',
                'total_hours': 0
            }), 200
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@attendance_bp.route('/history', methods=['GET'])
def get_attendance_history():
    try:
        current_user_id = None
        try:
            verify_jwt_in_request(optional=True)
            current_user_id = get_jwt_identity()
        except:
            pass
        
        employee_id = request.args.get('employee_id')
        if employee_id:
            employee = Employee.query.get(employee_id)
        elif current_user_id:
            employee = Employee.query.filter_by(id=current_user_id).first()
        else:
            return jsonify({'error': 'Please provide employee_id'}), 400
        
        if not employee:
            return jsonify({'error': 'Employee not found'}), 404
        
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        limit = request.args.get('limit', 30, type=int)
        
        query = Attendance.query.filter(Attendance.employee_id == employee.id)
        if start_date:
            query = query.filter(Attendance.date >= start_date)
        if end_date:
            query = query.filter(Attendance.date <= end_date)
        
        attendances = query.order_by(Attendance.date.desc()).limit(limit).all()
        
        return jsonify({
            'attendances': [a.to_dict() for a in attendances],
            'summary': {
                'total_days': len(attendances),
                'present': sum(1 for a in attendances if a.status == 'present'),
                'absent': sum(1 for a in attendances if a.status == 'absent'),
                'total_hours': round(sum(a.total_hours or 0 for a in attendances), 2),
                'total_overtime': round(sum(a.overtime or 0 for a in attendances), 2)
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@attendance_bp.route('/monthly-summary', methods=['GET'])
def get_monthly_summary():
    try:
        current_user_id = None
        try:
            verify_jwt_in_request(optional=True)
            current_user_id = get_jwt_identity()
        except:
            pass
        
        employee_id = request.args.get('employee_id')
        if employee_id:
            employee = Employee.query.get(employee_id)
        elif current_user_id:
            employee = Employee.query.filter_by(id=current_user_id).first()
        else:
            return jsonify({'error': 'Please provide employee_id'}), 400
        
        if not employee:
            return jsonify({'error': 'Employee not found'}), 404
        
        year = request.args.get('year', datetime.now().year, type=int)
        month = request.args.get('month', datetime.now().month, type=int)
        
        attendances = Attendance.query.filter(
            and_(
                Attendance.employee_id == employee.id,
                func.strftime('%Y', Attendance.date) == str(year),
                func.strftime('%m', Attendance.date) == f'{month:02d}'
            )
        ).all()
        
        total_days = len(attendances)
        present_days = sum(1 for a in attendances if a.status == 'present')
        
        return jsonify({
            'year': year,
            'month': month,
            'statistics': {
                'total_days': total_days,
                'present': present_days,
                'absent': sum(1 for a in attendances if a.status == 'absent'),
                'attendance_rate': round((present_days / total_days * 100) if total_days > 0 else 0, 2),
                'total_hours': round(sum(a.total_hours or 0 for a in attendances), 2)
            },
            'attendances': [a.to_dict() for a in attendances]
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@attendance_bp.route('/employees', methods=['GET'])
def get_employees():
    try:
        employees = Employee.query.all()
        return jsonify({
            'total_employees': len(employees),
            'employees': [{
                'id': e.id,
                'employee_id': e.employee_id,
                'full_name': e.full_name,
                'email': e.email,
                'department': e.department,
                'designation': e.designation
            } for e in employees]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@attendance_bp.route('/update/<int:attendance_id>', methods=['PUT'])
def update_attendance(attendance_id):
    try:
        data = request.get_json()
        attendance = Attendance.query.get(attendance_id)
        if not attendance:
            return jsonify({'error': 'Attendance record not found'}), 404
        
        if 'check_in_time' in data:
            attendance.check_in_time = datetime.fromisoformat(data['check_in_time'])
        if 'check_out_time' in data:
            attendance.check_out_time = datetime.fromisoformat(data['check_out_time'])
        if 'status' in data:
            attendance.status = data['status']
        if 'notes' in data:
            attendance.notes = data['notes']
        
        if attendance.check_in_time and attendance.check_out_time:
            time_diff = attendance.check_out_time - attendance.check_in_time
            attendance.total_hours = round(time_diff.total_seconds() / 3600, 2)
            if attendance.total_hours > 8:
                attendance.overtime = round(attendance.total_hours - 8, 2)
        
        db.session.commit()
        return jsonify({'message': 'Attendance updated successfully', 'data': attendance.to_dict()}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@attendance_bp.route('/monthly-list', methods=['GET'])
def list_monthly_attendance():
    try:
        month = request.args.get('month', datetime.now().month, type=int)
        year = request.args.get('year', datetime.now().year, type=int)
        
        employees = Employee.query.all()
        results = []
        
        for emp in employees:
            attendances = Attendance.query.filter(
                Attendance.employee_id == emp.id,
                func.strftime('%m', Attendance.date) == f'{month:02d}',
                func.strftime('%Y', Attendance.date) == str(year)
            ).all()
            
            present = sum(1 for a in attendances if a.status == 'present')
            leave = sum(1 for a in attendances if a.status == 'leave')
            paid_leave = sum(1 for a in attendances if a.status == 'paid_leave')
            half_day = sum(1 for a in attendances if a.status == 'half_day')
            absent = sum(1 for a in attendances if a.status == 'absent')
            effective_days = present + paid_leave + (half_day * 0.5)
            
            results.append({
                'employee_id': emp.id,
                'employee_name': emp.full_name,
                'present': present,
                'leave': leave,
                'paid_leave': paid_leave,
                'half_day': half_day,
                'absent': absent,
                'effective_days': effective_days
            })
            
        return jsonify(results), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@attendance_bp.route('/list', methods=['GET'])
def list_attendance():
    try:
        date_str = request.args.get('date')
        target_date = datetime.strptime(date_str, '%Y-%m-%d').date() if date_str else date.today()
            
        employees = Employee.query.all()
        results = []
        
        for emp in employees:
            attendance = Attendance.query.filter_by(employee_id=emp.id, date=target_date).first()
            if not attendance:
                attendance = Attendance(employee_id=emp.id, date=target_date, status='present')
                attendance.employee = emp
                db.session.add(attendance)
                db.session.flush()
            results.append(attendance.to_dict())
            
        db.session.commit()
        return jsonify(results), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@attendance_bp.route('/get-config', methods=['GET'])
def get_attendance_config():
    try:
        month = request.args.get('month', datetime.now().month, type=int)
        year = request.args.get('year', datetime.now().year, type=int)
        config = HRConfig.query.filter_by(month=month, year=year).first()
        if not config:
            return jsonify({'month': month, 'year': year, 'working_days': 22}), 200
        return jsonify(config.to_dict()), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@attendance_bp.route('/set-config', methods=['POST'])
def set_attendance_config():
    try:
        data = request.get_json()
        month = data.get('month')
        year = data.get('year')
        working_days = data.get('working_days', 22)
        
        if not month or not year:
            return jsonify({'error': 'Month and year required'}), 400
            
        config = HRConfig.query.filter_by(month=month, year=year).first()
        if config:
            config.working_days = working_days
        else:
            config = HRConfig(month=month, year=year, working_days=working_days)
            db.session.add(config)
            
        db.session.commit()
        return jsonify(config.to_dict()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500
