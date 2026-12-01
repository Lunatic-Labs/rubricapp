from core import db
from models.utility import error_log
from models.schemas import *
from sqlalchemy.sql import text
from sqlalchemy import func
from sqlalchemy import and_, or_, update, select, delete, insert

from models.team_user import (
    create_team_user,
    replace_team_user
)
from enums.roles import Roles

from models.user import (
    get_user,
    get_user_by_email,
)

from models.utility import (
    email_students_feedback_is_ready_to_view
)

from models.completed_assessment import (
    get_completed_assessments_by_assessment_task_id
)

from models.assessment_task import (
    get_assessment_task
)

from models.team import (
    get_team
)

from sqlalchemy import (
    and_,
    or_,
    union,
    select,
    case,
    literal_column
)

from errors.Email import (
    UnacceptableEmail,
    NoUserForEmail,
)

import sqlalchemy


@error_log
def get_courses_by_user_courses_by_user_id(user_id):
    """
    Description:
    Gets all courses the given user is enrolled in.

    Parameters:
    user_id: int (The id of a user)
    """
    courses_and_role_ids = db.session.query(
        Course.course_id,
        Course.course_number,
        Course.course_name,
        Course.year,
        Course.term,
        Course.active,
        Course.admin_id,
        Course.use_tas,
        Course.use_fixed_teams,
        Course.time_zone,
        UserCourse.role_id,
        UserCourse.active.label("UserCourse_active")
    ).join(
        UserCourse,
        Course.course_id == UserCourse.course_id
    ).filter(
        and_(
            UserCourse.user_id == user_id,
            UserCourse.active == True
        )
    ).all()

    return courses_and_role_ids


@error_log
def get_users_by_course_id(course_id):
    """
    Description:
    Gets all users in the given course with their role.

    Parameters:
    course_id: int (The id of a course)
    """
    users_and_role_ids = db.session.query(
        User.user_id,
        User.first_name,
        User.last_name,
        User.email,
        User.lms_id,
        User.consent,
        User.owner_id,
        UserCourse.role_id,
        UserCourse.active
    ).join(
        UserCourse,
        User.user_id == UserCourse.user_id
    ).filter(
        UserCourse.course_id == course_id,
        UserCourse.active == True
    ).all()

    return users_and_role_ids


@error_log
def get_users_by_course_id_and_role_id(course_id, role_id):
    """
    Description:
    Gets all users with the given role in the given course.

    Parameters:
    course_id: int (The id of a course)
    role_id: int (The role of a user)
    """

    users_and_role_ids = db.session.query(
        User.user_id,
        User.first_name,
        User.last_name,
        User.email,
        User.lms_id,
        User.consent,
        User.owner_id,
        UserCourse.role_id,
        UserCourse.active
    ).join(
        UserCourse,
        User.user_id == UserCourse.user_id
    ).filter(
        UserCourse.course_id == course_id,
        UserCourse.role_id == role_id,
        UserCourse.active == True
    ).all()

    return users_and_role_ids


@error_log
def get_users_by_role_id(role_id):
    """
    Description:
    Gets all users with the given role.

    Parameters:
    role_id: int (The role of a user)
    """
    all_users_with_role_id = db.session.query(
        User.user_id,
        User.first_name,
        User.last_name,
        User.email,
        User.lms_id,
        User.consent,
        User.owner_id,
        UserCourse.role_id,
        UserCourse.active
    ).join(
        UserCourse,
        UserCourse.user_id==User.user_id
    ).filter(
        UserCourse.role_id == role_id,
        UserCourse.active == True
    ).all()

    return all_users_with_role_id


@error_log
def get_role_in_course(user_id: int, course_id: int):
    """
    Description:
    Gets the role of the given user in the given course.
    Returns None if the given user is not in the given course.

    Parameters:
    user_id: int (The id of a user)
    course_id: int (The id of a course)
    """ 
    role = db.session.query(Role).\
        join(UserCourse, UserCourse.role_id == Role.role_id).\
        join(User, UserCourse.user_id == User.user_id).\
        filter(
            and_(
                User.user_id == user_id, 
                UserCourse.course_id == course_id
            )
        ).first()
    
    return role


# WIP
@error_log
def get_team_by_course_id_and_user_id(course_id, user_id):
    """
    Description:
    Gets the teams for the given user in the given course.
    Returns None if the given user is not in the given course.

    Parameters:
    user_id: int (The id of a user logged in)
    course_id: int (The id of a course)
    """
    teams = db.session.query(
        Team
    ).join(
        TeamUser, TeamUser.team_id == Team.team_id
    ).filter(
        and_(
            Team.course_id == course_id,
            TeamUser.user_id == user_id
        )
    ).all()

    return teams

def get_adHoc_team_by_course_id_and_user_id(course_id, user_id):
    """
    Description:
    Gets the ad hoc teams for the given user in the given course.
    Returns None if the given user is not in the given course.

    Parameters:
    user_id: int (The id of a user logged in)
    course_id: int (The id of a course)
    """
    teams = db.session.query(
        Team
    ).join(
        Checkin, Checkin.team_number == Team.team_id
    ).filter(
        and_(
            Team.course_id == course_id,
            Checkin.user_id == user_id
        )
    ).all()

    return teams

def get_all_adhoc_teams_from_AT(assessment_task_id):
    """
    DESCRIPTION:
        Returns all adhoc teams for a particular AT that have students checkedin.
    PARAMETERS:
        assessment_task_id: <class 'int'> (desired AT's id)
    RETURNS:
        query object
    EXCEPTIONS:
        None except what the database may raise.
    """
    course_id = get_course_from_at(assessment_task_id)
    course_id = 0 if course_id == None else course_id[0]

    number_of_teams = db.session.query(
        AssessmentTask.number_of_teams
    ).filter(
        AssessmentTask.assessment_task_id == assessment_task_id
    ).all()

    number_of_teams = 0 if number_of_teams== None else number_of_teams[0][0]

    pattern = '^Team [0-9]+$'

    teams = db.session.query(
        Team
    ).join(
        Checkin,
        and_(
            Checkin.assessment_task_id == assessment_task_id,
            Checkin.team_number == Team.team_id,
        )
    ).filter(
        and_(
            Team.course_id == course_id,
            Team.team_name.op('REGEXP')(pattern)
        )
    ).order_by(Team.team_name).limit(number_of_teams).all()
    
    return teams

