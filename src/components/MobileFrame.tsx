import type {ReactNode} from 'react';
import {NavLink, useLocation} from 'react-router-dom';
import {Home, BookOpen, ClipboardList, Network} from 'lucide-react';

const items = [
    {path: '/', label: '首頁', Icon: Home},
    {path: '/study', label: '刷題', Icon: BookOpen},
    {path: '/exam', label: '考試', Icon: ClipboardList},
    {path: '/knowledge', label: '推演', Icon: Network}
];

export function MobileFrame({children}: {children: ReactNode}) {
    const {pathname} = useLocation();
    return (
        <div className="certdojo-native">
            <div className="certdojo-mobile-content">{children}</div>
            {pathname !== '/exam' && (
                <nav aria-label="主要功能" className="certdojo-mobile-nav border-t bg-white dark:bg-slate-900">
                    {items.map(({path, label, Icon}) => (
                        <NavLink
                            key={path}
                            to={path}
                            end={path === '/'}
                            className={({isActive}) =>
                                'flex min-h-12 flex-1 flex-col items-center justify-center gap-1 text-xs ' +
                                (isActive
                                    ? 'font-bold text-indigo-600 dark:text-indigo-300'
                                    : 'text-slate-600 dark:text-slate-300')
                            }
                        >
                            <Icon size={21} aria-hidden="true" />
                            {label}
                        </NavLink>
                    ))}
                </nav>
            )}
        </div>
    );
}
