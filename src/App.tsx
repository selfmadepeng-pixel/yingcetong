import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { ForgotPage, NotificationsPage, SettingsPage } from './pages/GlobalPages';
import { LoginPage } from './pages/Login';
import { useApp } from './lib/store';
import { CaseBriefPage, CasePreviewPage, CaseResultPage, CaseWorkPage, ModulePage, ReviewBookPage, StudentHomePage } from './pages/StudentPages';
import { AnalyticsPage, CaseEditorPage, CaseLibraryPage, CoursesPage, KnowledgePage, LecturePage, ReviewSubmissionPage, RouteBuilderPage, SubmissionsPage, TeacherDashboardPage } from './pages/TeacherPages';
import { ClassReportPage, ReportHubPage } from './pages/ReportPages';

function RoleGuard({ role, children }: { role: 'student' | 'teacher'; children: React.ReactNode }) {
  const app = useApp();
  if (!app.user) return <Navigate to="/" replace />;
  if (app.user.role !== role) return <Navigate to={app.user.role === 'student' ? '/student' : '/teacher'} replace />;
  return children;
}

function AuthGuard() {
  const app = useApp();
  return app.user ? <Outlet /> : <Navigate to="/" replace />;
}

export function AppRoutes() {
  return <Routes>
    <Route path="/" element={<LoginPage />} />
    <Route path="/forgot" element={<ForgotPage />} />
    <Route element={<AuthGuard />}>
      <Route path="/notifications" element={<NotificationsPage />} />
      <Route path="/settings" element={<SettingsPage />} />
    </Route>
    <Route element={<RoleGuard role="student"><AppShell role="student" /></RoleGuard>}>
      <Route path="/student" element={<StudentHomePage />} />
      <Route path="/student/diagnostic" element={<Navigate to="/student" replace />} />
      <Route path="/student/module/:moduleName" element={<ModulePage />} />
      <Route path="/student/case/:caseId/brief" element={<CaseBriefPage />} />
      <Route path="/student/case/:caseId/work" element={<CaseWorkPage />} />
      <Route path="/student/case/:caseId/preview" element={<CasePreviewPage />} />
      <Route path="/student/case/:caseId/result" element={<CaseResultPage />} />
      <Route path="/student/review" element={<ReviewBookPage />} />
      <Route path="/student/growth" element={<Navigate to="/student/review" replace />} />
    </Route>
    <Route element={<RoleGuard role="teacher"><AppShell role="teacher" /></RoleGuard>}>
      <Route path="/teacher" element={<TeacherDashboardPage />} />
      <Route path="/teacher/courses" element={<CoursesPage />} />
      <Route path="/teacher/route" element={<RouteBuilderPage />} />
      <Route path="/teacher/cases" element={<CaseLibraryPage />} />
      <Route path="/teacher/cases/:caseId" element={<CaseEditorPage />} />
      <Route path="/teacher/submissions" element={<SubmissionsPage />} />
      <Route path="/teacher/submissions/:submissionId" element={<ReviewSubmissionPage />} />
      <Route path="/teacher/lecture" element={<LecturePage />} />
      <Route path="/teacher/analytics" element={<AnalyticsPage />} />
      <Route path="/teacher/report" element={<ReportHubPage />} />
      <Route path="/teacher/report/:caseId" element={<ClassReportPage />} />
      <Route path="/teacher/knowledge" element={<KnowledgePage />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
