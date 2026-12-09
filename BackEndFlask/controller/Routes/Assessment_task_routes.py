# for constant-time string comparison
import hmac
from flask import request
from flask_sqlalchemy import *
from marshmallow import fields
from flask_jwt_extended import jwt_required

from controller import bp
from models.logger import logger
from models.role import get_role
from models.team import get_team
from models.user import get_user
from models.assessment_task import *
from models.course import get_course
from BackEndFlask.errors.base import RubricAppError
from controller.Route_response import *
from enums.http_status_codes import HttpStatus
from Functions.helper import find_missing_params
from models.user_course import get_user_courses_by_user_id
from errors.validation import MissingParameters, InvalidType
from errors.auth import IncorrectTeamPassword, TeamPasswordNotSet
from models.assessment_task import get_assessment_task, get_valid_ta_tasks_via_course

from models.queries import (
    get_students_by_team_id,
    get_assessment_task_by_course_id_and_role_id
)
from models.utility import (
    email_students_feedback_is_ready_to_view
)
from models.assessment_task import (
    get_assessment_tasks_by_course_id,
    get_assessment_tasks_by_role_id,
    get_assessment_tasks_by_team_id,
    get_assessment_tasks,
    get_assessment_task,
    create_assessment_task,
    replace_assessment_task,
    toggle_lock_status,
    toggle_published_status,
    toggle_notification_sent_to_true,
)
from models.completed_assessment import (
    get_completed_assessments_by_assessment_task_id
)
from controller.security.CustomDecorators import (
    AuthCheck, bad_token_check,
    admin_check
)

# /assessment_task GET retrieves all assessment tasks
# Supported individual filters:
# /assessment_task?user_id=###
# /assessment_task?course_id=###
# /assessment_task?role_id=###
# /assessment_task?team_id=###
@bp.route("/assessment_task", methods=["GET"])
@jwt_required()
@bad_token_check()
@AuthCheck()
def get_all_assessment_tasks():
    try:
        if request.args and request.args.get("assessment_task_id"):
            assessment_task_id=request.args.get("assessment_task_id")

            one_assessment_task = get_assessment_task(assessment_task_id)

            return create_good_response(assessment_task_schema.dump(one_assessment_task), 200, "assessment_tasks")

        if request.args and request.args.get("course_id") and request.args.get("role_id"):
            course_id = int(request.args.get("course_id"))

            get_course(course_id)  # Trigger an error if not exists.

            role_id = int(request.args.get("role_id"))

            get_role(role_id)  # Trigger an error if not exists.

            all_assessment_tasks = get_assessment_task_by_course_id_and_role_id(course_id, role_id)

            return create_good_response(
                assessment_tasks_schema.dump(all_assessment_tasks),
                200, "assessment_tasks",
            )

        if request.args and request.args.get("course_id"):
            course_id = int(request.args.get("course_id"))

            get_course(course_id)  # Trigger an error if not exists.

            all_assessment_tasks = get_assessment_tasks_by_course_id(course_id)

            return create_good_response(
                assessment_tasks_schema.dump(all_assessment_tasks),
                200, "assessment_tasks",
            )

        if request.args and request.args.get("role_id") and not request.args.get("course_id"):
            role_id = int(request.args.get("role_id"))

            get_role(role_id)  # Trigger an error if not exists.

            all_assessment_tasks = get_assessment_tasks_by_role_id(role_id)

            return create_good_response(
                assessment_tasks_schema.dump(all_assessment_tasks),
                200,
                "assessment_tasks",
            )

        if request.args and request.args.get("team_id"):
            team_id = int(request.args.get("team_id"))

            get_team(team_id)  # Trigger an error if not exists.

            team_assessment_tasks = get_assessment_tasks_by_team_id(team_id)

            return create_good_response(
                assessment_tasks_schema.dump(team_assessment_tasks),
                200,
                "assessment_tasks",
            )

        if request.args and request.args.get("user_id"):
            user_id = int(request.args.get("user_id"))

            get_user(user_id)

            user_courses = get_user_courses_by_user_id(user_id)

            all_assessment_tasks = []

            for user_course in user_courses:
                assessment_tasks = get_assessment_tasks_by_course_id(
                    user_course.course_id
                )

                for assessment_task in assessment_tasks: all_assessment_tasks.append(assessment_task)

            return create_good_response(
                assessment_tasks_schema.dump(all_assessment_tasks),
                200,
                "assessment_tasks",
            )

        all_assessment_tasks = get_assessment_tasks()

        return create_good_response(
            assessment_task_schema.dump(all_assessment_tasks), 200, "assessment_tasks"
        )

    except Exception as e:
        return create_bad_response(
            f"An error occurred retrieving all assessment tasks: {e}", "assessment_task", 400
        )


