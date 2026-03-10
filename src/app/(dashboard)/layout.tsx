"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
    LayoutDashboard,
    Users,
    Kanban,
    Phone,
    LogOut,
    User,
} from "lucide-react";

interface NavItem {
    label: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
}

const navItems: NavItem[] = [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { label: "Leads", href: "/leads", icon: Users },
    { label: "Pipeline", href: "/pipeline", icon: Kanban },
    { label: "Calls", href: "/calls", icon: Phone },
];

function Sidebar() {
    const pathname = usePathname();
    const router = useRouter();

    async function handleLogout() {
        const supabase = createClient();
        await supabase.auth.signOut();
        router.push("/login");
        router.refresh();
    }

    return (
        <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-[var(--color-border)] bg-[#12121A]">
            {/* Logo */}
            <div className="flex h-16 items-center px-6">
                <span className="text-lg font-bold tracking-[0.3em] text-white">
                    PLUSCARGO
                </span>
            </div>

            {/* Separator */}
            <div className="mx-4 h-px bg-[var(--color-border)]" />

            {/* Navigation */}
            <nav className="flex-1 space-y-1 px-3 py-4">
                {navItems.map((item) => {
                    const isActive =
                        pathname === item.href || pathname.startsWith(item.href + "/");
                    const Icon = item.icon;

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${isActive
                                    ? "bg-[#2563EB]/10 text-[var(--color-primary)]"
                                    : "text-[var(--color-muted-foreground)] hover:bg-[var(--color-secondary)] hover:text-[var(--color-foreground)]"
                                }`}
                        >
                            <Icon className="h-4 w-4 shrink-0" />
                            {item.label}
                        </Link>
                    );
                })}
            </nav>

            {/* User section */}
            <div className="border-t border-[var(--color-border)] p-3">
                <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-secondary)]">
                        <User className="h-4 w-4 text-[var(--color-muted-foreground)]" />
                    </div>
                    <div className="flex-1 overflow-hidden">
                        <p className="truncate text-sm font-medium text-[var(--color-foreground)]">
                            Admin
                        </p>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="rounded-md p-1.5 text-[var(--color-muted-foreground)] transition-colors hover:bg-[var(--color-secondary)] hover:text-[var(--color-foreground)]"
                        title="Sign out"
                    >
                        <LogOut className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </aside>
    );
}

// Mobile sidebar toggle
function MobileHeader() {
    return (
        <div className="flex h-14 items-center border-b border-[var(--color-border)] bg-[#12121A] px-4 lg:hidden">
            <span className="text-lg font-bold tracking-[0.3em] text-white">
                PLUSCARGO
            </span>
        </div>
    );
}

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="min-h-screen bg-[var(--color-background)]">
            {/* Mobile header */}
            <MobileHeader />

            {/* Desktop sidebar */}
            <div className="hidden lg:block">
                <Sidebar />
            </div>

            {/* Main content */}
            <main className="lg:ml-64">
                <div className="p-6">{children}</div>
            </main>
        </div>
    );
}
