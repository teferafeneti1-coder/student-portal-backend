from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash

app = Flask(__name__)
CORS(app)

app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///students.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db = SQLAlchemy(app)


class Student(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    year = db.Column(db.String(20), nullable=False)
    department = db.Column(db.String(120), nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "username": self.username,
            "year": self.year,
            "department": self.department,
        }


with app.app_context():
    db.create_all()


@app.get("/api/students")
def list_students():
    students = Student.query.order_by(Student.id.desc()).all()
    return jsonify({"students": [s.to_dict() for s in students]}), 200


@app.post("/api/students")
def create_student():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""
    year = (data.get("year") or "").strip()
    department = (data.get("department") or "").strip()

    if not all([username, password, year, department]):
        return jsonify({"error": "Username, password, year, and department are required."}), 400

    if Student.query.filter_by(username=username).first():
        return jsonify({"error": f"Username '{username}' is already registered."}), 409

    student = Student(
        username=username,
        password_hash=generate_password_hash(password),
        year=year,
        department=department,
    )
    db.session.add(student)
    db.session.commit()
    return jsonify({"student": student.to_dict()}), 201


@app.put("/api/students/<int:student_id>")
def update_student(student_id):
    student = Student.query.get(student_id)
    if not student:
        return jsonify({"error": "Student not found."}), 404

    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    password = data.get("password")
    year = (data.get("year") or "").strip()
    department = (data.get("department") or "").strip()

    if not all([username, year, department]):
        return jsonify({"error": "Username, year, and department are required."}), 400

    existing = Student.query.filter_by(username=username).first()
    if existing and existing.id != student.id:
        return jsonify({"error": f"Username '{username}' is already taken."}), 409

    student.username = username
    student.year = year
    student.department = department
    if password and password.strip():
        student.password_hash = generate_password_hash(password)

    db.session.commit()
    return jsonify({"student": student.to_dict()}), 200


@app.delete("/api/students/<int:student_id>")
def delete_student(student_id):
    student = Student.query.get(student_id)
    if not student:
        return jsonify({"error": "Student not found."}), 404

    db.session.delete(student)
    db.session.commit()
    return jsonify({"message": "Deleted"}), 200


if __name__ == "__main__":
    app.run(debug=True, port=5000)