# HERE
@error_log
def get_team_users(course_id: int, team_id: int, user_id: int = None):
    """
    Description:
    Gets all users associated with the given team in the given course.

    Parameters:
    course_id: int (The id of the course)
    team_id: int (The id of the team)
    user_id: int (The id of the logged-in user)
    """
    users_in_team = db.session.query(
        User.user_id,
        User.first_name,
        User.last_name,
        User.email,
        Team.team_id,
        Team.team_name
    ).join(
        TeamUser, TeamUser.team_id == Team.team_id
    ).join(
        User, User.user_id == TeamUser.user_id
    ).filter(
        and_(
            Team.course_id == course_id,
            Team.team_id == team_id
        )
    ).all()

    # Return the users in the team
    return users_in_team

@error_log
def get_team_by_course_id_and_observer_id(course_id, observer_id):
    """
    Description:
    Gets the teams for the given observer (primarily TA) in the given course.
    Returns None if the given observer is not in the given course.

    Parameters:
    observer_id: int (The id of a user (observer) logged in)
    course_id: int (The id of a course)
    """
    teams = db.session.query(
        Team
    ).filter(
        and_(
            Team.course_id == course_id,
            Team.observer_id == observer_id
        )
    ).all()

    return teams

@error_log
def get_students_by_team_id(course_id: int, team_id: int):
    """
    Description:
    Gets all of the users assigned to the given team.
    Ensures that users are enrolled in the same
    course as the given team.

    Parameters:
    course_id: int (The id of a course)
    team_id: int (The id of a team)
    """
    return db.session.query(
        User.user_id,
        User.first_name,
        User.last_name,
        User.email,
        Team.team_id,
        Team.team_name,
    ).join(
        UserCourse,
        User.user_id == UserCourse.user_id
    ).join(
        TeamUser,
        User.user_id == TeamUser.user_id
    ).join(
        Team,
        TeamUser.team_id == Team.team_id
    ).filter(
        and_(
            UserCourse.course_id == course_id,
            UserCourse.role_id == 5,
            TeamUser.team_id == team_id
        )
    ).all()


@error_log
def get_active_students_not_in_a_team(course_id: int, team_id: int):
    """
    Description:
    Gets all of the students not assigned to a team.
    Ensures that students are enrolled in the given course.

    Parameters:
    course_id: int (The id of a course)
    team_id: int (The id of a team)
    """
    all_students_not_in_a_team = db.session.query(
        User.user_id,
        User.first_name,
        User.last_name,
        User.email,
    ).join(
        UserCourse,
        User.user_id == UserCourse.user_id
    ).filter(
        and_(
            UserCourse.course_id == course_id,
            UserCourse.role_id == 5,
            UserCourse.active == True,
            UserCourse.user_id.notin_(
                db.session.query(
                    TeamUser.user_id
                ).join(
                    Team,
                    Team.team_id == TeamUser.team_id
                ).filter(
                    Team.course_id == course_id
                )
            )
        )
    ).all()

    all_students_in_other_teams = db.session.query(
        User.user_id,
        User.first_name,
        User.last_name,
        User.email,
        Team.team_id,
        Team.team_name,
    ).join(
        UserCourse,
        User.user_id == UserCourse.user_id
    ).filter(
        and_(
            UserCourse.course_id == course_id,
            UserCourse.role_id == 5,
        )
    ).join(
        TeamUser,
        TeamUser.user_id == UserCourse.user_id
    ).filter(
        TeamUser.team_id != team_id
    ).join(
        Team,
        Team.team_id == TeamUser.team_id
    ).filter(
        Team.course_id == course_id
    ).all()

    sorted_list = sorted(
        all_students_not_in_a_team + all_students_in_other_teams
    )

    return sorted_list

def get_team_members(user_id: int, course_id: int): 
    """
    Description:
    Gets all of the team members in the team the given
    user is in. Ensures the team the given user is in
    is assigned to the given course.

    Returns a tuple: 
    - List of team members 
    - team_id

    Returns (None, None) on fail 

    Parameters:
    user_id: int (The id of a user)
    course_id: int (The id of a course)
    """
    team_id = db.session.query(TeamUser.team_id).\
        join(Team, TeamUser.team_id == Team.team_id).\
        join(User, TeamUser.user_id == User.user_id).\
        filter(
            and_(
                Team.course_id == course_id, 
                User.user_id == user_id
            )
        ).first()
    
    if team_id is None: 
        return None, None
    
    team_id = team_id[0]
    team_members = db.session.query(
        User
    ).join(
        TeamUser, 
        TeamUser.user_id == User.user_id
    ).join( 
        UserCourse, 
        User.user_id == UserCourse.user_id
    ).filter(
        TeamUser.team_id == team_id
    ).all()

    return team_members, team_id

@error_log
def get_team_members_in_course(course_id: int): 
    """
    Description:
    Gets all of the team members in the teams in the course. 

    Returns a two dimensional list of team members with their team id: 
    - List of team members 
    - team_id

    Returns None on fail 

    Parameters:
    course_id: int (The id of a course)
    """
    
    name_list = []
    team_list = []
    for (team_id,) in db.session.query(Team.team_id).filter_by(course_id=course_id).all():
        for (team_member,) in db.session.query(
            User.last_name
        ).join(
            TeamUser, 
            TeamUser.user_id == User.user_id
        ).filter(
            TeamUser.team_id == team_id
        ).all():
            name_list.append(team_member)
        
        team_list.append([name_list, team_id])
        name_list = []
    
    return team_list


@error_log
def add_user_to_team(course_id: int, user_id: int, team_id: int):
    """
    Description:
    Adds the given user to the given team.
    Ensures that only teams are pulled from
    the same course as the target team.
    Or updates the current team the user
    is assigned to the new given team.

    Parameters:
    course_id: int (The id of a course)
    user_id: int (The id of a user)
    team_id: int (The id of a team)
    """
    team_user = db.session.query(
        TeamUser
    ).join(
        Team,
        Team.team_id == TeamUser.team_id
    ).filter(
        and_(
            Team.course_id == course_id,
            TeamUser.user_id == user_id,
        )
    ).first()

    team_user_json = {
        "team_id": team_id,
        "user_id": user_id
    }

    if team_user == None:
        return create_team_user(team_user_json)

    return replace_team_user(
        team_user_json,
        team_user.team_user_id
    )


