import NotesLogin from "./components/NotesLogin";
import React, { lazy, Suspense } from 'react'
import { Link, Navigate, Routes, Route, useLocation } from 'react-router-dom';
import useAuth from './hook/useAuth';
import Home from './pages/Home';
import RouteScrollReset from './components/RouteScrollReset';
import StudyCatalogProvider from './components/StudyCatalogProvider';

const AlumniOnboarding = lazy(() => import('./pages/AlumniOnboarding'));
const JoinNewbert = lazy(() => import('./pages/JoinNewbert'));
const JuniorProfileChat = lazy(() => import('./pages/JuniorProfileChat'));
const AllumniWall = lazy(() => import('./pages/AlumniWall'));
const AlumniProfile = lazy(() => import('./pages/AlumniIntelligenceProfile'));
const Profile = lazy(() => import('./pages/Profile'));
const PublicProfile = lazy(() => import('./pages/PublicProfile'));
const Roadmap = lazy(() => import('./pages/Roadmap'));
const Jobs = lazy(() => import('./pages/Jobs'));
const AdminJobs = lazy(() => import('./pages/AdminJobs'));
const AdminCourses = lazy(() => import('./pages/AdminCourses'));
const AdminNotes = lazy(() => import('./pages/AdminNotes'));
const AdminStudy = lazy(() => import('./pages/AdminStudy'));
const MentorDoubts = lazy(() => import('./pages/MentorDoubts'));
const MyStudyDoubts = lazy(() => import('./pages/MyStudyDoubts'));
const Leaderboard = lazy(() => import('./pages/LeaderboardMetrics'));
const Mentorship = lazy(() => import('./pages/Mentorship'));
const ResumeAi = lazy(() => import('./pages/ResumeAi'));
const Courses = lazy(() => import('./pages/Courses'));
const CourseDetail = lazy(() => import('./pages/CourseDetail'));
const Notes = lazy(() => import('./pages/Notes'));
const StudyStudio = lazy(() => import('./pages/AcademicHome'));
const StudyCourse = lazy(() => import('./pages/StudyCourse'));
const ChannelLibrary = lazy(() => import('./pages/StudyStudio'));
const AcademicBranch = lazy(() => import('./pages/AcademicBranch'));
const AcademicSubject = lazy(() => import('./pages/AcademicSubject'));
const BranchNotes = lazy(() => import('./pages/Notes').then((module) => ({ default: module.BranchNotes })));
const CareerDNA = lazy(() => import('./pages/CareerDNA'));


function AnalysisEntry({ children }) {
  const { profile } = useAuth();
  const location = useLocation();
  const [preview, setPreview] = React.useState(false);
  if (preview || profile?.memberType !== 'JUNIOR' || profile.profileDetailsCompleted) return children;
  return <main className="min-h-screen bg-slate-950 px-5 py-24 text-white">
    <section className="mx-auto max-w-lg rounded-2xl border border-white/15 p-7">
      <h1 className="text-2xl font-bold">Make this analysis relevant to you</h1>
      <p className="my-5 text-slate-300">Add your branch and career direction. You can choose “Still exploring” and leave social links blank.</p>
      <Link className="inline-block rounded-lg bg-lime-400 px-4 py-3 font-bold text-slate-950" to="/profile/complete" state={{ afterProfile: location.pathname + location.search }}>Complete my profile</Link>
      <button className="ml-4 py-3 underline" onClick={() => setPreview(true)}>Explore first</button>
    </section>
  </main>;
}

