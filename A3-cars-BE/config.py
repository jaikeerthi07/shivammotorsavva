import os
import shutil
from datetime import timedelta


def _get_database_uri():
    if os.environ.get('DATABASE_URL'):
        return os.environ['DATABASE_URL']
    if os.environ.get('VERCEL'):
        tmp_db = '/tmp/m3cars.db'
        if not os.path.exists(tmp_db):
            bundled_db = os.path.join(os.path.dirname(__file__), 'instance', 'm3cars.db')
            if os.path.exists(bundled_db):
                shutil.copy2(bundled_db, tmp_db)
        return f'sqlite:///{tmp_db}'
    return 'sqlite:///m3cars.db'


def _get_upload_folder():
    if os.environ.get('VERCEL'):
        return '/tmp/uploads'
    return os.path.join(os.getcwd(), 'uploads')


class Config:
    SQLALCHEMY_DATABASE_URI = _get_database_uri()
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # File upload configuration
    UPLOAD_FOLDER = _get_upload_folder()
    ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'pdf', 'docx', 'xlsx'}
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16MB max file size
    
    # JWT Configuration
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-this-in-production')
    JWT_TOKEN_LOCATION = ['headers']
    JWT_HEADER_NAME = 'Authorization'
    JWT_HEADER_TYPE = 'Bearer'
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)