@error_log
def remove_user_from_team(user_id, team_id):
    """
    Description:
    Removes the given user from the given team.

    Parameters:
    user_id: int (The id of a user)
    team_id: int (The id of a team)
    """
    team_user = TeamUser.query.filter_by(
        user_id=user_id,
        team_id=team_id
    ).delete()

    db.session.commit()

    return team_user


@error_log
def get_individual_ratings(assessment_task_id):
    """
    Description:
    Gets all students and their rating information
    given the assessment task.
        Gets all students and their rating information
        for an INDIVIDUAL assessment task.
    Returns rows shaped as:
        0: User.first_name
        1: User.last_name
        2: CompletedAssessment.rating_observable_characteristics_suggestions_data
        3: Feedback.feedback_time (may be NULL if not viewed yet)
        4: CompletedAssessment.last_update (submission time)
        5: Feedback.feedback_id (may be NULL)
    """
    return (
        db.session.query(
            User.first_name,
            User.last_name,
            CompletedAssessment.rating_observable_characteristics_suggestions_data,
            Feedback.feedback_time,
            CompletedAssessment.last_update,
            Feedback.feedback_id,
        )
        .select_from(CompletedAssessment)
        .join(
            User,
            CompletedAssessment.user_id == User.user_id,
        )
        .outerjoin(
            Feedback,
            and_(
                Feedback.completed_assessment_id
                == CompletedAssessment.completed_assessment_id,
                Feedback.user_id == User.user_id,
            ),
        )
        .filter(
            CompletedAssessment.team_id == None,
            CompletedAssessment.assessment_task_id == assessment_task_id,
        )
        .all()
    )


@error_log
def get_team_ratings(assessment_task_id):
    """
    Description:
    Gets all teams and their rating information for the given
        TEAM assessment task.
    For each *team member* on a team that has a CompletedAssessment for
    this AT, this returns one row:
        0: Team.team_id
        1: Team.team_name
        2: CompletedAssessment.rating_observable_characteristics_suggestions_data
        3: Feedback.feedback_time (may be NULL)
        4: CompletedAssessment.last_update (submission time)
        5: Feedback.feedback_id (may be NULL)
        6: User.first_name
        7: User.last_name
        8: CompletedAssessment.completed_by (user_id of the assessor)
        9: this team member's user_id
    Rating_routes.py groups these rows by team_id and builds the per-team
    "students" array, coloring names red/green based on whether lag_time
    is present. completed_by vs column 9 lets the route mark which team
    member submitted the assessment (is_assessor).

    Team membership for this task comes from two places. A student who
    checked in for this task (Checkin) is on the team they checked in to;
    that covers ad hoc teams, and fixed-team students who switched teams
    with the team password. Everyone else is on their fixed team
    (TeamUser). Using Checkin first keeps a student who switched from
    being listed under both teams. is_member_of_team_for_task applies the
    same rule to one student; keep the two in step.

    Only each team's most recently updated submission is used. A team
    normally has one, but older data can have several, and joining members
    to each would list every member once per submission.

    The member join is a LEFT OUTER JOIN so a team with a submission but
    no members still produces one row, with NULL member fields, rather
    than disappearing from the results.

    Feedback is matched per member. student_view_feedback records the
    viewer's user_id even for team assessments, so a member who hasn't
    viewed their feedback has no row of their own.
    """
    submitting_teams = select(CompletedAssessment.team_id).where(
        CompletedAssessment.assessment_task_id == assessment_task_id,
        CompletedAssessment.team_id != None,
    )

    # Latest by last_update, not by id: a submission is edited in place, so
    # an older row can hold the most recent edit. The id breaks ties, and a
    # NULL last_update sorts last under DESC.
    ranked_submissions = (
        select(
            CompletedAssessment.completed_assessment_id,
            func.row_number().over(
                partition_by=CompletedAssessment.team_id,
                order_by=(
                    CompletedAssessment.last_update.desc(),
                    CompletedAssessment.completed_assessment_id.desc(),
                ),
            ).label('submission_rank'),
        )
        .where(
            CompletedAssessment.assessment_task_id == assessment_task_id,
            CompletedAssessment.team_id != None,
        )
        .subquery()
    )

    latest_submissions = select(ranked_submissions.c.completed_assessment_id).where(
        ranked_submissions.c.submission_rank == 1,
    )

    checked_in_users = select(Checkin.user_id).where(
        Checkin.assessment_task_id == assessment_task_id,
    )

    team_members = union(
        select(
            Checkin.team_number.label('team_id'),
            Checkin.user_id.label('user_id'),
        ).where(
            Checkin.assessment_task_id == assessment_task_id,
        ),
        select(
            TeamUser.team_id.label('team_id'),
            TeamUser.user_id.label('user_id'),
        ).where(
            TeamUser.team_id.in_(submitting_teams),
            TeamUser.user_id.not_in(checked_in_users),
        ),
    ).subquery()

    return (
        db.session.query(
            Team.team_id,
            Team.team_name,
            CompletedAssessment.rating_observable_characteristics_suggestions_data,
            Feedback.feedback_time,
            CompletedAssessment.last_update,
            Feedback.feedback_id,
            User.first_name,
            User.last_name,
            CompletedAssessment.completed_by,
            team_members.c.user_id,
        )
        .select_from(CompletedAssessment)
        .join(
            Team,
            CompletedAssessment.team_id == Team.team_id,
        )
        .outerjoin(
            team_members,
            team_members.c.team_id == Team.team_id,
        )
        .outerjoin(
            User,
            User.user_id == team_members.c.user_id,
        )
        .outerjoin(
            Feedback,
            and_(
                Feedback.completed_assessment_id
                == CompletedAssessment.completed_assessment_id,
                Feedback.user_id == team_members.c.user_id,
            ),
        )
        .filter(
            CompletedAssessment.completed_assessment_id.in_(latest_submissions),
        )
        .all()
    )

