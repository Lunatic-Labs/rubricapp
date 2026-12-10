import { Component, createRef} from 'react';
import Cookies from 'universal-cookie';
import { logger } from '../../logger';
import 'bootstrap/dist/css/bootstrap.css';
import Button from '@mui/material/Button';
import AdminViewUsers from '../Admin/View/ViewUsers/AdminViewUsers';
import AdminViewCourses from '../Admin/View/ViewCourses/AdminViewCourses';
import RosterDashboard from '../Admin/View/ViewDashboard/RosterDashboard';
import AssessmentDashboard from '../Admin/View/ViewDashboard/AssessmentDashboard';
import AdminViewCompleteAssessmentTasks from '../Admin/View/ViewCompleteAssessmentTasks/AdminViewCompleteAssessmentTasks';
import AdminImportAssessmentTasks from '../Admin/Add/ImportTasks/AdminImportAssessmentTasks';
import CompleteAssessmentTask from '../Admin/View/CompleteAssessmentTask/CompleteAssessmentTask';
import AdminViewTeamMembers from '../Admin/View/ViewTeamMembers/AdminViewTeamMembers';
import AdminBulkUpload  from '../Admin/Add/AddUsers/AdminBulkUpload';
import StudentDashboard from '../Student/StudentDashboard'
import StudentTeamMembers from '../Student/View/Team/StudentTeamMembers';
import AdminEditTeamMembers from '../Admin/Add/AddTeam/AdminEditTeamMembers'
import TeamDashboard from '../Admin/View/ViewDashboard/TeamDashboard';
import AdminAddTeam from '../Admin/Add/AddTeam/AdminAddTeam';
import AdminAddAssessmentTask from '../Admin/Add/AddTask/AdminAddAssessmentTask';
import ButtonAppBar from './Navbar';
import { Box, Typography } from '@mui/material';
import BackButtonResource from '../Components/BackButtonResource';
import StudentConfirmCurrentTeam from '../Student/View/ConfirmCurrentTeam/StudentConfirmCurrentTeam';
import StudentViewAssessmentTaskInstructions from '../Student/View/AssessmentTask/StudentViewAssessmentTaskInstructions'
import SelectTeam from '../Student/View/SelectTeam/SelectTeam';
import CodeRequirement from '../Student/View/TeamPassword/CodeRequirement';
import StudentBuildTeam from '../Student/View/BuildTeam/StudentBuildTeam';
import StudentManageCurrentTeam from '../Student/View/BuildTeam/StudentBuildTeam';
import StudentNavigation from '../Components/StudentNavigation';
import ReportingDashboard from '../Admin/View/Reporting/ReportingDashboard';
import AdminAddCustomRubric from '../Admin/Add/AddCustomRubric/AdminAddCustomRubric';
import AdminViewCustomRubrics from '../Admin/View/ViewCustomRubrics/AdminViewCustomRubrics';
import UserAccount from './UserAccount';
import PrivacyPolicy from './PrivacyPolicy';
import ViewNotification from '../Admin/View/ViewDashboard/Notifications';
import MyNotifications from '../Admin/View/ViewDashboard/MyNotifications';
import { AssessmentTask as AssessmentTaskType } from '../../types/AssessmentTask';
import { CompleteAssessmentTask as CompleteAssessmentTaskType } from '../../types/CompleteAssessmentTask';
import { Course as CourseType } from '../../types/Course';
import { User as UserType } from '../../types/User';
import { Team as TeamType } from '../../types/Team';
import Settings from './Settings';
import ScreenHistory from './screenHistory';
import { genericResourceGET, parseRoleNames } from '../../utility';
import ManageAdminsAccessDialog from '../Components/ManageAdminAccessDialog';
import ResetDemoAdminsDialog from '../Components/ResetDemoUsersDialog';

/**
 * Creates an instance of the AppState component.
 * 
 * @constructor
 * @param {Object} props - The properties passed to the component.
 * @param {string} props.userName - Displayed in the navigation bar.
 * @param {function} props.logout - Callback for user logout.
 * @param {boolean} props.isSuperAdmin - Determines whether the user has Super Admin privileges.
 * @param {boolean} props.isAdmin - Determines whether the user has Admin privileges.
 * 
 * @property {string}   state.activeTab - Controls which view is displayed (e.g., "Users", "Courses", "StudentDashboard").
 *
 * @property {Object|null} state.user - Selected user (for editing or viewing).
 * @property {Object|null} state.addUser - Whether adding a new user.
 *
 * @property {Object|null} state.course - Selected course for editing.
 * @property {Object|null} state.addCourse - Boolean indicating new course creation.
 * @property {Object|null} state.chosenCourse - Course selected by a student.
 *
 * @property {Object|null} state.assessmentTask - Selected assessment task for editing.
 * @property {boolean} state.addAssessmentTask - Whether adding a new assessment task.
 * @property {Object|null} state.chosenAssessmentTask - Assessment task selected for viewing/working on.
 * @property {Object|null} state.chosenCompleteAssessmentTask - Loaded completed assessment.
 * @property {boolean} state.chosenCompleteAssessmentTaskIsReadOnly - Whether the completed task is read-only.
 * @property {string|null} state.unitOfAssessment - The associated unit for the selected task.
 *
 * @property {Object|null} state.team - Selected team for editing or viewing.
 * @property {boolean} state.addTeam - Whether adding a new team.
 * @property {Object|null} state.addTeamAction - Instructions passed to team editing views.
 *
 * @property {Object[]|null} state.users - User list used for team and student flows.
 * @property {Object[]|null} state.teams - Team list used across admin and student screens.
 *
 * @property {Object[]|null} state.roleNames - Role names used in assessment tasks.
 * @property {Object[]|null} state.rubricNames - Rubric names used in assessment tasks.
 *
 * @property {string|null} state.userConsent - User object for editing consent settings.
 *
 * @property {string|null} state.successMessage - Temporary UI-success message.
 * @property {number|undefined} state.successMessageTimeout - Timeout ID for clearing messages.
 *
 * @property {string|null} state.jumpToSection - Used in Complete Assessment to auto-scroll to a specific section.
 *
 * @property {Object[]|null} state.roles - All roles in the system, fetched once via GET /role on mount (not scoped to a course).
 *      Written by genericResourceGET itself (it assigns the response to the state key named by its `resource` argument),
 *      not by the .then() below. Nothing currently reads it; consumers use state.roleNameMap instead.
 * @property {Object|null} state.roleNameMap - role_id -> role_name lookup derived from state.roles, exposed app-wide via navbar.state.roleNameMap.
 */

