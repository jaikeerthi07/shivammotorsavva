import os
import sys

BE_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BE_ROOT not in sys.path:
    sys.path.insert(0, BE_ROOT)

from app import create_app

app = create_app()