@error_log
def is_member_of_team_for_task(user_id, team_id, assessment_task_id):
    """
    Description:
    Whether the user is on the given team for this assessment task, by the
    rule get_team_ratings uses: the team they checked in to for the task,
    or their fixed team (TeamUser) if they haven't checked in. Keep the two
    in step.
    """
    checkin = Checkin.query.filter_by(
        user_id=user_id,
        assessment_task_id=assessment_task_id,
    ).first()

    if checkin is not None:
        return checkin.team_number == team_id

    return TeamUser.query.filter_by(user_id=user_id, team_id=team_id).first() is not None


@error_log
def get_all_checkins_for_student_for_course(user_id, course_id):
    """
    Description:
    Gets all of the assessment task ids the given user has
    already checked in. Ensures the assessment tasks are in
    the given course.
    
    Parameters:
    user_id: int (The id of a user)
    course_id: int (The id of a course)
    """
    assessment_task_ids = db.session.query(Checkin.assessment_task_id).\
        join(AssessmentTask, AssessmentTask.assessment_task_id == Checkin.assessment_task_id).\
        filter(
            and_(
                AssessmentTask.course_id == course_id),
                Checkin.user_id == user_id
    ).all()

    return [x[0] for x in assessment_task_ids]


@error_log
def get_rubrics_and_total_categories(user_id):
    """
    Description:
    Gets all of the default and custom rubrics with
    corresponding total categories for the given user
    logged in.

    Parameters:
    user_id: int (The id of a user)
    """
    user = get_user(user_id)

    all_rubrics_and_total_categories = db.session.query(
        Rubric.rubric_id,
        Rubric.rubric_name,
        Rubric.rubric_description,
        sqlalchemy.func.count(Category.category_id).label('category_total')
    ).join(
        RubricCategory, Rubric.rubric_id == RubricCategory.rubric_id
    ).join(
        Category, RubricCategory.category_id == Category.category_id
    ).filter(
        or_(
            Rubric.owner == 1,
            or_(
                Rubric.owner == user_id,
                Rubric.owner == user.owner_id
            )
        )
    ).group_by(
        Rubric.rubric_id
    ).all()
    
    return all_rubrics_and_total_categories


@error_log
def get_rubrics_and_total_categories_for_user_id(user_id, get_all=False):
    """
    Description:
    Gets all of the custom rubrics with
    corresponding total categories for the given user
    logged in. Optionally, if get_all is true, then
    the default rubrics are also returned.

    Parameters:
    user_id: int (The id of a user)
    get_all: bool (Whether to get default rubrics with custom rubrics)
    """
    all_rubrics_and_total_categories = db.session.query(
        Rubric.rubric_id,
        Rubric.rubric_name,
        Rubric.rubric_description,
        sqlalchemy.func.count(Category.category_id).label('category_total')
    ).join(
        RubricCategory, Rubric.rubric_id == RubricCategory.rubric_id
    ).join(
        Category, RubricCategory.category_id == Category.category_id
    )

    # Include rubrics owned by the user and rubrics owned by the user's owner (other admins
    # within the same organization). If get_all is True, also include the default rubrics
    # (owner == 1).
    user = get_user(user_id)
    owner_id = user.owner_id

    if get_all:
        all_rubrics_and_total_categories = all_rubrics_and_total_categories.filter(
            or_(
                Rubric.owner == 1,
                Rubric.owner == user_id,
                Rubric.owner == owner_id
            )
        )
    else:
        all_rubrics_and_total_categories = all_rubrics_and_total_categories.filter(
            Rubric.owner == user_id
        )

    all_rubrics_and_total_categories = all_rubrics_and_total_categories.group_by(
        Rubric.rubric_id
    ).all()

    return all_rubrics_and_total_categories


@error_log
def get_categories_for_user_id(user_id):
    """
    Description:
    Gets all of the categories for the
    custom rubrics owned by the given
    user logged in.

    Parameters:
    user_id = int (The id of a user)
    """
    # Include categories for rubrics owned by the user and by the user's owner
    # (so admins under the same owner can see each other's custom rubric categories).
    user = get_user(user_id)
    owner_id = user.owner_id

    all_custom_category_ids = db.session.query(
        Category.category_id,
        Category.category_name,
        Category.description,
        Category.rating_json,
        Rubric.rubric_id,
        Rubric.rubric_name,
        Rubric.owner,
    ).join(
        RubricCategory,
        RubricCategory.category_id == Category.category_id
    ).join(
        Rubric,
        Rubric.rubric_id == RubricCategory.rubric_id
    ).filter(
        or_(
            Rubric.owner == user_id,
            Rubric.owner == owner_id
        )
    ).subquery()

    all_default_categories = db.session.query(
        Category.category_id,
        Rubric.rubric_name
    ).join(
        RubricCategory,
        RubricCategory.category_id == Category.category_id
    ).join(
        Rubric,
        Rubric.rubric_id == RubricCategory.rubric_id
    ).filter(
        Rubric.owner == 1,
    ).subquery()

    combined = db.session.query(
        all_custom_category_ids,
        all_default_categories.c.rubric_name.label("default_rubric"),
    ).outerjoin(
        all_default_categories,
        all_default_categories.c.category_id == all_custom_category_ids.c.category_id
    ).all()

    return combined


@error_log
def send_teams_and_students_email_to_view_completed_assessment_feedback(assessment_task_id):
    """
    Description:
    Sends an email to assigned teams and students
    of only marked done completed assessments
    made for the given assessment.

    Parameters:
    assessment_task_id: int (The id of an assessment task)
    """
    one_assessment_task = get_assessment_task(assessment_task_id)

    all_completed=get_completed_assessments_by_assessment_task_id(assessment_task_id)

    for completed in all_completed:
        if completed.team_id is not None and completed.done:
            email_students_feedback_is_ready_to_view(
                get_students_by_team_id(
                    one_assessment_task.course_id, 
                    get_team(completed.team_id)
                ),""
            )


@error_log
def get_all_checkins_for_assessment(assessment_task_id):
    """
    Description:
    Gets all of the students checked in for the
    given assessment task.

    Parameters:
    assessment_task_id: int (The id of an assessment task)
    """
    checkins=db.session.query(
        Checkin
    ).filter(
        Checkin.assessment_task_id == assessment_task_id,
    ).all()

    return checkins