interface AppStateProps {
    isSuperAdmin?: boolean;
    isAdmin?: boolean;
    userName?: string;
    // Required: ButtonAppBar's logout is non-optional, and the only render site
    // (Login) always supplies it.
    logout: () => void;
}

interface AppStateState {
    activeTab: string;
    user: UserType | null;
    addUser: boolean | null;
    isManageAdminAccessOpen: boolean;
    isResetDemoAdminDialogOpen:boolean;
    // Measured (not guessed) height of the SuperAdmin Users page's fixed
    // mobile bottom bar -- see bottomBarRefCallback. Starts at a reasonable
    // guess so there's no visible jump before the first real measurement.
    bottomBarHeight: number;
    course: CourseType | null;
    addCourse: boolean | null;
    assessmentTask: AssessmentTaskType | null;
    addAssessmentTask: boolean;
    chosenAssessmentTask: AssessmentTaskType | null;
    chosenCompleteAssessmentTask: CompleteAssessmentTaskType | null;
    unitOfAssessment: boolean | null;
    chosenCompleteAssessmentTaskIsReadOnly: boolean;
    team: TeamType | null;
    addTeam: boolean;
    teams: TeamType[] | null;
    users: UserType[] | null;
    chosenCourse: CourseType | null;
    roleNames: string[] | null;
    rubricNames: string[] | null;
    userConsent: UserType | null;
    addTeamAction: string | null;
    successMessage: string | null;
    successMessageTimeout: ReturnType<typeof setTimeout> | undefined;
    addCustomRubric: boolean | null;
    selectedRubricId: number | null;
    jumpToSection: string | null;
    skipInstructions?: boolean;
    isLoaded?: boolean | null;
    darkMode?: boolean;
    roles: { role_id: string; role_name: string }[] | null;
    roleNameMap: Record<string, string> | null;
}

// The part of AppState that describes which screen is showing and what it is
// showing. Going Back restores these fields; the rest are app-wide (the success
// toast, dark mode, the role lookup) and keep their current values.
type ScreenState = Omit<AppStateState, 'successMessage' | 'successMessageTimeout' | 'isLoaded' | 'darkMode' | 'roles' | 'roleNameMap'>;

const screenStateOf = ({ successMessage, successMessageTimeout, isLoaded, darkMode, roles, roleNameMap, ...screen }: AppStateState): ScreenState => screen;

class AppState extends Component<AppStateProps, AppStateState> {
    Reset!: (listOfElements: string[]) => void;
    ViewCTwithAT!: (assessmentTasks: AssessmentTaskType[], atId: number) => void;
    confirmCreateResource!: (resource: string, delay?: number) => void;
    resetJump!: () => void;
    setAddAssessmentTaskTabWithAssessmentTask!: (assessmentTasks: AssessmentTaskType[], assessmentTaskId: number, course: CourseType, roleNames: string[], rubricNames: string[]) => void;
    setAddCourseTabWithCourse!: (courses: CourseType[], courseId: number | null, tab: string) => void;
    setCoursesTabWithUser!: (users: UserType[], userId: number) => void;
    setAddCustomRubric!: (addCustomRubric: boolean | null) => void;
    setSelectedRubricId!: (rubricId: number | null) => void;
    setAddTeamTabWithTeam!: (teams: TeamType[], teamId: number, users: UserType[], tab: string, addTeamAction: string | null) => void;
    setAddTeamTabWithUsers!: (users: UserType[]) => void;
    setAddUserTabWithUser!: (users: UserType[], userId: number) => void;
    setViewUserTabWithUser!: (users: UserType[], userId: number) => void;
    setAssessmentTaskInstructions!: (assessmentTasks: AssessmentTaskType[], assessmentTaskId: number, completedAssessments?: CompleteAssessmentTaskType[] | CompleteAssessmentTaskType | null, options?: { readOnly?: boolean; skipInstructions?: boolean }) => void;
    setCompleteAssessmentTaskTabWithID!: (assessmentTask: AssessmentTaskType | null) => void;
    setConfirmCurrentTeam!: (assessmentTasks: AssessmentTaskType[], assessmentTaskId: number, switchTeam: boolean) => void;
    setEditConsentWithUser!: (userId: number, users: UserType[]) => void;
    setNewTab!: (newTab: string) => void;
    setSelectCurrentTeam!: (assessmentTasks: AssessmentTaskType[], assessmentTaskId: number) => void;
    setStudentDashboardWithCourse!: (courseId: number, courses: CourseType[]) => void;
    setSuccessMessage!: (message: string | null) => void;
    setViewCompleteAssessmentTaskTabWithAssessmentTask!: (completedAssessmentTasks: CompleteAssessmentTaskType[] | null, completedAssessmentId: number | null, chosenAssessmentTask: AssessmentTaskType | null, jumpId?: string | null) => void;
    setViewAssessmentDashboardwithCourse!: (courseId: number, courses: CourseType[]) => void;

    // Records each screen change in browser history so Back and Forward move
    // between screens. See screenHistory.ts.
    private screenHistory = new ScreenHistory<ScreenState>(
        (screen) => screen.activeTab,
        (screen) => this.setState(screen),
    );

    private adminViewUsersRef = createRef<AdminViewUsers>();

    // A callback ref, not createRef: the bottom bar only exists while
    // activeTab==="SuperAdminUsers", so a plain ref set up once in
    // componentDidMount could miss it entirely (e.g. a non-SuperAdmin who
    // starts on a different tab) or go stale across tab switches. This
    // starts/stops observing exactly when the node mounts/unmounts instead.
    private bottomBarResizeObserver: ResizeObserver | null = null;

    private bottomBarRefCallback = (node: HTMLDivElement | null) => {
        this.bottomBarResizeObserver?.disconnect();
        this.bottomBarResizeObserver = null;

        if (node) {
            this.bottomBarResizeObserver = new ResizeObserver((entries) => {
                const entry = entries[0];
                if (entry) {
                    this.setState({ bottomBarHeight: Math.ceil(entry.contentRect.height) });
                }
            });
            this.bottomBarResizeObserver.observe(node);
        }
    };

