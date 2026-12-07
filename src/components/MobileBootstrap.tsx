import {useEffect, useState, useSyncExternalStore, type ReactNode} from 'react';
import type {Subject} from '../types';
import {useQuizStore} from '../store/useQuizStore';
import {prepareIndoorWiringBank} from '../cert/questionBank/installBank';
import {hasBundledSubjects, missingBundledSubjects} from '../cert/mobile/bundledBank';

function subscribeHydration(notify: () => void) {
    const offStart = useQuizStore.persist.onHydrate(notify);
    const offEnd = useQuizStore.persist.onFinishHydration(notify);
    return () => {
        offStart();
        offEnd();
    };
}

let pendingBank: Promise<Subject[]> | undefined;
function getBank() {
    pendingBank ??= prepareIndoorWiringBank(() => {}).catch((error: unknown) => {
        pendingBank = undefined;
        throw error;
    });
    return pendingBank;
}

function ProfileBootstrap({profileId, children}: {profileId: string; children: ReactNode}) {
    const [ready, setReady] = useState(false);
    const [error, setError] = useState('');
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        let cancelled = false;
        async function load() {
            const state = useQuizStore.getState();
            const existing = state.profiles[profileId]?.subjects ?? [];
            if (!hasBundledSubjects(existing)) {
                const bundled = await getBank();
                if (cancelled) return;
                const latest = useQuizStore.getState();
                if (latest.activeProfileId !== profileId) return;
                const missing = missingBundledSubjects(latest.profiles[profileId]?.subjects ?? [], bundled);
                if (missing.length) latest.importSubjects(missing);
            }
            if (cancelled) return;
            const latest = useQuizStore.getState();
            if (latest.activeProfileId !== profileId) return;
            if (!latest.settings.sampleDataSeeded) latest.markSampleDataSeeded();
            if (!latest.profiles[profileId]?.session.subjectId) latest.startSession('indoor-wiring-c');
            setReady(true);
        }
        // Schedule after hydration; StrictMode cleanup prevents stale profile writes.
        void Promise.resolve()
            .then(() => {
                if (!cancelled) return load();
            })
            .catch((reason: unknown) => {
                if (!cancelled) setError(reason instanceof Error ? reason.message : String(reason));
            });
        return () => {
            cancelled = true;
        };
    }, [profileId, attempt]);

    if (ready) return children;
    return (
        <main className="grid min-h-dvh place-content-center gap-4 p-6 text-center" role="status">
            <h1 className="text-2xl font-bold">CertDojo</h1>
            {error ? (
                <>
                    <p>內建題庫載入失敗：{error}</p>
                    <button
                        className="btn-primary"
                        onClick={() => {
                            setError('');
                            setAttempt((n) => n + 1);
                        }}
                    >
                        重試
                    </button>
                </>
            ) : (
                <p>正在載入手機內建題庫…</p>
            )}
        </main>
    );
}

export function MobileBootstrap({children}: {children: ReactNode}) {
    const hydrated = useSyncExternalStore(subscribeHydration, useQuizStore.persist.hasHydrated);
    const profileId = useQuizStore((state) => state.activeProfileId);
    if (!hydrated)
        return (
            <p className="p-6" role="status">
                正在讀取學習紀錄…
            </p>
        );
    return (
        <ProfileBootstrap key={profileId} profileId={profileId}>
            {children}
        </ProfileBootstrap>
    );
}