@error_log
def get_course_from_at(assessment_task_id):
    """
    Description:
    Returns course_id.

    Parameters:
    assessment_task_id: <class 'int'> (The id of an assessment task)

    Return:
    <class 'object'> (teams)

    Exceptions:
    None except what the database is allowed to raise.
    """
    course_id=db.session.query(
        AssessmentTask.course_id
    ).filter(
        AssessmentTask.assessment_task_id == assessment_task_id,
    )

    return course_id[0]

# This query was written by ChatGPT
@error_log
def get_all_nonfull_adhoc_teams(assessment_task_id):
    """
    Description:
    Gets all team numbers where the number of users checked into a team
    does not exceed the max_team_size for the given assessment task
    and returns only the team numbers up to number_of_teams.

    Parameters:
    assessment_task_id: int (The id of an assessment task)
    """
    # Get the max_team_size and number_of_teams for the given assessment_task_id
    assessment_task = db.session.query(
        AssessmentTask
    ).filter(
        AssessmentTask.assessment_task_id == assessment_task_id
    ).first()

    if not assessment_task:
        return []  # No assessment task found

    max_team_size = assessment_task.max_team_size
    number_of_teams = assessment_task.number_of_teams

    # Query to get all team_numbers where the team size is less than max_team_size
    teams_above_max_size = db.session.query(
        Checkin.team_number
    ).filter(
        Checkin.assessment_task_id == assessment_task_id
    ).group_by(
        Checkin.team_number
    ).having(
        db.func.count(Checkin.user_id) >= max_team_size
    ).all()

    # Extracting team numbers from the result tuples
    invalid_team_numbers = {team[0] for team in teams_above_max_size}

    # Generate a list of all team numbers up to number_of_teams
    all_team_numbers = set(range(1, number_of_teams + 1))

    valid_team_numbers = list(all_team_numbers - invalid_team_numbers)
    
    valid_teams = db.session.query(
        Team
    ).filter(
        Team.team_name.in_([f"Team {num}" for num in valid_team_numbers]),
        Team.assessment_task_id == assessment_task_id
    ).all()
    return valid_teams

@error_log
def get_completed_assessment_with_team_name(assessment_task_id):
    """
    Description:
    Gets all of the completed assessments with team names
    for the given assessment task.

    Parameters: 
    assessment_task_id: int (The id of an assessment task)
    """
    complete_assessments=db.session.query(
        CompletedAssessment.completed_assessment_id,
        CompletedAssessment.assessment_task_id,
        CompletedAssessment.team_id,
        CompletedAssessment.user_id,
        CompletedAssessment.completed_by,
        CompletedAssessment.initial_time,
        CompletedAssessment.last_update,
        CompletedAssessment.rating_observable_characteristics_suggestions_data,
        CompletedAssessment.done,
        CompletedAssessment.locked,
        Team.team_name
    ).join(
        Team, Team.team_id == CompletedAssessment.team_id
    ). filter(
        CompletedAssessment.assessment_task_id == assessment_task_id,
    ).all()

    return complete_assessments

@error_log
def get_completed_assessment_with_user_name(assessment_task_id):
    """
    Description:
    Gets all of the completed assessments with user names
    for the given assessment task.

    Parameters:
    assessment_task_id: int (The id of an assessment task)
    """
    complete_assessments=db.session.query(
        CompletedAssessment.completed_assessment_id,
        CompletedAssessment.assessment_task_id,
        CompletedAssessment.team_id,
        CompletedAssessment.user_id,
        CompletedAssessment.completed_by,
        CompletedAssessment.initial_time,
        CompletedAssessment.last_update,
        CompletedAssessment.rating_observable_characteristics_suggestions_data,
        CompletedAssessment.done,
        CompletedAssessment.locked,
        User.first_name,
        User.last_name
    ).join(
        User, User.user_id == CompletedAssessment.user_id
    ). filter(
        CompletedAssessment.assessment_task_id == assessment_task_id,
    ).all()
    return complete_assessments

@error_log
def get_assessment_task_by_course_id_and_role_id(course_id, role_id):
    """
    Description:
    Gets all of the assessment tasks for
    the given course and filtered by the
    given role id.

    Parameters:
    course_id: int (The id of a course)
    role_id: int (The id of a role)
    """
    all_assessment_tasks = db.session.query(
        AssessmentTask
    ).filter(
        and_(
            AssessmentTask.course_id == course_id,
            AssessmentTask.role_id == role_id,
        )
    ).all()

    return all_assessment_tasks