# /assessment_task/<int:assessment_task_id> GET fetches one assessment task with the specified assessment_task_id
@bp.route('/assessment_task', methods =['GET'])
@jwt_required()
@bad_token_check()
@AuthCheck()
def get_one_assessment_task():
    try:
        assessment_task_id = request.args.get("assessment_task_id")

        one_assessment_task = get_assessment_task(assessment_task_id)

        return create_good_response(
            assessment_task_schema.dump(
                one_assessment_task), 200, "assessment_tasks"
        )

    except Exception as e:
        return create_bad_response(
            f"An error occurred retrieving one assessment tasks: {e}", "assessment_task", 400
        )

@bp.route("/ta_filtered_assessments", methods=["GET"])
@jwt_required()
@bad_token_check()
@AuthCheck()
def get_ta_filtered_assessments():
    """Returns all valid ta assessment tasks.

    Args:
        course_id (int): Course to find the assessment tasks in.

    Returns:
        Json Assessment Tasks.
    """
    try:
        course_id = int(request.args.get("course_id"))
        assesssments = get_valid_ta_tasks_via_course(course_id)
        assesssments = assessment_tasks_schema.dump(assesssments)
        return create_good_response(
            assesssments,
            HttpStatus.OK.value,
            "userFilteredAts",
        )
    except Exception as e:
        return create_bad_response(
            f"An error occurred retrieving the filtered assessments and completed assessments: {e}",
            "userFilteredAts",
            HttpStatus.BAD_REQUEST.value,
        )

# /assessment_task POST creates an assessment task with the requested json!
@bp.route('/assessment_task', methods = ['POST'])
@jwt_required()
@bad_token_check()
@AuthCheck()
@admin_check()
def add_assessment_task():
    try:
        new_assessment_task = create_assessment_task(request.json)

        return create_good_response(
            assessment_task_schema.dump(new_assessment_task), 201, "assessment_task"
        )

    except Exception as e:
        return create_bad_response(
            f"An error occurred creating an assessment tasks: {e}", "assessment_task", 400
        )


@bp.route('/assessment_task', methods = ['PUT'])
@jwt_required()
@bad_token_check()
@AuthCheck()
@admin_check()
def update_assessment_task():
    try:
        if request.args.get("notification"):
            assessment_task_id = request.args.get("assessment_task_id")

            body = request.get_json(silent=True) or {}
            notification_date = body.get("notification_date")
            notification_message = body.get("notification_message")

            missing_params = find_missing_params(
                ("Assessment task ID", assessment_task_id),
                ("Notification date", notification_date),
                ("Notification message", notification_message)
            )

            if missing_params:
                raise MissingParameters(*missing_params)

            one_assessment_task = get_assessment_task(assessment_task_id)

            if one_assessment_task.notification_sent == None:#follow
                list_of_completed_assessments = get_completed_assessments_by_assessment_task_id(assessment_task_id)

                for completed in list_of_completed_assessments:
                    if completed.team_id:
                        get_team(completed.team_id)     # follow

                        email_students_feedback_is_ready_to_view(#follow
                            get_students_by_team_id(#follow
                                one_assessment_task.course_id,
                                completed.team_id
                            ),

                            notification_message
                        )

                toggle_notification_sent_to_true(#follow
                    assessment_task_id,
                    notification_date
                )

            return create_good_response(
                assessment_task_schema.dump(one_assessment_task),
                HttpStatus.CREATED.value,
                "assessment_tasks"
            )

        # TODO: Separate the logic into diff funcs/routes to clearly define when each instance of a route is called like notification vs a plain update.

        assessment_task_id = request.args.get("assessment_task_id")
        if assessment_task_id is None:
            raise MissingParameters("Assessment task ID")

        updated_assessment_task = replace_assessment_task( #follow depth
            request.json, assessment_task_id
        )

        return create_good_response(
            assessment_task_schema.dump(updated_assessment_task),
            HttpStatus.CREATED.value,
            "assessment_tasks",
        )
    except RubricAppError as rae:
        return create_bad_response(rae.message, "assessment_tasks", rae.http_status)
    except Exception as e:
        logger.exception(f"/assessment_task_toggle_lock failed: {e}")
        return create_bad_response(
            "Unexpected error toggling lock status.",
            "assessment_tasks",
            HttpStatus.INTERNAL_SERVER_ERROR.value,
        )


@bp.route("/assessment_task_toggle_lock", methods=["PUT"])
@jwt_required()
@bad_token_check()
@AuthCheck()
def toggle_lock_status_route():
    try:
        assessmentTaskId = request.args.get("assessmentTaskId")
        if assessmentTaskId is None:
            raise MissingParameters("Assessment task ID")

        toggle_lock_status(assessmentTaskId)

        return create_good_response(
            assessment_task_schema.dump(get_assessment_task(assessmentTaskId)),
            HttpStatus.CREATED.value,
            "assessment_tasks",
        )
    except RubricAppError as rae:
        return create_bad_response(rae.message, "assessment_tasks", rae.http_status)
    except Exception as e:
        logger.exception(f"/assessment_task_toggle_lock failed: {e}")
        return create_bad_response(
            "Unexpected error toggling lock status.",
            "assessment_tasks",
            HttpStatus.INTERNAL_SERVER_ERROR.value,
        )


