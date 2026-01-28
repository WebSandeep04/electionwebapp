<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\CasteController;
use App\Http\Controllers\LokSabhaController;
use App\Http\Controllers\VidhanSabhaController;
use App\Http\Controllers\BlockController;
use App\Http\Controllers\PanchayatController;
use App\Http\Controllers\VillageController;
use App\Http\Controllers\BoothController;
use App\Http\Controllers\FormController;
use App\Http\Controllers\EmployeeTypeController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\EmployeeDocumentController;
use App\Http\Controllers\RoleController;
use App\Http\Controllers\PermissionController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\CastRatioController;
use App\Http\Controllers\CasteCategoryController;
use App\Http\Controllers\EducationController;
use App\Http\Controllers\ExpenseCategoryController;
use App\Http\Controllers\VillageDescriptionController;
use App\Http\Controllers\PanchayatChoosingController;
use App\Http\Controllers\VillageChoosingController;
use App\Http\Controllers\TeamController;
use App\Http\Controllers\TeamEmployeeController;
use App\Http\Controllers\TeamVidhanConnectController;
use App\Http\Controllers\FormAssignController;
use App\Http\Controllers\FormAssignEmployeeController;
use App\Http\Controllers\FormResponseController;
use App\Http\Controllers\RespondentController;
use App\Http\Controllers\AnalysisController;
use App\Http\Controllers\EmployeeAnalysisController;
use App\Http\Controllers\ExportController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

// Public routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::post('/forgot-password', [AuthController::class, 'forgot']);
Route::post('/reset-password', [AuthController::class, 'reset']);

// Protected routes
// Public read for Employee Types
Route::apiResource('employee-types', EmployeeTypeController::class)->only(['index', 'show']);

// Public read for Employees
Route::apiResource('employees', EmployeeController::class)->only(['index', 'show']);
Route::get('employees/type/{employeeTypeId}', [EmployeeController::class, 'getByEmployeeType']);
Route::get('employees/active', [EmployeeController::class, 'getActive']);
Route::get('employees/inactive', [EmployeeController::class, 'getInactive']);

// Public read for Employee Documents
Route::apiResource('employee-documents', EmployeeDocumentController::class)->only(['index', 'show']);
Route::get('employee-documents/employee/{employeeId}', [EmployeeDocumentController::class, 'getByEmployee']);
Route::get('employee-documents/type/{documentType}', [EmployeeDocumentController::class, 'getByType']);
Route::get('employee-documents/{document}/download', [EmployeeDocumentController::class, 'download']);

// Public read for Roles
Route::get('roles/active', [RoleController::class, 'getActive']);
Route::get('roles/inactive', [RoleController::class, 'getInactive']);
Route::apiResource('roles', RoleController::class)->only(['index', 'show']);
Route::get('roles/{role}/permissions', [RoleController::class, 'permissions']);
Route::apiResource('permissions', PermissionController::class)->only(['index', 'show']);

// Public read for Users
Route::get('users/active', [UserController::class, 'getActive']);
Route::get('users/inactive', [UserController::class, 'getInactive']);
Route::get('users/role/{roleId}', [UserController::class, 'getByRole']);
Route::apiResource('users', UserController::class)->only(['index', 'show']);

// Public read for CastRatios
Route::apiResource('cast-ratios', CastRatioController::class)->only(['index', 'show']);
Route::get('cast-ratios/panchayat-choosing/{panchayatChoosingId}', [CastRatioController::class, 'getByPanchayatChoosing']);
Route::get('cast-ratios/village-choosing/{villageChoosingId}', [CastRatioController::class, 'getByVillageChoosing']);
Route::get('cast-ratios/category/{categoryId}', [CastRatioController::class, 'getByCategory']);
Route::get('cast-ratios/unassigned', [CastRatioController::class, 'getUnassigned']);

// Public read for Educations
Route::apiResource('educations', EducationController::class)->only(['index', 'show']);

// Public read for Expense Categories
Route::apiResource('expense-categories', ExpenseCategoryController::class)->only(['index', 'show']);

// Public read for Village Descriptions
Route::apiResource('village-descriptions', VillageDescriptionController::class)->only(['index', 'show']);

// Public read for Panchayat Choosings
Route::apiResource('panchayat-choosings', PanchayatChoosingController::class)->only(['index', 'show']);
Route::get('panchayat-choosings/active', [PanchayatChoosingController::class, 'active']);