@error_log
def get_completed_assessment_by_user_id(course_id, user_id):
    """
    Description:
    Gets all of the completed assessments by
    the given user in the given course.

    Parameters: 
    user_id: int (The id of the current logged student user)
    course_id: int (The id of given course)
    """

    complete_assessments_team = db.session.query(
        CompletedAssessment.completed_assessment_id,
        CompletedAssessment.assessment_task_id,
        CompletedAssessment.team_id,
        CompletedAssessment.user_id,
        CompletedAssessment.completed_by,
        CompletedAssessment.initial_time,
        CompletedAssessment.last_update,
        CompletedAssessment.rating_observable_characteristics_suggestions_data,
        CompletedAssessment.done,
        CompletedAssessment.locked,
        AssessmentTask.assessment_task_name,
        AssessmentTask.rubric_id,
        AssessmentTask.unit_of_assessment
    ).join(
        AssessmentTask,
        AssessmentTask.assessment_task_id == CompletedAssessment.assessment_task_id
    ).filter(
        AssessmentTask.course_id == course_id
    ).join(
        TeamUser,
        CompletedAssessment.team_id == TeamUser.team_id and TeamUser.user_id == user_id  
    )

    complete_assessments_ind = db.session.query(
        CompletedAssessment.completed_assessment_id,
        CompletedAssessment.assessment_task_id,
        CompletedAssessment.team_id,
        CompletedAssessment.user_id,
        CompletedAssessment.completed_by,
        CompletedAssessment.initial_time,
        CompletedAssessment.last_update,
        CompletedAssessment.rating_observable_characteristics_suggestions_data,
        CompletedAssessment.done,
        CompletedAssessment.locked,
        AssessmentTask.assessment_task_name,
        AssessmentTask.rubric_id,
        AssessmentTask.unit_of_assessment
    ).join(
        AssessmentTask,
        AssessmentTask.assessment_task_id == CompletedAssessment.assessment_task_id
    ).filter(
        CompletedAssessment.user_id == user_id,
    )

    complete_assessments_adhoc = db.session.query(
        CompletedAssessment.completed_assessment_id,
        CompletedAssessment.assessment_task_id,
        CompletedAssessment.team_id,
        CompletedAssessment.user_id,
        CompletedAssessment.completed_by,
        CompletedAssessment.initial_time,
        CompletedAssessment.last_update,
        CompletedAssessment.rating_observable_characteristics_suggestions_data,
        CompletedAssessment.done,
        CompletedAssessment.locked,
        AssessmentTask.assessment_task_name,
        AssessmentTask.rubric_id,
        AssessmentTask.unit_of_assessment
    ).join(
        AssessmentTask,
        AssessmentTask.assessment_task_id == CompletedAssessment.assessment_task_id
    ).filter(
        AssessmentTask.course_id == course_id
    ).join(
        Checkin,
        and_(
            CompletedAssessment.team_id == Checkin.team_number,
            Checkin.user_id == user_id,
            CompletedAssessment.assessment_task_id == Checkin.assessment_task_id
        )
    )

    complete_assessments = complete_assessments_team.union(complete_assessments_ind)
    final_result = complete_assessments.union(complete_assessments_adhoc)

    return final_result.all()

@error_log
def get_completed_assessments_for_tas_by_course_id(course_id):
    """
    Description:
    Gets all of the completed assessments for a Ta 
    in the given course.

    Parameters: 
    course_id: int (The id of given course)
    """
    complete_assessments = db.session.query(
        CompletedAssessment.completed_assessment_id,
        CompletedAssessment.assessment_task_id,
        CompletedAssessment.team_id,
        CompletedAssessment.user_id,
        CompletedAssessment.completed_by,
        CompletedAssessment.initial_time,
        CompletedAssessment.last_update,
        CompletedAssessment.rating_observable_characteristics_suggestions_data,
        CompletedAssessment.done,
        CompletedAssessment.locked,
        AssessmentTask.assessment_task_name,
        AssessmentTask.rubric_id,
        AssessmentTask.unit_of_assessment
    ).join(
        AssessmentTask,
        AssessmentTask.assessment_task_id == CompletedAssessment.assessment_task_id
    ).filter(
        and_(
            AssessmentTask.course_id == course_id,
            AssessmentTask.role_id == Roles.TA_INSTRUCTOR.value,
        )
    ).all()

    return complete_assessments


@error_log
def get_csv_data_by_at_id(at_id: int) -> list[dict[str]]:
    """
    Description:
    Returns the needed info for the csv file creator function.
    See queries.py createCsv() for further info.

    Parameters:
    at_id: int (The id of an assessment task)

    Return:
    list[dict][str]: (List of dicts: Each list is another individual in the AT and the dict is there related data.)
    """
    pertinent_assessments = db.session.query(
        AssessmentTask.assessment_task_name,
        AssessmentTask.unit_of_assessment,
        AssessmentTask.rubric_id,
        Rubric.rubric_name,
        Role.role_name,
        Team.team_id,
        Team.team_name,
        CompletedAssessment.user_id,
        User.first_name,
        User.last_name,
        CompletedAssessment.last_update,
        Feedback.feedback_time,
        AssessmentTask.notification_sent,
        CompletedAssessment.rating_observable_characteristics_suggestions_data,
        CompletedAssessment.completed_assessment_id,
        User.user_id,
        Feedback.feedback_id,
    ).join(
        Role,
        AssessmentTask.role_id == Role.role_id,
    ).join(
        CompletedAssessment,
        AssessmentTask.assessment_task_id == CompletedAssessment.assessment_task_id
    ).outerjoin(
        Team,
        CompletedAssessment.team_id == Team.team_id
    ).outerjoin(
        User,
        CompletedAssessment.user_id == User.user_id
    ).join(
        Rubric,
        AssessmentTask.rubric_id == Rubric.rubric_id
    ).outerjoin(
        Feedback,
        and_(
            CompletedAssessment.completed_assessment_id == Feedback.completed_assessment_id,
            CompletedAssessment.user_id == Feedback.user_id
        )
    ).filter(
        AssessmentTask.assessment_task_id == at_id
    ).order_by(
        User.user_id,
    ).all()

    return pertinent_assessments

def get_csv_categories(rubric_id: int, user_id: int, team_id: int, at_id: int, category_name: str) -> tuple[dict[str],dict[str]]:
    """
    Description:
    Returns the sfi and the oc data to fill out the csv file.
    
    Parameters:
    rubric_id : int (The id of a rubric)
    user_id : int (The id of the current logged student user)
    team_id: int (The id of a team)
    at_id: int (The id of an assessment task)
    category_name : str (The category that the ocs and sfis must relate to.)

    Return: tuple two  Dict [Dict] [str] (All of the sfi and oc data)
    """

    """
    Note that a better choice would be to create a trigger, command, or virtual table
    for performance reasons later down the road. The decision depends on how the
    database evolves from now.
    """

    ocs_sfis_query = [None, None]
    
    for i in range(0, 2):
        ocs_sfis_query[i] = db.session.query(
            ObservableCharacteristic.observable_characteristic_text if i == 0 else SuggestionsForImprovement.suggestion_text,
            ObservableCharacteristic.observable_characteristics_id if i == 0 else SuggestionsForImprovement.suggestion_id,
        ).join(
            Category,
            (ObservableCharacteristic.category_id if i == 0 else SuggestionsForImprovement.category_id) == Category.category_id 
        ).join(
            RubricCategory,
            RubricCategory.category_id == Category.category_id
        ).join(
            AssessmentTask,
            AssessmentTask.rubric_id == RubricCategory.rubric_id
        ).join(
            CompletedAssessment,
            CompletedAssessment.assessment_task_id == AssessmentTask.assessment_task_id
        ).filter(
            Category.category_name == category_name,
            CompletedAssessment.user_id == user_id,
            AssessmentTask.assessment_task_id == at_id,
            RubricCategory.rubric_id == rubric_id,
        ).order_by(
            ObservableCharacteristic.observable_characteristics_id if i == 0 else SuggestionsForImprovement.suggestion_id
        )

        if team_id is not None : ocs_sfis_query[i].filter(CompletedAssessment.team_id == team_id)
    
    # Executing the query
    ocs = ocs_sfis_query[0].distinct(ObservableCharacteristic.observable_characteristics_id).all()
    sfis = ocs_sfis_query[1].distinct(SuggestionsForImprovement.suggestion_id).all()

    return ocs,sfis