    constructor(props: AppStateProps) {
        super(props);
        
        // --Checks for access token and/or user tokens-- 
        // Redirects user to root path if unable to authenticate
        const cookies =new Cookies();
        if (!cookies.get('access_token') || !cookies.get('user')){
            window.location.href = '/';
            return
        }
        
        this.state = {
            activeTab: this.props.isSuperAdmin ? "SuperAdminUsers" : "Courses",

            isManageAdminAccessOpen:false,
            isResetDemoAdminDialogOpen:false,
            bottomBarHeight: 84,

            user: null,
            addUser: null,

            course: null,
            addCourse: null,

            assessmentTask: null,
            addAssessmentTask: true,

            chosenAssessmentTask: null,
            chosenCompleteAssessmentTask: null,
            unitOfAssessment: null,
            chosenCompleteAssessmentTaskIsReadOnly: false,

            team: null,
            addTeam: true,

            teams: null,
            users: null,

            chosenCourse: null,

            roleNames: null,
            rubricNames: null,
            userConsent: null,

            addTeamAction: null,
            
            successMessage: null,
            successMessageTimeout: undefined,

            addCustomRubric: null,
            selectedRubricId: null,
            jumpToSection: null,

            isLoaded: null,
            darkMode: false,

            // Populated by componentDidMount's GET /role call; exposed app-wide
            // via navbar.state so any screen can look up role names without its own fetch.
            roles: null,
            roleNameMap: null,
        }

        /**
         * @method setNewTab - Changes the active page/tab displayed within the application.
         * @param {string} newTab - The name of the tab/view to navigate to. 
         */

        this.setNewTab = (newTab: string) => {
            this.setState({
                activeTab: newTab
            });
        }

        /**
         * @method setAddUserTabWithUser - Prepares user editing state and navigates to the AddUser page.
         * @param {Array<Object>} users - List of user objects.
         * @param {number|string} userId - The ID of the user being edited.
         */

        this.setAddUserTabWithUser = (users: UserType[], userId: number) => {
            const newUser = users.find(u => u.user_id === userId) ?? null;

            this.setState({
                activeTab: "AddUser",
                user: newUser,
                addUser: false
            });
        }

        /**
         * @method setCoursesTabWithUser - Prepares course editing or viewing state, depending on user selection.
         * @param {Array<Object>} users - List of user objects.
         * @param {number|string} userId - The ID of the user being edited.
         */

        this.setCoursesTabWithUser = (users: UserType[], userId: number) => {
            const viewUser = users.find(u => u.user_id === userId) ?? null;
            
            this.setState({
                activeTab: "Courses",
                user: viewUser,
                addUser: false
            });
        }

        /**
         * @method setAddCourseTabWithCourse - Prepares course editing or viewing state, depending on user selection.
         * @param {Array<Object>} courses - List of course objects.
         * @param {number|string|null} courseId - ID of the course to load, or null when creating a new course.
         * @param {string} tab - The tab to switch to ("AddCourse", "Users", etc.).
         */

        this.setAddCourseTabWithCourse = (courses: CourseType[], courseId: number | null, tab: string) => {
            if (courses.length === 0 && courseId === null && tab === "AddCourse") {
                this.setState({
                    activeTab: tab,
                    course: null,
                    addCourse: true
                });

            } else {
                const newCourse = courses.find(c => c.course_id === courseId) ?? null;

                if (tab === "Users") {
                    this.setState({
                        activeTab: tab,
                        chosenCourse: newCourse
                    });

                } else {
                    this.setState({
                        activeTab: tab,
                        course: newCourse,
                        addCourse: false
                    });
                }
            }
        }

        /**
         * @method setAssessmentTaskInstructions - Loads assessment instructions and optionally completed assessments.
         * @param {Array<Object>} assessmentTasks - List of assessment tasks.
         * @param {number|string} assessmentTaskId - The assessment task ID.
         * @param {Array<Object>|Object|null} completedAssessments - Completed assessments or null.
         * @param {Object} [options={}] - Additional configuration.
         * @param {boolean} [options.readOnly=false] - Whether the task is read-only.
         * @param {boolean} [options.skipInstructions=false] - Whether to skip instructions.
         */

        this.setAssessmentTaskInstructions = (assessmentTasks: AssessmentTaskType[], assessmentTaskId: number, completedAssessments: CompleteAssessmentTaskType[] | CompleteAssessmentTaskType | null = null, {
            readOnly = false,
            skipInstructions = false
        }={}) => {

            var completedAssessment: CompleteAssessmentTaskType | null = null;

            if (completedAssessments) {
                if (!Array.isArray(completedAssessments) &&
                    completedAssessments.assessment_task_id === assessmentTaskId) {
                    // Single CAT object passed - use it directly
                    completedAssessment = completedAssessments;
                }
                // If it's an array, search for matching assessment_task_id
                else if (Array.isArray(completedAssessments)) {
                    completedAssessment = completedAssessments.find(
                        (cat: CompleteAssessmentTaskType) => cat.assessment_task_id === assessmentTaskId
                    ) ?? null;
                }
            }

            const assessmentTask = assessmentTasks.find(
                (at: AssessmentTaskType) => at.assessment_task_id === assessmentTaskId
            ) ?? null;

            this.setState({
                activeTab: "AssessmentTaskInstructions",
                chosenCompleteAssessmentTask: completedAssessments ? completedAssessment : null,
                chosenAssessmentTask: assessmentTask,
                unitOfAssessment: assessmentTask?.unit_of_assessment ?? null,
                chosenCompleteAssessmentTaskIsReadOnly: readOnly,
                skipInstructions: skipInstructions
            });
        }

        /**
         * @method setConfirmCurrentTeam - Navigates to ConfirmCurrentTeam or CodeRequired.
         * @param {Array<Object>} assessmentTasks - Assessment tasks.
         * @param {number|string} assessmentTaskId - The task ID.
         * @param {boolean} switchTeam - Whether switching teams is required.
         */

        this.setConfirmCurrentTeam = (assessmentTasks: AssessmentTaskType[], assessmentTaskId: number, switchTeam: boolean) => {
            const assessmentTask = assessmentTasks.find(at => at.assessment_task_id === assessmentTaskId) ?? null;

            const tab = switchTeam ? "CodeRequired" : "ConfirmCurrentTeam"

            this.setState({
                activeTab: tab,
                chosenAssessmentTask: assessmentTask,
                unitOfAssessment: assessmentTask?.unit_of_assessment ?? null
            });
        }

        /**
         * @method setSelectCurrentTeam - Opens the SelectTeam screen.
         * @param {Array<Object>} assessmentTasks - Assessment tasks.
         * @param {number|string} assessmentTaskId - Selected task ID.
         */

        this.setSelectCurrentTeam = (assessmentTasks: AssessmentTaskType[], assessmentTaskId: number) => {
            const assessmentTask = assessmentTasks.find(at => at.assessment_task_id === assessmentTaskId) ?? null;

            this.setState({
                activeTab: "SelectTeam",
                chosenAssessmentTask: assessmentTask,
                unitOfAssessment: assessmentTask?.unit_of_assessment ?? null
            });
        }

        /**
         * @method setAddAssessmentTaskTabWithAssessmentTask - Opens assessment task editing with selected task details.
         * @param {Array<Object>} assessmentTasks - Assessment tasks.
         * @param {number|string} assessmentTaskId - Task ID.
         * @param {Object} course - The course object.
         * @param {Array<string>} roleNames - Available role names.
         * @param {Array<string>} rubricNames - Available rubric names.
         */

        this.setAddAssessmentTaskTabWithAssessmentTask = (assessmentTasks: AssessmentTaskType[], assessmentTaskId: number, course: CourseType, roleNames: string[], rubricNames: string[]) => {
            const newAssessmentTask = assessmentTasks.find(at => at.assessment_task_id === assessmentTaskId) ?? null;

            this.setState({
                activeTab: "AddTask",
                course: course,
                assessmentTask: newAssessmentTask,
                addAssessmentTask: false,
                roleNames: roleNames,
                rubricNames: rubricNames
            });
        }

        /**
         * @method setCompleteAssessmentTaskTabWithID - Opens completed assessment details.
         * @param {Object|null} assessmentTask - Assessment task or null.
         */

        this.setCompleteAssessmentTaskTabWithID = (assessmentTask: AssessmentTaskType | null) => {
            if(assessmentTask && assessmentTask.unit_of_assessment !== undefined){
                this.setState({
                    activeTab: "ViewComplete",
                    chosenAssessmentTask: assessmentTask,
                    unitOfAssessment: assessmentTask.unit_of_assessment
                });
            }
            else {
                this.setState({
                    activeTab: "ViewComplete",
                    chosenAssessmentTask: null,
                    unitOfAssessment: null
                });
            }
        }

        /**
         * @method setAddTeamTabWithTeam - Opens AddTeam with selected team.
         * @param {Array<Object>} teams - Team list.
         * @param {number|string} teamId - Team ID.
         * @param {Array<Object>} users - Associated user list.
         * @param {string} tab - Tab to activate.
         * @param {string|null} addTeamAction - Action descriptor.
         */

        this.setAddTeamTabWithTeam = (teams: TeamType[], teamId: number, users: UserType[], tab: string, addTeamAction: string | null) => {
            const newTeam = teams.find(t => t.team_id === teamId) ?? null;

            this.setState({
                activeTab: tab,
                team: newTeam,
                addTeam: false,
                users: users,
                addTeamAction: addTeamAction
            });
        }

        /**
         * @method setAddTeamTabWithUsers - Opens AddTeam with only users provided.
         * @param {Array<Object>} users - User list.
         */

        this.setAddTeamTabWithUsers = (users: UserType[]) => {
            this.setState({
                activeTab: "AddTeam",
                users: users
            })
        }

        /**
         * @method resetJump - Clears jumpToSection.
         */

        // Use this as a callback Function to prevent jump data from being sticky.
        this.resetJump = () => {
            this.setState({
                jumpToSection: null,
            })
        };

        /**
         * @method setViewCompleteAssessmentTaskTabWithAssessmentTask - Loads a completed assessment view.
         * @param {Array<Object>|null} completedAssessmentTasks - Completed tasks list.
         * @param {number|string|null} completedAssessmentId - Completed task ID.
         * @param {Object|null} chosenAssessmentTask - The assessment task.
         * @param {string|null} jumpId - Section to auto-scroll to.
         */

        // The ===null section of the next line is not permanent. 
        // The only purpose was to test to see if we could see the "My Assessment Task" 
        // on the student dashboard
        // When you click "complete" on the "TO DO" column the completed fields were null 
        // thus it would not display anything
        // By adding === null as a test case, we were able to have it populate.
        this.setViewCompleteAssessmentTaskTabWithAssessmentTask = (completedAssessmentTasks: CompleteAssessmentTaskType[] | null, completedAssessmentId: number | null, chosenAssessmentTask: AssessmentTaskType | null, jumpId: string | null = null) => {
            if (completedAssessmentTasks === null && completedAssessmentId === null && chosenAssessmentTask === null) {
                this.setState({
                    activeTab: "CompleteAssessment",
                    chosenAssessmentTask: null,
                    unitOfAssessment: null,
                    chosenCompleteAssessmentTask: null,
                    chosenCompleteAssessmentTaskIsReadOnly: false,
                    jumpToSection: jumpId,
                }, () =>{
                    if(jumpId !== null){
                        this.resetJump();
                    }
                }
            );

            } else {
                const newCompletedAssessmentTask = completedAssessmentTasks?.find(
                    cat => cat.completed_assessment_id === completedAssessmentId
                ) ?? null;

                this.setState({
                    activeTab: "CompleteAssessment",
                    chosenCompleteAssessmentTask: newCompletedAssessmentTask,
                    chosenCompleteAssessmentTaskIsReadOnly: false,
                    chosenAssessmentTask: chosenAssessmentTask,
                    unitOfAssessment: chosenAssessmentTask?.unit_of_assessment ?? null,
                    jumpToSection: jumpId,
                }, () => {
                    if(jumpId !== null){
                        this.resetJump();
                    }
                }
            );
            }
        }; 

        /**
         * @method ViewCTwithAT - Loads completed task view using only assessment task.
         * @param {Array<Object>} assessmentTasks - Assessment task list.
         * @param {number|string} atId - Assessment ID.
         */

        this.ViewCTwithAT = (assessmentTasks: AssessmentTaskType[], atId: number) => {
            const selectedAssessment = assessmentTasks.find(at => at.assessment_task_id === atId) ?? null;

            this.setState({
                activeTab: "CompleteAssessment",
                chosenAssessmentTask: selectedAssessment,
                unitOfAssessment: selectedAssessment?.unit_of_assessment ?? null
            });
        };

        /**
         * @method setEditConsentWithUser - Opens user consent editing.
         * @param {number|string} userId - User ID.
         * @param {Array<Object>} users - User list.
         */

        this.setEditConsentWithUser = (userId: number, users: UserType[]) => {
            const newUser = users.find(u => u.user_id === userId) ?? null;

            this.setState({
                activeTab: "EditConsent",
                userConsent: newUser
            });
        }

        /**
         * @method setStudentDashboardWithCourse - Navigates student to dashboard with chosen course.
         * @param {number|string} courseId - Course ID.
         * @param {Array<Object>} courses - Course list.
         */

        this.setStudentDashboardWithCourse = (courseId: number, courses: CourseType[]) => {
            const chosenCourse = courses.find(c => c.course_id === courseId) ?? null;

            this.setState({
                activeTab: "StudentDashboard",
                chosenCourse: chosenCourse
            });
        }

        /**
         * @method setStudentDashboardWithCourse - Navigates student to dashboard with chosen course.
         * @param {number|string} courseId - Course ID.
         * @param {Array<Object>} courses - Course list.
         */

        this.setViewAssessmentDashboardwithCourse = (courseId: number, courses: CourseType[]) => {
            const chosenCourse = courses.find(c => c.course_id === courseId) ?? null;

            this.setState({
                activeTab: "AssessmentTasks",
                chosenCourse: chosenCourse
            });
        }

        /**
         * @method setAddCustomRubric - Opens custom rubric creation.
         * @param {Object} addCustomRubric - Rubric config object.
         */

        this.setAddCustomRubric = (addCustomRubric: boolean | null) => {
            this.setState((prevState) => ({
                activeTab: "AddCustomRubric",
                addCustomRubric: addCustomRubric,
                selectedRubricId: addCustomRubric === true ? null : prevState.selectedRubricId
            }));
        }

        this.setSelectedRubricId = (rubricId: number | null) => {
            this.setState({
                selectedRubricId: rubricId
            });
        }

        

        /**
         * @method confirmCreateResource - Handles post-save navigation after creating resources.
         * @param {string} resource - Resource type (User, Course, Task, etc.).
         * @param {number} [delay=1000] - Navigation delay.
         */

        this.confirmCreateResource = (resource: string, delay = 1000) => {
            setTimeout(() => {
                if (document.getElementsByClassName("alert-danger")[0] === undefined) {
                    if (resource === "User" || resource === "UserBulkUpload") {
                        this.setState({
                            activeTab: this.props.isSuperAdmin ? "SuperAdminUsers" : "Users",
                            user: null,
                            addUser: null
                        });
                        
                        if (resource === "UserBulkUpload") {
                            this.setSuccessMessage("The user bulk upload was successful!");
                        }

                    } else if (resource === "Course") {
                        this.setState({
                            activeTab: "Courses",
                            course: null,
                            addCourse: null
                        });

                    } else if (resource === "AssessmentTask") {
                        this.setState({
                            activeTab: "AssessmentTasks",
                            assessmentTask: null,
                            addAssessmentTask: true
                        });

                    } else if (resource === "ImportAssessmentTasks") {
                        this.setState({
                            activeTab: "AssessmentTasks"
                        });

                    } else if (resource === "Team" || resource === "TeamBulkUpload") {
                        this.setState({
                            activeTab: "Teams",
                            team: null,
                            addTeam: true
                        });
                        
                        if (resource === "TeamBulkUpload") {
                            this.setSuccessMessage("The team bulk upload was successful!");
                        }

                    } else if (resource==="TeamMembers") {
                        this.setState({
                            activeTab: "TeamMembers",
                            addTeamAction: null
                        });

                    } else if (resource==="CompleteTask") {
                        this.setState({
                            activeTab: "ViewComplete",
                            chosenCompleteAssessmentTask: null
                        });

                    } else if(resource==="StudentCompleteTask") {
                        this.setState({
                            activeTab: "StudentDashboard",
                            chosenAssessmentTask: null,
                            unitOfAssessment: null
                        });
                    } else if (resource==="CreateCustomRubric") {
                        this.setState({
                            activeTab: "AddCustomRubric"
                        });
                    } else if (resource==="MyCustomRubrics") {
                        this.setState({
                            activeTab: "MyCustomRubrics"
                        });
                    } else if (resource==="SuperAdminUsers") {
                        this.setState({
                            activeTab: "SuperAdminUsers",
                            user: null,
                            addUser: null
                        });
                    }
                }
            }, delay);
        }

        /**
         * @method Reset - Clears a list of HTML input elements.
         * @param {Array<string>} listOfElements - Array of element IDs.
         */

        this.Reset = (listOfElements: string[]) => {
            for (var element = 0; element < listOfElements.length; element++) {
                const el = document.getElementById(listOfElements[element]!) as HTMLInputElement;
                if (el) {
                    el.value = "";
                    if (el.getAttribute("type") === "checkbox") {
                        el.checked = false;
                    }
                }
            }
        }
        
        /**
         * @method setSuccessMessage - Shows a temporary success message.
         * @param {string|null} newSuccessMessage - Message to display.
         */

        this.setSuccessMessage = (newSuccessMessage: string | null) => {
            clearTimeout(this.state.successMessageTimeout);
            
            const timeoutId = setTimeout(() => {
                this.setState({
                    successMessage: null,
                    successMessageTimeout: undefined,
                });
            }, 3000);
            
            this.setState({
                successMessage: newSuccessMessage,
                successMessageTimeout: timeoutId,
            });
        };
    }

