from core import db
from models.user import User
from models.schemas import Course
from models.utility import error_log
from models.user_course import UserCourse
from errors.not_found import CourseNotFound

class InvalidCourseID(Exception):
    def __init__(self, id):
        self.message = f"Invalid course_id: {id}."

    def __str__(self):
        return self.message


@error_log
def get_courses():
    return Course.query.all()


@error_log
def get_course(course_id):
    course = Course.query.filter_by(course_id=course_id).first()
    if course is None:
        raise CourseNotFound(course_id)
    return course


@error_log
def get_course_use_tas(course_id):
    course = Course.query.filter_by(course_id=course_id).first()
    if course:
        return course.use_tas
    return None


@error_log
def get_courses_by_admin_id(admin_id):
    return Course.query.filter_by(admin_id=admin_id).all()


@error_log
def create_course(course_data):
    course_data = Course(
        course_number=course_data["course_number"],
        course_name=course_data["course_name"],
        year=course_data["year"],
        term=course_data["term"],
        active=course_data["active"],
        admin_id=course_data["admin_id"],
        use_tas=course_data["use_tas"],
        use_fixed_teams=course_data["use_fixed_teams"],
        time_zone=course_data.get("time_zone")
    )

    db.session.add(course_data)
    db.session.commit()

    return course_data


def load_demo_course():
    """Load demo courses with proper error handling"""
    from models.role import Role
    
    # Ensure Student role exists (role_id=5)
    student_role = Role.query.filter_by(role_id=5).first()
    if not student_role:
        print("ERROR: Student role (id=5) not found. Loading roles first...")
        from models.role import load_existing_roles
        load_existing_roles()
    
    list_of_course_names = [
        {
            "course_number": "CS3523",
            "course_name": "Operating Systems",
            "term": "Spring",
            "use_tas": True,
            "use_fixed_teams": True
        },
        {
            "course_number": "IT2233",
            "course_name": "User Interface Design",
            "term": "Fall",
            "use_tas": False,
            "use_fixed_teams": False
        },
        {
            "course_number": "MA1314",
            "course_name": "Calculus",
            "term": "Summer",
            "use_tas": True,
            "use_fixed_teams": False
        },
        {
            "course_number": "PH2414",
            "course_name": "Physics 1",
            "term": "Spring",
            "use_tas": False,
            "use_fixed_teams": True
        },
    ]
    
    courses_created = 0
    for course in list_of_course_names:
        try:
            create_course({
                "course_number": course["course_number"],
                "course_name": course["course_name"],
                "year": 2025,
                "term": course["term"],
                "active": True,
                "admin_id": 2,
                "use_tas": course["use_tas"],
                "use_fixed_teams": course["use_fixed_teams"]
            })
            courses_created += 1
            print(f"Created course: {course['course_name']}")
        except Exception as e:
            print(f"Failed to create course {course['course_name']}: {e}")
            db.session.rollback()
    
    print(f"Successfully created {courses_created} courses")
    return courses_created


@error_log
def replace_course(course_data, course_id):
    one_course = Course.query.filter_by(course_id=course_id).first()

    if one_course is None:
        raise InvalidCourseID(course_id)

    one_course.course_number = course_data["course_number"]
    one_course.course_name = course_data["course_name"]
    one_course.year = course_data["year"]
    one_course.term = course_data["term"]
    one_course.active = course_data["active"]
    one_course.admin_id = course_data["admin_id"]
    one_course.use_tas = course_data["use_tas"]
    one_course.use_fixed_teams = course_data["use_fixed_teams"]
    one_course.time_zone = course_data.get("time_zone")

    db.session.commit()

    return one_course


@error_log
def delete_course(course_id):
    deleted_course = Course.query.filter_by(course_id=course_id).first()

    if deleted_course is None:
        raise InvalidCourseID(course_id)

    Course.query.filter_by(course_id=course_id).delete()

    db.session.commit()