@bp.route("/assessment_task_toggle_published", methods=["PUT"])
@jwt_required()
@bad_token_check()
@AuthCheck()
def toggle_published_status_route():
    try:
        assessmentTaskId = request.args.get("assessmentTaskId")
        if assessmentTaskId is None:
            raise MissingParameters("Assessment task Id")

        toggle_published_status(assessmentTaskId)

        return create_good_response(
            assessment_task_schema.dump(get_assessment_task(assessmentTaskId)),
            HttpStatus.OK.value,
            "assessment_tasks",
        )
    except RubricAppError as rae:
        return create_bad_response(rae.message, "assessment_tasks", rae.http_status)
    except Exception as e:
        logger.exception(f"/assessment_task_toggle_published failed: {e}")
        return create_bad_response(
            "Unexpected error toggling published status.",
            "assessment_tasks",
            HttpStatus.INTERNAL_SERVER_ERROR.value,
        )


# /assessment_task/ POST
# copies over assessment_tasks from an existing course to another course
# given a source and destination course_id
@bp.route("/assessment_task_copy", methods=["POST"])
@jwt_required()
@bad_token_check()
@AuthCheck()
@admin_check()
def copy_course_assessments():
    try:
        source_course_id = request.args.get("source_course_id")
        destination_course_id = request.args.get("destination_course_id")

        missing = find_missing_params(
            ("Source course ID", source_course_id),
            ("Destination course ID", destination_course_id)
        )
        if missing:
            raise MissingParameters(*missing)

        get_course(source_course_id)  # Trigger an error if not exists.

        get_course(destination_course_id)  # Trigger an error if not exists.

        source_assessment_tasks = get_assessment_tasks_by_course_id(source_course_id)

        source_assessment_tasks_json = assessment_tasks_schema.dump(
            source_assessment_tasks
        )

        for assessment_task in source_assessment_tasks_json:
            assessment_task["course_id"] = destination_course_id

            create_assessment_task(assessment_task)  # Trigger an error if not exists.

        return create_good_response(
            assessment_task_schema.dump(source_assessment_tasks),
            HttpStatus.CREATED.value,
            "assessment_tasks",
        )
    except RubricAppError as rae:
        return create_bad_response(rae.message, "assessment_tasks", rae.http_status)
    except Exception as e:
        logger.exception(f"/copy_course_assessments failed: {e}")
        return create_bad_response(
            "Unexpected error copying assessments from one course to another.",
            "assessment_tasks",
            HttpStatus.INTERNAL_SERVER_ERROR.value,
        )


@bp.route("/verify_team_password", methods=["POST"])
@jwt_required()
@bad_token_check()
@AuthCheck()
def verify_team_password():
    try:
        data = request.get_json()

        if not data or "password" not in data or "assessment_task_id" not in data:
            raise MissingParameters("Password or Assessment task ID")
        assessment_task_id = data.get("assessment_task_id")
        entered_password = data.get("password")
        if not isinstance(entered_password, str):
            raise InvalidType("Password", "str", entered_password)
        assessment_task_instance = get_assessment_task(assessment_task_id)
        correct_password = assessment_task_instance.create_team_password

        if not correct_password:
            raise TeamPasswordNotSet()
        if hmac.compare_digest(entered_password, correct_password):
            return create_good_response(
                {"message": "Password is correct."}, HttpStatus.OK.value, "assessment_tasks"
            )
        raise IncorrectTeamPassword()
    except RubricAppError as rae:
        return create_bad_response(rae.message, "assessment_tasks", rae.http_status)
    except Exception as e:
        logger.exception(f"/verify_team_password failed: {e}")
        return create_bad_response(
            "Unexpected error verifying the team password.",
            "assessment_tasks",
            HttpStatus.INTERNAL_SERVER_ERROR.value,
        )


class AssessmentTaskSchema(ma.Schema):
    assessment_task_id   = fields.Integer()
    assessment_task_name = fields.String()
    course_id            = fields.Integer()
    rubric_id            = fields.Integer()
    role_id              = fields.Integer()
    due_date             = fields.DateTime()
    time_zone            = fields.String()
    show_suggestions     = fields.Boolean()
    show_ratings         = fields.Boolean()
    unit_of_assessment   = fields.Boolean()
    create_team_password = fields.String()
    comment              = fields.String()
    number_of_teams      = fields.Integer()
    max_team_size        = fields.Integer()
    notification_sent    = fields.DateTime()
    locked               = fields.Boolean()
    published            = fields.Boolean()


assessment_task_schema = AssessmentTaskSchema()
assessment_tasks_schema = AssessmentTaskSchema(many=True)