    // The commented out code below saves the state of the Navbar,
    // thus saving the current page the user is on and any corresponding data.
    // Until further testing has been done on the FrontEnd for bug testing,
    // the code below will remain commented out!

    // componentDidMount() {
    //     const data = window.localStorage.getItem('SKILBUILDER_STATE_NAVBAR_DATA');
    //     if (data !== null) this.setState(JSON.parse(data));
    // }

    // componentDidUpdate() {
    //     window.localStorage.setItem('SKILBUILDER_STATE_NAVBAR_DATA', JSON.stringify(this.state));
    // }

    // !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!! //
    // THE COMMENTED OUT CODE ABOVE DOES NOT RELATE TO THE CODE BELOW //
    // !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!! //

    // This code here was added for rendering darkmode if the user has set
    // it as thier preferance.
    // componentDidMount can be modified to accomodate more functions as the
    // app is updated.
    componentDidMount() {
        // A push notification's notificationclick handler (public/push-sw.js)
        // navigates here with this marker rather than postMessage-ing an
        // already-open tab, since that would miss any tab that hasn't reached
        // this component yet (e.g. still on the login screen). Works the same
        // way whether the click opened a fresh tab or navigated an existing
        // one, on both desktop and mobile.
        if (this.state) {
            const params = new URLSearchParams(window.location.search);
            if (params.get('view') === 'notifications') {
                params.delete('view');
                const newSearch = params.toString();
                window.history.replaceState({}, '', `${window.location.pathname}${newSearch ? `?${newSearch}` : ''}`);
                // Students get this same marker from their own "feedback is ready"
                // push, but /my_admin_notifications (what this page fetches) is
                // admin-only -- routing them here would fail that request and
                // trip the generic client's logout-on-auth-failure handling.
                // There's no student-facing equivalent of this page yet, so just
                // leave them on their normal default tab instead of guessing one.
                if (this.props.isAdmin || this.props.isSuperAdmin) {
                    this.setState({ activeTab: 'MyNotifications' });
                }
            }
        }

        const cookies = new Cookies();
        const user = cookies.get('user');

        // if users darkmode preferance is saved in cookies it will be loaded.
        if (user && user.user_dark_mode) {
            document.body.classList.add('mode');
        } else {
            document.body.classList.remove('mode');
        }
        
        // if darkmode is not saved in cookies, the API will be called to check
        // the backend if the user has darkmode preferance set to 'true'
        // cookies.get returns undefined (not null) when the cookie is absent,
        // so this must be a loose check or a missing cookie crashes user["user_id"] below.
        if (user != null) {
            // Fetch all users to find the current user's dark mode preference.
            // IMPORTANT: We must NOT set this.state.user here — that state is reserved
            // for the edit-user flow (setAddUserTabWithUser). Setting it here causes a
            // race condition that breaks AdminAddUser (shows "Edit User" instead of "Add User").
            // Falls back to the cookie's dark mode preference on any failure
            // (server error or network error — genericResourceGET resolves,
            // it does not reject, for either case).
            const applyDarkModeFallback = () => {
                const darkMode = user["user_dark_mode"] || false;
                this.setState({ darkMode }, () => {
                    if (darkMode) {
                        document.body.classList.add('mode');
                    } else {
                        document.body.classList.remove('mode');
                    }
                });
            };

            genericResourceGET(
                `/user?user_id=${user["user_id"]}`,
                "users",
                this
            ).then(result => {
                if (result !== undefined && result["users"] != null) {
                    const currentUser = Array.isArray(result["users"])
                        ? result["users"].find((u: any) => u["user_id"] === user["user_id"])
                        : result["users"];

                    if (currentUser) {
                        const darkMode = currentUser["user_dark_mode"] ?? false;
                        this.setState({ darkMode }, () => {
                            if (darkMode) {
                                document.body.classList.add('mode');
                            } else {
                                document.body.classList.remove('mode');
                            }
                        });
                    } else {
                        applyDarkModeFallback();
                    }
                } else {
                    logger.error("Error fetching user data:", result?.errorMessage);
                    applyDarkModeFallback();
                }
            });
        }

        // Fetch all roles once on mount so any screen can read role names
        // via navbar.state.roleNameMap without its own /role fetch.
        // genericResourceGET already sets state.roles from the response, so only the
        // derived lookup needs to be set here.
        genericResourceGET(`/role`, "roles", this).then(result => {
            if (result !== undefined && result["roles"] != null) {
                this.setState({
                    roleNameMap: parseRoleNames(result["roles"])
                });
            }
        });

        // The constructor returns without setting state when the auth cookies
        // are missing, after starting a redirect to '/'.
        if (this.state) {
            this.screenHistory.start(screenStateOf(this.state));
        }
    }

