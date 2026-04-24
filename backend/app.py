import sqlite3
import os
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

DATABASE = os.path.join(os.path.dirname(__file__), 'database.db')
SCHEMA = os.path.join(os.path.dirname(__file__), 'schema.sql')

def get_db_connection():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    if not os.path.exists(DATABASE):
        with app.app_context():
            conn = get_db_connection()
            with open(SCHEMA, 'r') as f:
                conn.executescript(f.read())
            conn.commit()
            conn.close()
            print("Initialized the database.")

@app.route('/api/attendance', methods=['POST'])
def add_attendance():
    data = request.json
    finger_id = data.get('fingerId')
    device_name = data.get('deviceName', 'Unknown Device')
    
    conn = get_db_connection()
    user = conn.execute('SELECT * FROM users WHERE finger_id = ?', (finger_id,)).fetchone()
    
    if user:
        status = "GRANTED"
        full_name = user['full_name']
        user_id = user['id']
        message = f"{full_name} scanned fingerprint"
        success = True
    else:
        status = "DENIED"
        full_name = None
        user_id = None
        message = "Unknown fingerprint"
        success = False
        
    conn.execute(
        'INSERT INTO attendance_logs (user_id, finger_id, device_name, status) VALUES (?, ?, ?, ?)',
        (user_id, finger_id, device_name, status)
    )
    conn.commit()
    conn.close()
    
    return jsonify({
        "success": success,
        "status": status,
        "fullName": full_name,
        "message": message
    }), 200

@app.route('/api/attendance', methods=['GET'])
def get_attendance():
    conn = get_db_connection()
    logs = conn.execute('''
        SELECT a.id, a.finger_id, a.device_name, a.status, a.created_at, u.full_name
        FROM attendance_logs a
        LEFT JOIN users u ON a.user_id = u.id
        ORDER BY a.created_at DESC
        LIMIT 100
    ''').fetchall()
    conn.close()
    
    return jsonify([dict(log) for log in logs]), 200

@app.route('/api/users', methods=['GET'])
def get_users():
    conn = get_db_connection()
    users = conn.execute('SELECT * FROM users ORDER BY created_at DESC').fetchall()
    conn.close()
    return jsonify([dict(u) for u in users]), 200

@app.route('/api/users', methods=['POST'])
def add_user():
    data = request.json
    full_name = data.get('fullName')
    finger_id = data.get('fingerId')
    role = data.get('role', 'User')
    
    conn = get_db_connection()
    try:
        conn.execute('INSERT INTO users (full_name, finger_id, role) VALUES (?, ?, ?)',
                     (full_name, finger_id, role))
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({"error": "Finger ID already exists"}), 400
        
    conn.close()
    return jsonify({"success": True, "message": "User added"}), 201

if __name__ == '__main__':
    init_db()
    app.run(host='0.0.0.0', port=5000, debug=True)