def get_course_name_by_at_id(at_id:int) -> str :
    """
    Description:
    Returns a string of the course name associated to the assessment_task_id.

    Parameters:
    at_id: int (The assessment_task_id that you want the course name of.)

    Returns:
    Course name as a string.

    Exceptions:
    None except the ones sqlalchemy + flask may raise. 
    """

    course_name = db.session.query(
        Course.course_name
    ).join(
        AssessmentTask,
        AssessmentTask.course_id == Course.course_id
    ).filter(
        AssessmentTask.assessment_task_id == at_id
    ).all()

    return course_name[0][0]

def get_assessment_task_name_by_at_id(at_id: int) -> str:
    """
    Retrieves the assessment task name for a given assessment task ID.
    
    Parameters:
    at_id: int - The assessment task ID
    
    Returns:
    str - The assessment task name
    """
    assessment_task_name = db.session.query(
        AssessmentTask.assessment_task_name
    ).filter(
        AssessmentTask.assessment_task_id == at_id
    ).first()

    return assessment_task_name[0]

def get_course_total_students(course_id: int, assessment_task_id: int) -> int:
    """
    Description:
    Returns the total number of students or teams in a course.
    
    Parameters:
    course_id : int (The id of a course)
    assessment_task_id : int (The id of an assessment task)

    Return: int (The total number of students or teams in a course.)
    """
    course_total = 0

    all_usernames_for_completed_task = get_completed_assessment_with_user_name(assessment_task_id)

    if all_usernames_for_completed_task:
        all_students_in_course = get_users_by_course_id_and_role_id(course_id, 5)
        course_total = len(all_students_in_course) 
    else:
        all_teams_in_course = get_team_members_in_course(course_id)  
        course_total =  len(all_teams_in_course) 

    return course_total

def is_admin_by_user_id(user_id: int) -> bool:
    """
    Description:
    Returns whether a certain user_id is a admin.

    Parameters:
    user_id: int (User id)
    
    Returns:
    <class 'bool'> (if the user_id is an admin)

    Exceptions: None other than what the db may raise.
    """

    is_admin = db.session.query(
        User.is_admin
    ).filter(
        User.user_id == user_id
    ).all()

    if is_admin[0][0]:
        return True
    return False

def is_super_admin_by_user_id(user_id: int) -> bool:
    """
    Description:
    Returns whether a certain user_id is the super admin (user_id == 1).

    Parameters:
    user_id: int (User id)
    
    Returns:
    <class 'bool'> (True if user_id is the super admin)
    """
    return user_id == 1

def get_admin_notifications() -> list[AdminNotification]:
    """
    Description:
    Returns all admin notifications ordered by most recent first.

    Parameters:
    None
    
    Returns:
    list[AdminNotification] (All admin notification records)
    """
    return db.session.query(AdminNotification).order_by(AdminNotification.sent_at.desc()).all()

def delete_admin_notifications(notification_ids: list[int]) -> int:
    """
    Description:
    Deletes admin notifications by their IDs.

    Parameters:
    notification_ids: <class 'list[int]'> (list of notification IDs to delete)
    
    Returns:
    int (number of records deleted)
    """
    count = db.session.query(AdminNotification).filter(
        AdminNotification.admin_notification_id.in_(notification_ids)
    ).delete(synchronize_session='fetch')
    db.session.commit()
    return count

def send_notification_update(original_id: int, sender_id: int, subject: str, message: str) -> AdminNotification:
    """
    Description:
    Creates a new AdminNotification record as an update to an existing notification.
    The new record's thread_id points back to the original notification.

    Parameters:
    original_id: <class 'int'> (the admin_notification_id of the original notification)
    sender_id: <class 'int'> (the user_id of the sender)
    subject: <class 'str'> (the subject of the update)
    message: <class 'str'> (the message body of the update)
    
    Returns:
    AdminNotification (the newly created notification record)
    """
    notification = AdminNotification(
        sender_id=sender_id,
        thread_id=original_id,
        subject=subject,
        message=message
    )
    db.session.add(notification)
    db.session.commit()
    return notification

def get_students_for_emailing(is_teams: bool, completed_at_id: int = None, at_id: int = None) -> tuple[dict[str],dict[str]]:
    """
    Description:
    Returns the needed data for emailing students who should be reciving the notification from
    their professors. Note that it can also work for it you have a at_id or completed_at_id.

    Parameters:
    is_teams: <class 'bool'> (are we looking for students associated to a team?)
    at_id: <class 'int'> (assessment Id)
    completed_at_id: <class 'int'> (Completed assessment Id)
    
    Returns:
    tuple[dict[str],dict[str]] (The students information such as first_name, last_name, last_update, and email)

    Exceptions:
    TypeError if completed_id and at_id are None.
    """
    # Note a similar function exists but its a select * query which hinders prefomance.

    if at_id is None and completed_at_id is None:
        raise TypeError("Both at_id and completed_at_id can not be <class 'NoneType'>.")

    if is_teams:
        student_info = db.session.query(
            func.max(CompletedAssessment.last_update).label('last_update'),
            User.user_id,
            User.first_name,
            User.last_name,
            User.email
        ).join(
            TeamUser,
            TeamUser.team_id == CompletedAssessment.team_id
        ).join(
            User,
            User.user_id == TeamUser.user_id
        )
    else:
        student_info = db.session.query(
            CompletedAssessment.last_update,
            User.user_id,
            User.first_name,
            User.last_name,
            User.email
        ).join(
            User,
            User.user_id == CompletedAssessment.user_id
        )

    if at_id is not None:
        student_info = student_info.filter(
            CompletedAssessment.assessment_task_id == at_id
        )
    else:
        student_info = student_info.filter(
            CompletedAssessment.completed_assessment_id == completed_at_id
        )

    if is_teams:
        student_info = student_info.group_by(
            User.user_id, User.first_name, User.last_name, User.email
        )

    return student_info.all() 