    componentDidUpdate() {
        if (this.state) {
            this.screenHistory.record(screenStateOf(this.state));
        }
    }

    componentWillUnmount() {
        this.screenHistory.stop();
        this.bottomBarResizeObserver?.disconnect();
    }

    render() {
        return (
            <Box className="app-body">
                <ButtonAppBar
                    userName={this.props.userName}
                    logout={this.props.logout}
                    setNewTab={this.setNewTab}
                    isAdmin={Boolean(this.props.isAdmin || this.props.isSuperAdmin)}
                />

                {/*
                    The "this.state.activeTab" state variable is used to determine what should be
                    displayed on a per tab basis. Any create, save, clear, and cancel buttons are
                    found in these sections. If an additional page needs to be created, it will be
                    imported at the beginning of this file.
                */}

                {this.state.activeTab==="SuperAdminUsers" &&
                    <Box className="page-spacing" sx={{ pt: { xs: 0.5, sm: undefined }, pb: { xs: `${this.state.bottomBarHeight + 16}px`, sm: 0 } }}>
                        <Box sx={{
                            display: 'flex',
                            flexDirection: { xs: 'column', sm: 'row' },
                            justifyContent: 'space-between',
                            alignItems: { xs: 'stretch', sm: 'center' },
                            gap: { xs: 1.5, sm: 2 },
                        }}>
                            <Typography data-testid="super-admin-title" sx={{fontWeight:'700'}} variant="h5">
                                Users
                            </Typography>
                            {/* On mobile this bar is pinned flush to the bottom of
                                the viewport, like a native app's bottom toolbar (e.g.
                                Chrome's own tab-bar) -- it never scrolls away, and
                                the page content above gets matching bottom padding
                                (pb on page-spacing, above) so the last list item is
                                never hidden behind it. Flush against the edge (not
                                raised) so there's no gap showing the page background
                                through underneath it. The shadow is the header's own
                                default elevation (MUI's shadows[4]) with every
                                y-offset's sign flipped, so it casts upward onto the
                                content instead of downward -- same shadow, mirrored.
                                Unchanged on desktop, where it still renders inline
                                next to the title. A fixed flex-basis
                                (flex: '1 1 0' + minWidth: 0) let all four
                                share one row by shrinking indefinitely,
                                which never actually triggers a wrap --
                                at 320px that's ~70px per button, too
                                narrow for "View Notifications" and the
                                text overflowed its own button. A real
                                2-column grid at xs guarantees exactly 2
                                per row instead, and ref measures its
                                actual rendered height (bottomBarHeight,
                                used for the page's pb above) instead of
                                guessing a fixed pixel value that could
                                fall short if the buttons ever wrap to
                                more lines than expected. */}
                            <Box
                                ref={this.bottomBarRefCallback}
                                sx={{
                                display: { xs: 'grid', sm: 'flex' },
                                gridTemplateColumns: { xs: '1fr 1fr', sm: undefined },
                                flexWrap: { sm: 'wrap' },
                                gap: { xs: 0.75, sm: 2.5 },
                                position: { xs: 'fixed', sm: 'static' },
                                bottom: { xs: 0, sm: 'auto' },
                                left: { xs: 0, sm: 'auto' },
                                right: { xs: 0, sm: 'auto' },
                                zIndex: { xs: 1100, sm: 'auto' },
                                bgcolor: { xs: 'background.paper', sm: 'transparent' },
                                boxShadow: {
                                    xs: '0px -2px 4px -1px rgba(0,0,0,0.2), 0px -4px 5px 0px rgba(0,0,0,0.14), 0px -1px 10px 0px rgba(0,0,0,0.12)',
                                    sm: 'none',
                                },
                                p: { xs: 1, sm: 0 },
                            }}>
                                <Button
                                    className="primary-color"
                                    variant='contained'
                                    sx={{ flex: { sm: '0 0 auto' }, minWidth: 0, fontSize: { xs: '0.7rem', sm: '0.875rem' }, lineHeight: { xs: 1.15, sm: undefined }, py: { xs: '4px', sm: undefined }, px: { xs: '6px', sm: undefined } }}
                                    onClick={() => {
                                        this.setState({
                                            activeTab: "AddUser",
                                            user: null,
                                            addUser: true
                                        });
                                    }}
                                >
                                    Add User
                                </Button>
                                <Button
                                    className="primary-color"
                                    variant='contained'
                                    sx={{ flex: { sm: '0 0 auto' }, minWidth: 0, fontSize: { xs: '0.7rem', sm: '0.875rem' }, lineHeight: { xs: 1.15, sm: undefined }, py: { xs: '4px', sm: undefined }, px: { xs: '6px', sm: undefined } }}
                                    onClick={() => {
                                        this.setState({
                                            isManageAdminAccessOpen: true,
                                        });
                                    }}
                                >
                                    Manage Admins
                                </Button>
                                <Button
                                    className="primary-color"
                                    variant='contained'
                                    sx={{ flex: { sm: '0 0 auto' }, minWidth: 0, fontSize: { xs: '0.7rem', sm: '0.875rem' }, lineHeight: { xs: 1.15, sm: undefined }, py: { xs: '4px', sm: undefined }, px: { xs: '6px', sm: undefined } }}
                                    onClick={() => {
                                        this.setState({
                                            isResetDemoAdminDialogOpen:true,
                                        });
                                    }}
                                >
                                    Reset Demo Users
                                </Button>
                                <Button
                                    className="primary-color"
                                    variant='contained'
                                    sx={{ flex: { sm: '0 0 auto' }, minWidth: 0, fontSize: { xs: '0.7rem', sm: '0.875rem' }, lineHeight: { xs: 1.15, sm: undefined }, py: { xs: '4px', sm: undefined }, px: { xs: '6px', sm: undefined } }}
                                    onClick={() => {
                                        this.setState({
                                            activeTab: "ViewNotification",
                                            user: null,
                                            addUser: true
                                        });
                                    }}
                                >
                                    View Notifications
                                </Button>
                            </Box>
                        </Box>
                        <AdminViewUsers
                            ref={this.adminViewUsersRef}
                            navbar={this}
                        />
                        <ManageAdminsAccessDialog
                            open={this.state.isManageAdminAccessOpen}
                            onClose={() => this.setState({isManageAdminAccessOpen:false})}
                            onSuccess={() => this.adminViewUsersRef.current?.fetchData()}
                            onError={(message) => this.adminViewUsersRef.current?.setErrorMessage(message)}
                        />
                        <ResetDemoAdminsDialog
                            open={this.state.isResetDemoAdminDialogOpen}
                            onClose={() => this.setState({isResetDemoAdminDialogOpen:false})}
                            onSuccess={() => this.adminViewUsersRef.current?.fetchData()}
                            onError={(message) => this.adminViewUsersRef.current?.setErrorMessage(message)}
                        />
                    </Box>
                }

                {this.state.activeTab==="Users" &&
                    <Box className="page-spacing">
                        <RosterDashboard
                            navbar={this}
                        />
                    </Box>
                }

                {(this.state.activeTab==="BulkUpload" || this.state.activeTab==="AdminTeamBulkUpload") &&
                    <Box className="page-spacing">
                        <BackButtonResource
                            navbar={this}
                            tabSelected={this.state.activeTab === "BulkUpload" ? "User" : "Team"}
                        />

                        <AdminBulkUpload
                            navbar={this}
                            tab={this.state.activeTab}
                        />
                    </Box>
                }
                
                {this.state.activeTab==="AddCustomRubric" &&
                  <Box className="page-spacing">
                      <BackButtonResource
                          navbar={this}
                          tabSelected={"MyCustomRubrics"}
                      />

                      <AdminAddCustomRubric
                          navbar={this}
                      />
                  </Box>
                }

                {this.state.activeTab==="AddUser" &&
                    <Box className="page-spacing">
                        <BackButtonResource
                            navbar={this}
                            tabSelected={"User"}
                        />

                        <AdminViewUsers
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab==="Courses" &&
                    <Box className="page-spacing">
                        {this.props.isSuperAdmin && 
                        <BackButtonResource
                          navbar={this}
                          tabSelected={"SuperAdminUsers"}
                        />
                        }
                        <AdminViewCourses
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab==="AddCourse" &&
                    <Box className="page-spacing">
                        <BackButtonResource
                            navbar={this}
                            tabSelected={"Course"}
                        />

                        <AdminViewCourses
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab==="BuildNewTeam" &&
                    <Box className="page-spacing">
                        <StudentBuildTeam
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab==="ManageCurrentTeam" &&
                    <Box className="page-spacing">
                        <StudentManageCurrentTeam
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab === "AddTask" &&
                    <Box className="page-spacing">
                        <BackButtonResource
                            navbar={this}
                            tabSelected={"AssessmentTask"}
                        />

                        <AdminAddAssessmentTask
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab==="AddTeam" &&
                    <Box className="page-spacing">
                        <BackButtonResource
                            navbar={this}
                            tabSelected={"Team"}
                        />

                        <AdminAddTeam
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab==="Teams" &&
                    <Box className="page-spacing" data-testid="team-dashboard">
                        <TeamDashboard
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab==="StudentDashboard" &&
                    <Box className="page-spacing">
                        <Box>
                            <StudentNavigation
                                navbar={this}
                                tabSelected={"Course"}
                            />
                        </Box>

                        <StudentDashboard
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab==="TeamMembers" &&
                    <Box className="page-spacing">
                        <BackButtonResource
                            navbar={this}
                            tabSelected={"Team"}
                        />

                        <AdminViewTeamMembers
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab==="StudentTeamMembers" &&
                    <Box className="page-spacing">
                        <StudentTeamMembers
                            navbar={this}
                        />

                        <Button
                            style={{
                                backgroundColor: "black",
                                color: "white",
                                margin: "10px 5px 5px 0"
                            }}
                            onClick={() => {
                                this.setState({
                                    activeTab: "StudentDashboard"
                                });
                            }}
                        >
                            Student Dashboard
                        </Button>
                    </Box>
                }

                {this.state.activeTab==="AssessmentTasks" &&
                    <Box className="page-spacing" data-testid="assessment-dashboard">
                        <AssessmentDashboard
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab==="ImportAssessmentTasks" &&
                    <Box className="page-spacing">
                        <BackButtonResource
                            navbar={this}
                            tabSelected={"AssessmentTask"}
                        />

                        <AdminImportAssessmentTasks
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab==="ViewComplete" &&
                    <Box className="page-spacing">
                        <BackButtonResource
                            navbar={this}
                            tabSelected={"AssessmentTask"}
                        />

                        <AdminViewCompleteAssessmentTasks
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab==="CompleteAssessment" &&
                    <Box className="page-spacing">
                        <BackButtonResource
                            navbar={this}
                            tabSelected={this.props.isAdmin ? "CompleteTask" : "StudentCompleteTask"}
                        />

                        <CompleteAssessmentTask
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab==="AdminEditTeamMembers" &&
                    <Box className="page-spacing">
                        <BackButtonResource
                            navbar={this}
                            tabSelected={"TeamMembers"}
                        />

                        <AdminEditTeamMembers
                            navbar={this}
                            addTeamAction={this.state.addTeamAction}
                        />
                    </Box>
                }

                {this.state.activeTab === "AssessmentTaskInstructions" &&
                    <Box className="page-spacing">
                        <StudentNavigation
                            navbar={this}
                            tabSelected={this.props.isAdmin ? "AssessmentTask" : "StudentCompleteTask"}
                        />

                        <StudentViewAssessmentTaskInstructions
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab === "SelectTeam" &&
                    <Box className="page-spacing">
                        <StudentNavigation
                            navbar={this}
                            tabSelected={"StudentCompleteTask"}
                        />

                        <SelectTeam
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab === "ConfirmCurrentTeam" &&
                    <Box className="page-spacing">
                        <Box>
                            <StudentNavigation
                                navbar={this}
                                tabSelected={"StudentCompleteTask"}
                            />
                        </Box>

                        <StudentConfirmCurrentTeam
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab === "CodeRequired" &&
                    <Box className="page-spacing">
                        <StudentNavigation
                            navbar={this}
                            tabSelected={"StudentCompleteTask"}
                        />

                        <CodeRequirement
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab === "ViewStudentCompleteAssessmentTask" &&
                    <Box className="page-spacing">
                        <StudentNavigation
                            navbar={this}
                            tabSelected={this.props.isAdmin ? "AssessmentTask" : "StudentCompleteTask"}
                        />

                        <CompleteAssessmentTask
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab==="Reporting" &&
                    <Box className="page-spacing" data-testid="reporting-dashboard">
                        <BackButtonResource
                            navbar={this}
                            tabSelected={this.props.isSuperAdmin ? "AssessmentTask" : "User"}
                        />
                        <ReportingDashboard
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab==="MyCustomRubrics" &&
                    <Box className="page-spacing">
                        <BackButtonResource
                            navbar={this}
                            tabSelected={"AssessmentTask"}
                        />

                        <AdminViewCustomRubrics
                            navbar={this}
                        />
                    </Box>
                }

                {this.state.activeTab==="UserAccount" &&
                    <Box className="page-spacing">
                        <BackButtonResource
                            navbar={this}
                            tabSelected={"Course"}
                        />

                        <UserAccount
                            navbar={this}
                        />
                    </Box>
                }
                {this.state.activeTab==="PrivacyPolicy" &&
                    <Box className="page-spacing">
                        <BackButtonResource
                            navbar={this}
                            tabSelected={"Course"}
                        />

                        <PrivacyPolicy
                            navbar={this}
                        />
                    </Box>
                }
                {this.state.activeTab==="Settings" &&
                    <Box className="page-spacing">
                        <BackButtonResource
                            navbar={this}
                            tabSelected={"Course"}
                        />

                        <Settings
                            navbar={this}
                        />
                    </Box>
                }
                {this.state.activeTab==="ViewNotification" &&
                    <Box className="page-spacing">
                        <BackButtonResource
                            navbar={this}
                            tabSelected={"User"}
                        />
                        <ViewNotification
                            navbar={this}
                        />
                    </Box>
                }
                {this.state.activeTab==="MyNotifications" &&
                    <Box className="page-spacing">
                        <BackButtonResource
                            navbar={this}
                            tabSelected={"Course"}
                        />
                        <MyNotifications
                            navbar={this}
                        />
                    </Box>
                }
            </Box>
        )
    }
}

export default AppState;
