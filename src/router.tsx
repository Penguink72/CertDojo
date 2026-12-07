import {BrowserRouter, HashRouter, Route, Routes} from 'react-router-dom';
import {lazy, Suspense, useEffect} from 'react';
import {Layout} from './components/Layout';
import {ErrorBoundary} from './components/ErrorBoundary';
import {useQuizStore} from './store/useQuizStore';
import {SAMPLE_SUBJECTS} from './sampleSubjects';
import {isMobileBuild} from './cert/mobile/platform';
import {MobileBootstrap} from './components/MobileBootstrap';
import {MobileFrame} from './components/MobileFrame';
import {MobileHome} from './pages/MobileHome';

const LeftSidebar = lazy(() => import('./components/LeftSidebar').then((module) => ({default: module.LeftSidebar})));
const CenterArea = lazy(() => import('./components/CenterArea').then((module) => ({default: module.CenterArea})));
const RightSidebar = lazy(() => import('./components/RightSidebar').then((module) => ({default: module.RightSidebar})));
const EditorPage = lazy(() => import('./pages/EditorPage').then((module) => ({default: module.EditorPage})));
const ExamPage = lazy(() => import('./pages/ExamPage').then((module) => ({default: module.ExamPage})));
const KnowledgePage = lazy(() => import('./pages/KnowledgePage').then((module) => ({default: module.KnowledgePage})));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((module) => ({default: module.NotFoundPage})));

const sidebarLoadingFallback = <div className="p-6 text-sm text-slate-500 dark:text-slate-400">Loading panel...</div>;

const pageLoadingFallback = <div className="min-h-screen bg-slate-50 dark:bg-slate-900" />;

function StudyShell() {
    const {profiles, activeProfileId, settings, setSubjects, markSampleDataSeeded} = useQuizStore();
    const subjects = profiles[activeProfileId]?.subjects || [];

    useEffect(() => {
        if (!isMobileBuild && !settings.sampleDataSeeded && subjects.length === 0) {
            const baseUrl = window.location.origin + import.meta.env.BASE_URL;
            const subjectsWithAbsoluteMedia = SAMPLE_SUBJECTS.map((subject) => ({
                ...subject,
                topics: subject.topics.map((topic) => ({
                    ...topic,
                    questions: topic.questions.map((question) => ({
                        ...question,
                        media: question.media ? baseUrl + question.media : undefined
                    }))
                }))
            }));
            setSubjects(subjectsWithAbsoluteMedia);
            markSampleDataSeeded();
        }
    }, [markSampleDataSeeded, setSubjects, settings.sampleDataSeeded, subjects.length]);

    return (
        <Layout
            leftSidebar={
                <ErrorBoundary fallbackMessage="Failed to load the subjects panel. Please refresh to try again.">
                    <Suspense fallback={sidebarLoadingFallback}>
                        <LeftSidebar />
                    </Suspense>
                </ErrorBoundary>
            }
            center={
                <ErrorBoundary fallbackMessage="Failed to load the study view. Please refresh to try again.">
                    <Suspense fallback={pageLoadingFallback}>
                        <CenterArea />
                    </Suspense>
                </ErrorBoundary>
            }
            rightSidebar={
                <ErrorBoundary fallbackMessage="Failed to load the tools panel. Please refresh to try again.">
                    <Suspense fallback={sidebarLoadingFallback}>
                        <RightSidebar />
                    </Suspense>
                </ErrorBoundary>
            }
        />
    );
}

export function AppRoutes() {
    const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';
    const routes = (
            <Routes>
                <Route path="/" element={isMobileBuild ? <MobileHome /> : <StudyShell />} />
                {isMobileBuild && <Route path="/study" element={<StudyShell />} />}
                <Route
                    path="/knowledge"
                    element={
                        <Suspense fallback={pageLoadingFallback}>
                            <KnowledgePage />
                        </Suspense>
                    }
                />
                <Route
                    path="/exam"
                    element={
                        <Suspense fallback={pageLoadingFallback}>
                            <ExamPage />
                        </Suspense>
                    }
                />
                <Route
                    path="/edit"
                    element={
                        <ErrorBoundary fallbackMessage="Failed to load the content editor. Please refresh to try again.">
                            <Suspense fallback={pageLoadingFallback}>
                                <EditorPage />
                            </Suspense>
                        </ErrorBoundary>
                    }
                />
                <Route
                    path="*"
                    element={
                        <ErrorBoundary fallbackMessage="Failed to load this page. Please refresh to try again.">
                            <Suspense fallback={pageLoadingFallback}>
                                <NotFoundPage />
                            </Suspense>
                        </ErrorBoundary>
                    }
                />
            </Routes>
    );
    if (isMobileBuild) return <MobileBootstrap><HashRouter><MobileFrame>{routes}</MobileFrame></HashRouter></MobileBootstrap>;
    return <BrowserRouter basename={basename}>{routes}</BrowserRouter>;
}