def does_team_user_exist(user_id:int, team_id:int):
    """
    Description:
    Returns true or false if the (user_id,team_id) entry exists in TeamUser table.

    Paramaters:
    user_id: <class 'int'> (User Id)
    team_id: <class 'int'> (Team Id)

    Returns:
    <class 'bool'> (If a (user_id, team_id) entry is present in TeamUser table)

    Exceptions:
    None except what the db or oem may raise.
    """
    is_entry = db.session.query(
        TeamUser.team_user_id
    ).filter(
        TeamUser.user_id == user_id,
        TeamUser.team_id == team_id
    ).all()

    if len(is_entry) == 0:
        return False
    return True

def get_num_of_adhocs(assessment_task_id:int):
    """
    Description:
    Returns the number of adhoc teams found.

    Paramaters:
    assessment_task_id: <class 'int'> (User Id)

    Returns:
    <class 'int'> (number of adhoc teams)

    Exceptions:
    None except what the db or oem may raise.
    """

    pattern = '^Team [0-9]+$'
    count = db.session.query(func.count(func.distinct(Team.team_id))).join(
        Checkin,
        and_(
            Checkin.team_number == Team.team_id,
            Checkin.assessment_task_id == assessment_task_id,
        )
    ).filter(
        Team.team_name.op('REGEXP')(pattern),
        Team.assessment_task_id == assessment_task_id
    ).scalar()
    return count

def get_adhoc_team_users(team_id):
    """
    Description:
    Returns the users of the particular ad hoc team.

    Parameters:
    team_id : <class 'int'> (specific team.)

    Returns:
    <class 'list'> (the users of the given team)

    Exceptions:
    None except what the db or oem raise.
    """
    users = db.session.query(
        User.first_name
    ).join(
        Checkin,
        Checkin.user_id == User.user_id,
    ).filter(
        Checkin.team_number == team_id,
    ).all()

    return users


@error_log
def reset_test_admins(emails: list[str]):
    """
    Sends a query to the database to reset the demo admin accounts in one transaction.

    Args:
        emails (list[str]): Emails of corresponding demo admins to reset.

    Returns:
        None

    Raises:
        NoUserForEmail: Given email did not match any user.
        UnacceptableEmail: This operation can only be performed on demo admins.
        sqlalchemy.exc.SQLAlchemyError: Transaction failed; transaction rolled back.
    """
    is_test_admin = lambda email: email.startswith("testadmin") and email.endswith(
        "@skillbuilder.edu"
    )

    fetch_course_ids = lambda user_id: select(Course.course_id).where(
        Course.admin_id == user_id
    )
    fetch_team_ids = lambda user_id: select(Team.team_id).where(
        Team.course_id.in_(fetch_course_ids(user_id))
    )
    fetch_at_ids = lambda user_id: select(AssessmentTask.assessment_task_id).where(
        AssessmentTask.course_id.in_(fetch_course_ids(user_id))
    )
    fetch_cat_ids = lambda user_id: select(
        CompletedAssessment.completed_assessment_id
    ).where(CompletedAssessment.assessment_task_id.in_(fetch_at_ids(user_id)))

    RESET_STEPS = [
        (  # Reset values to default.
            lambda user_id: update(User)
            .where(User.user_id == user_id)
            .values(
                consent=None,
                owner_id=1,
                is_admin=True,
                has_set_password=True,
                user_dark_mode=False,
            )
        ),
        # Unhook other relationships.
        (
            lambda user_id: delete(Feedback).where(
                Feedback.completed_assessment_id.in_(fetch_cat_ids(user_id))
            )
        ),
        (
            lambda user_id: delete(Checkin).where(
                Checkin.assessment_task_id.in_(fetch_at_ids(user_id))
            )
        ),
        (
            lambda user_id: delete(CompletedAssessment).where(
                CompletedAssessment.assessment_task_id.in_(fetch_at_ids(user_id))
            )
        ),
        (
            lambda user_id: update(CompletedAssessment)
            .where(CompletedAssessment.team_id.in_(fetch_team_ids(user_id)))
            .values(team_id=None)
        ),
        (
            lambda user_id: update(Feedback)
            .where(Feedback.team_id.in_(fetch_team_ids(user_id)))
            .values(team_id=None)
        ),
        (
            lambda user_id: delete(TeamUser).where(
                TeamUser.team_id.in_(fetch_team_ids(user_id))
            )
        ),
        (lambda user_id: delete(TeamUser).where(TeamUser.user_id == user_id)),
        (
            lambda user_id: update(Team)
            .where(
                Team.assessment_task_id.in_(fetch_at_ids(user_id)),
                Team.course_id.not_in(fetch_course_ids(user_id)),
            )
            .values(assessment_task_id=None)
        ),
        (
            lambda user_id: delete(Team).where(
                Team.course_id.in_(fetch_course_ids(user_id))
            )
        ),
        (
            lambda user_id: delete(AssessmentTask).where(
                AssessmentTask.course_id.in_(fetch_course_ids(user_id))
            )
        ),
        (
            lambda user_id: delete(UserCourse).where(
                UserCourse.course_id.in_(fetch_course_ids(user_id))
            )
        ),
        (lambda user_id: delete(Course).where(Course.admin_id == user_id)),
        (lambda user_id: delete(UserCourse).where(UserCourse.user_id == user_id)),
    ]
    try:
        user_ids = []
        for email in emails:
            if not is_test_admin(email):
                raise UnacceptableEmail(email)
            user = get_user_by_email(email)
            if user is None:
                raise NoUserForEmail(email)
            user_ids.append(user.user_id)

        for id in user_ids:
            for step in RESET_STEPS:
                db.session.execute(step(id))

        db.session.commit()
    except Exception as e:
        db.session.rollback()
        raise e
    return