function Routing() {
  const { profile, loading, isAuthenticated, error, refreshProfile, logout } = useAuth();
  const location = useLocation();
  if(!isAuthenticated && location.pathname.startsWith('/notes'))return <main className="notes-page min-h-screen px-5 py-12"><NotesLogin/></main>;
  const requiresSetup = isAuthenticated && !['/join', '/complete-profile', '/alumni/onboarding'].includes(location.pathname) && !location.pathname.startsWith('/admin/');
  if (loading && isAuthenticated) return <PageLoader/>;
  if (requiresSetup && !profile && error) return <main className="mx-auto max-w-2xl px-5 py-16"><p role="alert">{error}</p><button onClick={() => refreshProfile().catch(() => {})} className="mt-4 mr-4 text-orange-500">Retry profile</button><button onClick={logout}>Sign out</button></main>;
  if (requiresSetup && profile && !profile.onboardingCompleted) return <Navigate to="/join" replace state={{ returnTo: location.pathname + location.search }}/>;
  return (
    <Suspense fallback={<PageLoader/>}><RouteScrollReset/><Routes>
        <Route path="/" element={<Home/> }/>
        <Route path="/alumni-wall" element={<AllumniWall/> }/>
        <Route path="/alumni/onboarding" element={<AlumniOnboarding/>}/>
        <Route path="/join" element={<JoinNewbert/>}/>
        <Route path="/profile/complete" element={<JuniorProfileChat/>}/>
        <Route path="/alumni-wall/:alumniId" element={<AlumniProfile/> }/>
        <Route path="/alumni-wall/:alumniId/career-dna" element={<AnalysisEntry><CareerDNA/></AnalysisEntry> }/>
        <Route path="/profile" element={<Profile/> }/>
        <Route path="/profile/:userId" element={<PublicProfile/> }/>
        <Route path="/complete-profile" element={<Navigate to="/join" replace/>}/>
        <Route path="/roadmap" element={<AnalysisEntry><Roadmap/></AnalysisEntry> }/>
        < Route path="/jobs" element={<Jobs/> }/>
        <Route path="/admin/jobs" element={<AdminJobs/> }/>
        <Route path="/admin/courses" element={<AdminCourses/>}/>
        <Route path="/admin/notes" element={<AdminNotes/>}/>
        <Route path="/admin/study" element={<AdminStudy/>}/>
        <Route path="/admin/study/doubts" element={<MentorDoubts/>}/>
        <Route path="/study/my-doubts" element={<MyStudyDoubts/>}/>
        < Route path="/leaderboard" element={<Leaderboard/> }/>
        <Route path="/mentorship" element={<Mentorship/>}/>
        < Route path="/resume-ai" element={<ResumeAi/> }/>
        < Route path="/courses" element={<Courses/> }/>
        <Route path="/courses/:courseId" element={<CourseDetail/>}/>
        < Route path="/notes" element={<Notes/> }/>
        <Route path="/study" element={<StudyStudio/>}/>
        <Route path="/study/lectures" element={<ChannelLibrary/>}/>
        <Route path="/study/branch/:branchId" element={<AcademicBranch/>}/>
        <Route path="/study/branch/:branchId/subject/:subjectId" element={<AcademicSubject/>}/>
        <Route path="/study/:courseId" element={<StudyCourse/>}/>
        < Route path="/notes/:branchId" element={<BranchNotes/> }/>
        <Route path="*" element={<NotFound/>}/>
    </Routes></Suspense>
  )
}

export default function AppRouting() { return <StudyCatalogProvider><Routing/></StudyCatalogProvider>; }

function NotFound() {
  return <main className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-3xl place-items-center px-5 py-16 text-center"><div><p className="eyebrow">404</p><h1 className="mt-3 text-3xl font-extrabold text-slate-950">This page is not part of Newbert yet.</h1><p className="mt-3 text-sm leading-6 text-slate-600">The link may be outdated, or the page may have moved.</p><Link to="/" className="mt-7 inline-block bg-orange-500 px-5 py-3 text-sm font-extrabold text-[#0b0e0a] hover:bg-orange-400">Go to home</Link></div></main>;
}

function PageLoader() {
  return <main className="grid min-h-[calc(100vh-4rem)] place-items-center bg-[#0b0e0a] px-5 text-center text-white"><div><div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-white/15 border-t-orange-400"/><p className="mt-4 text-sm font-bold text-slate-300">Loading Newbert...</p></div></main>;
}