// Public read for Village Choosings
Route::apiResource('village-choosings', VillageChoosingController::class)->only(['index', 'show']);
Route::get('village-choosings/active', [VillageChoosingController::class, 'active']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'user']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);
});

// Caste CRUD
Route::apiResource('castes', CasteController::class)->only(['index', 'show']);
Route::get('castes/category/{categoryId}', [CasteController::class, 'getByCategory']);
Route::get('castes/unassigned', [CasteController::class, 'getUnassigned']);

// Caste Category CRUD
Route::apiResource('caste-categories', CasteCategoryController::class)->only(['index', 'show']);
Route::get('caste-categories/{categoryId}/castes', [CasteCategoryController::class, 'getCastesByCategory']);

// Forms public read
Route::get('/forms', [FormController::class, 'index']);
Route::get('/forms/{id}', [FormController::class, 'show']);

Route::middleware('auth:sanctum')->group(function () {
    // Forms protected writes
    Route::post('/forms', [FormController::class, 'store']);
    Route::put('/forms/{id}', [FormController::class, 'update']);
    Route::delete('/forms/{id}', [FormController::class, 'destroy']);

    // Form Assigns CRUD
    Route::apiResource('form-assigns', FormAssignController::class)->only(['store', 'update', 'destroy']);

    // Employee Types protected writes
    Route::apiResource('employee-types', EmployeeTypeController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_employee_types');

    // Employees protected writes
    Route::apiResource('employees', EmployeeController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_employees');

    // Employee Documents protected writes
    Route::apiResource('employee-documents', EmployeeDocumentController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_employee_documents');
    Route::post('employee-documents/{document}/verify', [EmployeeDocumentController::class, 'verify'])
        ->middleware('permission:verify_employee_documents');
    Route::post('employee-documents/{document}/unverify', [EmployeeDocumentController::class, 'unverify'])
        ->middleware('permission:unverify_employee_documents');

    // Roles protected writes (require manage_roles)
    Route::middleware('permission:manage_roles')->group(function () {
        Route::apiResource('roles', RoleController::class)->only(['store', 'update', 'destroy']);
        Route::post('roles/{role}/activate', [RoleController::class, 'activate'])
            ->middleware('permission:activate_roles');
        Route::post('roles/{role}/deactivate', [RoleController::class, 'deactivate'])
            ->middleware('permission:deactivate_roles');
        Route::post('roles/{role}/permissions', [RoleController::class, 'syncPermissions'])
            ->middleware('permission:sync_role_permissions');
    });

    // Permissions protected writes (require manage_permissions)
    Route::middleware('permission:manage_permissions')->group(function () {
        Route::apiResource('permissions', PermissionController::class)->only(['store', 'update', 'destroy']);
    });

    // Users protected writes
    Route::apiResource('users', UserController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_users');
    Route::post('users/{user}/activate', [UserController::class, 'activate'])
        ->middleware('permission:activate_users');
    Route::post('users/{user}/deactivate', [UserController::class, 'deactivate'])
        ->middleware('permission:deactivate_users');

    // Self profile update removed per request

    // CastRatios protected writes
    Route::apiResource('cast-ratios', CastRatioController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_cast_ratios');
    Route::post('cast-ratios/{castRatio}/assign-category', [CastRatioController::class, 'assignToCategory'])
        ->middleware('permission:manage_cast_ratios');
    Route::post('cast-ratios/{castRatio}/remove-category', [CastRatioController::class, 'removeFromCategory'])
        ->middleware('permission:manage_cast_ratios');
    
    // CastRatios add-only for employees
    Route::post('cast-ratios/add', [CastRatioController::class, 'store'])
        ->middleware('permission:add_cast_ratios');

    // Educations protected writes
    Route::apiResource('educations', EducationController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_educations');

    // Expense Categories protected writes
    Route::apiResource('expense-categories', ExpenseCategoryController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_categories');

    // Village Descriptions protected writes
    Route::apiResource('village-descriptions', VillageDescriptionController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_village_descriptions');
    
    // Village Descriptions add-only for employees
    Route::post('village-descriptions/add', [VillageDescriptionController::class, 'store'])
        ->middleware('permission:add_village_descriptions');

    // Expense Categories protected writes
    Route::apiResource('expense-categories', ExpenseCategoryController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_expense_categories');

    Route::apiResource('castes', CasteController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_castes');
    Route::post('castes/{caste}/assign-category', [CasteController::class, 'assignToCategory'])
        ->middleware('permission:manage_castes');
    Route::post('castes/{caste}/remove-category', [CasteController::class, 'removeFromCategory'])
        ->middleware('permission:manage_castes');
    
    // Caste Categories protected writes
    Route::apiResource('caste-categories', CasteCategoryController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_caste_categories');
});

// Lok Sabha CRUD
Route::apiResource('lok-sabhas', LokSabhaController::class)->only(['index', 'show']);
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('lok-sabhas', LokSabhaController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_lok_sabha');
});

// Vidhan Sabha CRUD
Route::apiResource('vidhan-sabhas', VidhanSabhaController::class)->only(['index', 'show']);
Route::get('vidhan-sabhas/lok-sabha/{loksabhaId}', [VidhanSabhaController::class, 'getByLokSabha']);
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('vidhan-sabhas', VidhanSabhaController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_vidhan_sabha');
});

// Block CRUD
Route::apiResource('blocks', BlockController::class)->only(['index', 'show']);
Route::get('blocks/lok-sabha/{loksabhaId}', [BlockController::class, 'getByLokSabha']);
Route::get('blocks/vidhan-sabha/{vidhansabhaId}', [BlockController::class, 'getByVidhanSabha']);
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('blocks', BlockController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_blocks');
});

// Panchayat CRUD
Route::apiResource('panchayats', PanchayatController::class)->only(['index', 'show']);
Route::get('panchayats/lok-sabha/{loksabhaId}', [PanchayatController::class, 'getByLokSabha']);
Route::get('panchayats/vidhan-sabha/{vidhansabhaId}', [PanchayatController::class, 'getByVidhanSabha']);
Route::get('panchayats/block/{blockId}', [PanchayatController::class, 'getByBlock']);
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('panchayats', PanchayatController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_panchayats');
});

// Village CRUD
Route::apiResource('villages', VillageController::class)->only(['index', 'show']);
Route::get('villages/lok-sabha/{loksabhaId}', [VillageController::class, 'getByLokSabha']);
Route::get('villages/vidhan-sabha/{vidhansabhaId}', [VillageController::class, 'getByVidhanSabha']);
Route::get('villages/block/{blockId}', [VillageController::class, 'getByBlock']);
Route::get('villages/panchayat/{panchayatId}', [VillageController::class, 'getByPanchayat']);
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('villages', VillageController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_villages');
});

// Booth CRUD
Route::apiResource('booths', BoothController::class)->only(['index', 'show']);
Route::get('booths/lok-sabha/{loksabhaId}', [BoothController::class, 'getByLokSabha']);
Route::get('booths/vidhan-sabha/{vidhansabhaId}', [BoothController::class, 'getByVidhanSabha']);
Route::get('booths/block/{blockId}', [BoothController::class, 'getByBlock']);
Route::get('booths/panchayat/{panchayatId}', [BoothController::class, 'getByPanchayat']);
Route::get('booths/village/{villageId}', [BoothController::class, 'getByVillage']);
Route::get('booths/panchayat-choosing/{panchayatChoosingId}', [BoothController::class, 'getByPanchayatChoosing']);
Route::get('booths/village-choosing/{villageChoosingId}', [BoothController::class, 'getByVillageChoosing']);
Route::get('booths/sample', [BoothController::class, 'sample']);
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('booths', BoothController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_booths');
    Route::post('booths/import', [BoothController::class, 'import'])
        ->middleware('permission:manage_booths');
});

// Teams CRUD
Route::apiResource('teams', TeamController::class)->only(['index', 'show']);
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('teams', TeamController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_teams');
    Route::get('my-teams', [TeamController::class, 'myTeams'])->middleware('permission:view_my_team');
});

// Team Employees CRUD
Route::apiResource('team-employees', TeamEmployeeController::class)->only(['index', 'show']);
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('team-employees', TeamEmployeeController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_teams');
});

// Team Vidhan Connect CRUD
Route::apiResource('team-vidhan-connect', TeamVidhanConnectController::class)->only(['index', 'show']);
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('team-vidhan-connect', TeamVidhanConnectController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_teams');
});

// Form Assigns public read
Route::apiResource('form-assigns', FormAssignController::class)->only(['index', 'show']);
Route::middleware('auth:sanctum')->group(function () {
    Route::post('forms/{form}/assign-booth', [FormAssignController::class, 'assignBoothToForm']);
    Route::post('forms/{form}/assign-hierarchy', [FormAssignController::class, 'assignFormToHierarchy']);
    
    // Get forms assigned to current user's booth
    Route::get('form-assigns/my-booth', [FormAssignController::class, 'getUserBoothForms']);

    // Form responses (employees submit)
    Route::get('form-responses', [FormResponseController::class, 'index']);
    Route::post('form-responses', [FormResponseController::class, 'store'])
        ->middleware('permission:create_form_responses');
    Route::get('form-responses/{id}', [FormResponseController::class, 'show']);
    Route::put('form-responses/{id}', [FormResponseController::class, 'update']);
    Route::delete('form-responses/{id}', [FormResponseController::class, 'destroy']);

    // Analysis Routes
    Route::get('analysis/info', [AnalysisController::class, 'analysisInfo'])
        ->middleware('permission:view_analysis');
    Route::get('analysis/location-hierarchy', [AnalysisController::class, 'getLocationHierarchy'])
        ->middleware('permission:view_analysis');
    Route::get('analysis/location-forms', [AnalysisController::class, 'getLocationForms'])
        ->middleware('permission:view_analysis');
    Route::get('analysis/form-questions', [AnalysisController::class, 'getFormQuestions'])
        ->middleware('permission:view_analysis');
    Route::post('analysis/analyze', [AnalysisController::class, 'analyzeData'])
        ->middleware('permission:view_analysis');
    Route::get('analysis/dashboard-stats', [AnalysisController::class, 'getDashboardStats'])
        ->middleware('permission:view_analysis');

    // Employee Analysis Routes
    Route::get('employee-analysis', [EmployeeAnalysisController::class, 'employeeAnalysis'])
        ->middleware('permission:view_employee_analysis');
    Route::get('employee-analysis/user-responses', [EmployeeAnalysisController::class, 'employeeUserResponse'])
        ->middleware('permission:view_employee_analysis');
    Route::get('employee-analysis/comparison', [EmployeeAnalysisController::class, 'employeeComparison'])
        ->middleware('permission:view_employee_analysis');
    Route::get('employee-analysis/booth-performance', [EmployeeAnalysisController::class, 'boothPerformance'])
        ->middleware('permission:view_employee_analysis');
    Route::get('employee-analysis/location-analysis', [EmployeeAnalysisController::class, 'locationAnalysis'])
        ->middleware('permission:view_employee_analysis');
    Route::post('employee-analysis/generate-pdf', [EmployeeAnalysisController::class, 'generatePDFReport'])
        ->middleware('permission:view_employee_analysis');

    // Export Routes
    Route::post('export/user-responses', [ExportController::class, 'exportUserResponses'])
        ->middleware('permission:export_analysis');
    Route::post('export/age-wise', [ExportController::class, 'exportAgeWise'])
        ->middleware('permission:export_analysis');
    Route::post('export/gender-wise', [ExportController::class, 'exportGenderWise'])
        ->middleware('permission:export_analysis');
    Route::post('export/caste-wise', [ExportController::class, 'exportCasteWise'])
        ->middleware('permission:export_analysis');
    Route::post('export/education-wise', [ExportController::class, 'exportEducationWise'])
        ->middleware('permission:export_analysis');
    Route::post('export/election-analysis', [ExportController::class, 'exportElectionAnalysis'])
        ->middleware('permission:export_analysis');
    Route::post('export/long-answers', [ExportController::class, 'exportLongAnswers'])
        ->middleware('permission:export_analysis');
    Route::post('export/question-answer-wise', [ExportController::class, 'exportQuestionAnswerWise'])
        ->middleware('permission:export_analysis');
});

// Form Assign Employee
Route::apiResource('form-assign-employee', FormAssignEmployeeController::class)->only(['index', 'show']);
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('form-assign-employee', FormAssignEmployeeController::class)->only(['store', 'update', 'destroy']);
});

// Respondents CRUD (public read, protected write)
Route::apiResource('respondents', RespondentController::class)->only(['index', 'show']);
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('respondents', RespondentController::class)->only(['store', 'update', 'destroy'])
        ->middleware('permission:manage_respondents');
    
    // Bulk operations
    Route::post('respondents/bulk-delete', [RespondentController::class, 'bulkDestroy'])
        ->middleware('permission:manage_respondents');
    Route::get('respondents/export', [RespondentController::class, 'export'])
        ->middleware('permission:export_respondents');
    
    // Employee add access
    Route::post('respondents/add', [RespondentController::class, 'store'])
        ->middleware('permission:add_respondents');
});
